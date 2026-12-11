import { NextResponse } from "next/server";
import { currentPlanner } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { buildRequestIcs, icsFilename } from "@/lib/ics-file";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const planner = await currentPlanner();
  if (!planner) return new NextResponse("Niet ingelogd", { status: 401 });

  const { id } = await context.params;
  const request = await prisma.trainingRequest.findUnique({
    where: { id },
    include: { dates: { orderBy: { sortOrder: "asc" } } },
  });
  if (!request?.confirmedTrainerName) return new NextResponse("Nog niet bevestigd", { status: 404 });

  const dates = request.dates.map((date) => ({
    date: date.date,
    startTime: date.startTime,
    endTime: date.endTime,
    city: date.city || request.defaultCity,
    venue: date.venue || request.defaultVenue,
  }));
  const body = buildRequestIcs({
    requestId: request.id,
    title: request.title,
    clientName: request.clientName,
    trainerName: request.confirmedTrainerName,
    dates,
  });

  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${icsFilename(request.title)}"`,
      "Cache-Control": "no-store",
    },
  });
}
