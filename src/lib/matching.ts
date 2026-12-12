import type { AvailabilityStatus } from "@/lib/availability";
import { evaluateAvailability, evaluationWindow } from "@/lib/availability";
import { parseOverlap, parseTravelMode, type OverlapSetting, type TravelMode } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { loadIcsBusy } from "@/lib/ics-load";
import { buildWhatsAppHref, buildWhatsAppMessage, type MessageDate } from "@/lib/messages";
import { overallStatus, rankTrainers } from "@/lib/ranking";
import { parseSnapshot, type OutreachSnapshot } from "@/lib/snapshot";
import { parseTags } from "@/lib/tags";
import { addMinutes, formatDutchDate, zonedLocalToUtc } from "@/lib/time";
import { exceedsPreference, travelBufferMinutes } from "@/lib/travel";
import { getDriveMinutes } from "@/lib/travel-service";

export type MatchDate = MessageDate & {
  label: string;
  driveMinutes: number;
  bufferMinutes: number;
  estimated: boolean;
  recognized: boolean;
  abovePreference: boolean;
};

export type MatchTrainer = {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  maxTravelMinutes: number;
  specialties: string[];
  overall: AvailabilityStatus;
  travelMinutes: number;
  icsError: boolean;
  dates: MatchDate[];
  outreach: {
    status: string;
    note: string;
    url: string;
    message: string;
    href: string | null;
  } | null;
};

export type MatchView = {
  request: {
    id: string;
    title: string;
    clientName: string;
    status: string;
    defaultCity: string;
    defaultVenue: string;
    travelMode: TravelMode;
    fixedBufferMin: number;
    overlapThreshold: OverlapSetting;
    confirmedTrainerId: string | null;
    confirmedTrainerName: string | null;
  };
  schedule: Array<{
    date: string;
    label: string;
    startTime: string;
    endTime: string;
    city: string;
    venue: string;
  }>;
  trainers: MatchTrainer[];
  travelNote: string;
};

export async function computeMatch(
  requestId: string,
  plannerName: string,
  baseUrl: string,
): Promise<MatchView | null> {
  const request = await prisma.trainingRequest.findUnique({
    where: { id: requestId },
    include: {
      dates: { orderBy: [{ sortOrder: "asc" }, { date: "asc" }] },
      outreaches: true,
    },
  });
  if (!request) return null;

  const trainers = await prisma.trainer.findMany({
    include: { busyBlocks: true },
    orderBy: { name: "asc" },
  });

  const schedule = request.dates.map((date) => ({
    date: date.date,
    label: formatDutchDate(date.date),
    startTime: date.startTime,
    endTime: date.endTime,
    city: date.city || request.defaultCity,
    venue: date.venue || request.defaultVenue,
  }));

  const mode = parseTravelMode(request.travelMode);
  const threshold = parseOverlap(request.overlapThreshold);
  const range = scheduleRange(schedule);

  const icsResults = await Promise.all(
    trainers.map((trainer) => loadIcsBusy(trainer.icsUrl, range.start, range.end)),
  );

  const jobs = trainers.flatMap((trainer, trainerIndex) =>
    schedule.map((date, dateIndex) => ({
      trainerIndex,
      dateIndex,
      origin: trainer.city,
      destination: date.city,
      departure: zonedLocalToUtc(date.date, date.startTime),
    })),
  );
  const drives = await Promise.all(
    jobs.map((job) => getDriveMinutes(job.origin, job.destination, job.departure)),
  );
  const driveAt = (trainerIndex: number, dateIndex: number) =>
    drives[trainerIndex * schedule.length + dateIndex];

  const outreachByTrainer = new Map(request.outreaches.map((item) => [item.trainerId, item]));

  const rows = trainers.map((trainer, trainerIndex) => {
    const busy = [
      ...trainer.busyBlocks.map((block) => ({ start: block.start, end: block.end })),
      ...icsResults[trainerIndex].blocks,
    ];
    const dates: MatchDate[] = schedule.map((date, dateIndex) => {
      const drive = driveAt(trainerIndex, dateIndex);
      const bufferMinutes = travelBufferMinutes(mode, drive.minutes, request.fixedBufferMin);
      const window = evaluationWindow(date.date, date.startTime, date.endTime, bufferMinutes);
      const availability = evaluateAvailability({
        windowStart: window.start,
        windowEnd: window.end,
        busy,
        threshold,
      });
      return {
        ...date,
        driveMinutes: drive.minutes,
        bufferMinutes,
        estimated: drive.estimated,
        recognized: drive.recognized,
        abovePreference: exceedsPreference(drive.minutes, trainer.maxTravelMinutes),
        status: availability.status,
        busyRanges: availability.busyRanges,
      };
    });

    const outreach = outreachByTrainer.get(trainer.id) ?? null;
    const snapshot = outreach ? parseSnapshot(outreach.snapshot) : null;
    const messageDates = snapshot?.dates?.length ? snapshot.dates : dates;
    const message = outreach
      ? buildWhatsAppMessage({
          trainerName: snapshot?.trainerName || trainer.name,
          plannerName,
          title: snapshot?.title || request.title,
          clientName: snapshot?.clientName || request.clientName,
          dates: messageDates,
          responseUrl: `${baseUrl}/reageer/${outreach.token}`,
        })
      : "";

    return {
      id: trainer.id,
      name: trainer.name,
      email: trainer.email,
      phone: trainer.phone,
      city: trainer.city,
      maxTravelMinutes: trainer.maxTravelMinutes,
      specialties: parseTags(trainer.specialties),
      overall: overallStatus(dates.map((date) => date.status)),
      travelMinutes: dates.reduce((max, date) => Math.max(max, date.driveMinutes), 0),
      statuses: dates.map((date) => date.status),
      icsError: icsResults[trainerIndex].error,
      dates,
      outreach: outreach
        ? {
            status: outreach.status,
            note: outreach.note,
            url: `${baseUrl}/reageer/${outreach.token}`,
            message,
            href: buildWhatsAppHref(trainer.phone, message),
          }
        : null,
    };
  });

  const ranked = rankTrainers(rows).map((row) => {
    const { statuses, ...trainer } = row;
    void statuses;
    return trainer;
  });
  const sources = new Set(rows.flatMap((row) => row.dates.map((date) => (date.estimated ? "estimate" : "google"))));
  let travelNote = "Rijtijd via Google Maps, met de verkeersverwachting voor het tijdstip van de training.";
  if (sources.has("estimate") && sources.has("google")) {
    travelNote = "Een deel van de rijtijden komt van Google. De rest is een schatting.";
  } else if (sources.has("estimate") || sources.size === 0) {
    travelNote =
      "Schatting op basis van gebruikelijke rijtijden in Nederland, met een opslag in de ochtend- en avondspits.";
  }

  return {
    request: {
      id: request.id,
      title: request.title,
      clientName: request.clientName,
      status: request.status,
      defaultCity: request.defaultCity,
      defaultVenue: request.defaultVenue,
      travelMode: mode,
      fixedBufferMin: request.fixedBufferMin,
      overlapThreshold: threshold,
      confirmedTrainerId: request.confirmedTrainerId,
      confirmedTrainerName: request.confirmedTrainerName,
    },
    schedule,
    trainers: ranked,
    travelNote,
  };
}

export function snapshotFromTrainer(
  trainer: MatchTrainer,
  request: { title: string; clientName: string },
): OutreachSnapshot {
  return {
    trainerName: trainer.name,
    title: request.title,
    clientName: request.clientName,
    dates: trainer.dates.map((date) => ({
      date: date.date,
      startTime: date.startTime,
      endTime: date.endTime,
      city: date.city,
      venue: date.venue,
      status: date.status,
      busyRanges: date.busyRanges,
    })),
  };
}

function scheduleRange(schedule: Array<{ date: string }>): { start: Date; end: Date } {
  if (schedule.length === 0) {
    const now = new Date();
    return { start: now, end: now };
  }
  const first = schedule.reduce((min, date) => (date.date < min ? date.date : min), schedule[0].date);
  const last = schedule.reduce((max, date) => (date.date > max ? date.date : max), schedule[0].date);
  return {
    start: zonedLocalToUtc(first, "00:00"),
    end: addMinutes(zonedLocalToUtc(last, "23:30"), 60),
  };
}
