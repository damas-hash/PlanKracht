"use server";

import { randomBytes } from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requirePlanner } from "@/lib/auth";
import { parseFixedBuffer, parseOverlap, parseTravelMode } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { buildRequestIcs, icsFilename } from "@/lib/ics-file";
import { computeMatch, snapshotFromTrainer } from "@/lib/matching";
import { buildConfirmationEmail, sendConfirmationEmail } from "@/lib/messages";
import { requestSchema } from "@/lib/schemas";
import { requestBaseUrl } from "@/lib/url";

export async function saveRequest(
  _prev: { error: string },
  formData: FormData,
): Promise<{ error: string }> {
  await requirePlanner();
  let dates: unknown;
  try {
    dates = JSON.parse(String(formData.get("dates") || "[]"));
  } catch {
    return { error: "De datums zijn niet goed doorgekomen." };
  }
  const parsed = requestSchema.safeParse({
    clientName: formData.get("clientName"),
    title: formData.get("title"),
    defaultCity: formData.get("defaultCity"),
    defaultVenue: String(formData.get("defaultVenue") || ""),
    dates,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Controleer de velden." };

  const dateData = [...parsed.data.dates]
    .sort((a, b) => (a.date === b.date ? a.startTime.localeCompare(b.startTime) : a.date.localeCompare(b.date)))
    .map((date, index) => ({
      date: date.date,
      startTime: date.startTime,
      endTime: date.endTime,
      city: date.override ? date.city.trim() : "",
      venue: date.override ? date.venue.trim() : "",
      sortOrder: index,
    }));

  const id = String(formData.get("id") || "");
  const shared = {
    clientName: parsed.data.clientName,
    title: parsed.data.title,
    defaultCity: parsed.data.defaultCity,
    defaultVenue: parsed.data.defaultVenue ?? "",
  };

  if (id) {
    await prisma.$transaction([
      prisma.requestDate.deleteMany({ where: { requestId: id } }),
      prisma.trainingRequest.update({
        where: { id },
        data: { ...shared, dates: { create: dateData } },
      }),
    ]);
    revalidatePath("/aanvragen");
    revalidatePath(`/aanvragen/${id}`);
    redirect(`/aanvragen/${id}`);
  }

  const created = await prisma.trainingRequest.create({
    data: { ...shared, dates: { create: dateData } },
  });
  revalidatePath("/aanvragen");
  redirect(`/aanvragen/${created.id}`);
}

export async function deleteRequest(formData: FormData): Promise<void> {
  await requirePlanner();
  const id = String(formData.get("id") || "");
  await prisma.trainingRequest.delete({ where: { id } });
  revalidatePath("/aanvragen");
  redirect("/aanvragen");
}

export async function updateSettings(input: {
  requestId: string;
  travelMode: string;
  fixedBufferMin: number;
  overlapThreshold: string;
}): Promise<void> {
  await requirePlanner();
  await prisma.trainingRequest.update({
    where: { id: input.requestId },
    data: {
      travelMode: parseTravelMode(input.travelMode),
      fixedBufferMin: parseFixedBuffer(Number(input.fixedBufferMin)),
      overlapThreshold: parseOverlap(input.overlapThreshold),
    },
  });
  revalidatePath(`/aanvragen/${input.requestId}`);
}

export async function createOutreach(requestId: string, trainerIds: string[]): Promise<void> {
  const planner = await requirePlanner();
  if (trainerIds.length === 0) return;
  const match = await computeMatch(requestId, planner.name, await requestBaseUrl());
  if (!match) return;

  for (const trainerId of trainerIds) {
    const trainer = match.trainers.find((item) => item.id === trainerId);
    if (!trainer) continue;
    const snapshot = JSON.stringify(snapshotFromTrainer(trainer, match.request));
    const existing = await prisma.outreach.findUnique({
      where: { requestId_trainerId: { requestId, trainerId } },
    });
    if (existing) {
      if (existing.status === "pending") {
        await prisma.outreach.update({ where: { id: existing.id }, data: { snapshot } });
      }
    } else {
      await prisma.outreach.create({
        data: {
          requestId,
          trainerId,
          token: randomBytes(24).toString("base64url"),
          snapshot,
          status: "pending",
        },
      });
    }
  }

  if (match.request.status !== "confirmed") {
    await prisma.trainingRequest.update({ where: { id: requestId }, data: { status: "outreach" } });
  }
  revalidatePath(`/aanvragen/${requestId}`);
}

export async function confirmTrainer(requestId: string, trainerId: string): Promise<void> {
  await requirePlanner();
  const trainer = await prisma.trainer.findUnique({ where: { id: trainerId } });
  if (!trainer) return;
  await prisma.trainingRequest.update({
    where: { id: requestId },
    data: {
      status: "confirmed",
      confirmedTrainerId: trainer.id,
      confirmedTrainerName: trainer.name,
    },
  });
  revalidatePath(`/aanvragen/${requestId}`);
}

export async function sendTrainerEmail(requestId: string): Promise<{ message: string }> {
  const planner = await requirePlanner();
  const request = await prisma.trainingRequest.findUnique({
    where: { id: requestId },
    include: { dates: { orderBy: { sortOrder: "asc" } } },
  });
  if (!request?.confirmedTrainerId) return { message: "Bevestig eerst een trainer." };
  const trainer = await prisma.trainer.findUnique({ where: { id: request.confirmedTrainerId } });
  if (!trainer) return { message: "Ik kan de trainer niet meer vinden." };

  const dates = request.dates.map((date) => ({
    date: date.date,
    startTime: date.startTime,
    endTime: date.endTime,
    city: date.city || request.defaultCity,
    venue: date.venue || request.defaultVenue,
  }));
  const trainerName = request.confirmedTrainerName || trainer.name;
  const email = buildConfirmationEmail({
    trainerName,
    plannerName: planner.name,
    title: request.title,
    clientName: request.clientName,
    dates,
  });
  const result = await sendConfirmationEmail({
    to: trainer.email,
    subject: email.subject,
    text: email.text,
    icsFilename: icsFilename(request.title),
    icsContent: buildRequestIcs({
      requestId: request.id,
      title: request.title,
      clientName: request.clientName,
      trainerName,
      dates,
    }),
  });
  if (result.mode === "sent") return { message: `Verstuurd naar ${trainer.email}.` };
  if (result.mode === "failed") {
    return { message: "Het versturen lukte niet. Je kunt het bestand wel downloaden." };
  }
  return { message: "E-mail versturen staat nog uit. Download de uitnodiging en stuur die zelf." };
}
