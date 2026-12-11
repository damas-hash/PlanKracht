"use server";

import { redirect } from "next/navigation";
import { login, logout } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";

export async function loginAction(
  _prev: { error: string },
  formData: FormData,
): Promise<{ error: string }> {
  await ensureSeeded();
  const email = String(formData.get("email") || "");
  const password = String(formData.get("password") || "");
  const ok = await login(email, password);
  if (!ok) return { error: "Dit e-mailadres en wachtwoord herken ik niet." };
  redirect("/aanvragen");
}

export async function logoutAction(): Promise<void> {
  await logout();
  redirect("/login");
}
