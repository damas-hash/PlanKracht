"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";

export async function respondAction(
  _prev: { error: string },
  formData: FormData,
): Promise<{ error: string }> {
  await ensureSeeded();
  const token = String(formData.get("token") || "");
  const status = String(formData.get("status") || "");
  const note = String(formData.get("note") || "").trim().slice(0, 1000);
  if (status !== "yes" && status !== "discuss" && status !== "no") {
    return { error: "Kies een van de drie antwoorden." };
  }
  const outreach = await prisma.outreach.findUnique({ where: { token } });
  if (!outreach) return { error: "Deze link herken ik niet." };
  await prisma.outreach.update({
    where: { id: outreach.id },
    data: { status, note, respondedAt: new Date() },
  });
  revalidatePath(`/aanvragen/${outreach.requestId}`);
  revalidatePath(`/reageer/${token}`);
  redirect(`/reageer/${token}`);
}
