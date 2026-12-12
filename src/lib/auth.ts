import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { ensureSeeded } from "@/lib/seed";

const COOKIE = "plankracht_session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 14;

function secret(): string {
  return process.env.AUTH_SECRET || "plankracht-lokale-dev-sleutel";
}

function sign(payload: string): string {
  const signature = createHmac("sha256", secret()).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

function readToken(token: string): { id: string; exp: number } | null {
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;
  const payload = token.slice(0, dot);
  const signature = token.slice(dot + 1);
  const expected = createHmac("sha256", secret()).update(payload).digest("base64url");
  const left = Buffer.from(signature);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString()) as { id?: string; exp?: number };
    if (!data.id || !data.exp || data.exp < Date.now()) return null;
    return { id: data.id, exp: data.exp };
  } catch {
    return null;
  }
}

export async function login(email: string, password: string): Promise<boolean> {
  const planner = await prisma.planner.findUnique({
    where: { email: email.trim().toLowerCase() },
  });
  if (!planner || !verifyPassword(password, planner.passwordHash)) return false;
  const payload = Buffer.from(
    JSON.stringify({ id: planner.id, exp: Date.now() + MAX_AGE_SECONDS * 1000 }),
  ).toString("base64url");
  const jar = await cookies();
  jar.set(COOKIE, sign(payload), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
  return true;
}

export async function logout(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function currentPlanner() {
  await ensureSeeded();
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  const data = readToken(token);
  if (!data) return null;
  return prisma.planner.findUnique({ where: { id: data.id } });
}

export async function requirePlanner() {
  const planner = await currentPlanner();
  if (!planner) redirect("/login");
  return planner;
}
