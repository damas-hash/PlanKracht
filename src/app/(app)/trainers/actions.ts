"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requirePlanner } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { trainerSchema } from "@/lib/schemas";
import { parseTags } from "@/lib/tags";
import { zonedLocalToUtc } from "@/lib/time";

export async function saveTrainer(
  _prev: { error: string },
  formData: FormData,
): Promise<{ error: string }> {
  await requirePlanner();
  const parsed = trainerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    city: formData.get("city"),
    maxTravelMinutes: formData.get("maxTravelMinutes"),
    specialties: formData.get("specialties") || "",
    icsUrl: formData.get("icsUrl") || "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Controleer de velden." };

  const data = {
    name: parsed.data.name,
    email: parsed.data.email.toLowerCase(),
    phone: parsed.data.phone,
    city: parsed.data.city,
    maxTravelMinutes: parsed.data.maxTravelMinutes,
    specialties: JSON.stringify(parseTags(parsed.data.specialties)),
    icsUrl: parsed.data.icsUrl || null,
  };
  const id = String(formData.get("id") || "");
  if (id) {
    await prisma.trainer.update({ where: { id }, data });
  } else {
    await prisma.trainer.create({ data });
  }
  revalidatePath("/trainers");
  redirect("/trainers");
}

export async function deleteTrainer(formData: FormData): Promise<void> {
  await requirePlanner();
  const id = String(formData.get("id") || "");
  await prisma.trainer.delete({ where: { id } });
  revalidatePath("/trainers");
  redirect("/trainers");
}

export async function addBusyBlock(
  _prev: { error: string },
  formData: FormData,
): Promise<{ error: string }> {
  await requirePlanner();
  const trainerId = String(formData.get("trainerId") || "");
  const date = String(formData.get("date") || "");
  const start = String(formData.get("start") || "");
  const end = String(formData.get("end") || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(start) || !/^\d{2}:\d{2}$/.test(end)) {
    return { error: "Vul een datum en twee tijden in." };
  }
  if (start >= end) return { error: "Het einde moet na het begin liggen, op dezelfde dag." };
  await prisma.busyBlock.create({
    data: {
      trainerId,
      start: zonedLocalToUtc(date, start),
      end: zonedLocalToUtc(date, end),
      source: "local",
    },
  });
  revalidatePath(`/trainers/${trainerId}`);
  redirect(`/trainers/${trainerId}`);
}

export async function deleteBusyBlock(formData: FormData): Promise<void> {
  await requirePlanner();
  const id = String(formData.get("id") || "");
  const trainerId = String(formData.get("trainerId") || "");
  await prisma.busyBlock.delete({ where: { id } });
  revalidatePath(`/trainers/${trainerId}`);
}
