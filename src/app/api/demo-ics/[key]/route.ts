import { NextResponse } from "next/server";
import { demoIcs } from "@/lib/demo-ics";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ key: string }> }) {
  const { key } = await context.params;
  const body = demoIcs(key);
  if (!body) return new NextResponse("Onbekende demo-agenda", { status: 404 });
  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
