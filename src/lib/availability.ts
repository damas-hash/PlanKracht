import type { OverlapSetting } from "@/lib/constants";
import { addMinutes, formatBusyRange, zonedLocalToUtc } from "@/lib/time";

/** A busy interval. Only a start and an end, never a title or description. */
export type BusyInterval = {
  start: Date;
  end: Date;
};

export type AvailabilityStatus = "available" | "short" | "busy";

export type DateAvailability = {
  status: AvailabilityStatus;
  /** Preformatted ranges such as "13:00 - 14:00". No titles. */
  busyRanges: string[];
  overlapMinutes: number;
};

export function evaluationWindow(
  date: string,
  startTime: string,
  endTime: string,
  bufferMinutes: number,
): { start: Date; end: Date } {
  const start = zonedLocalToUtc(date, startTime);
  const end = zonedLocalToUtc(date, endTime);
  return {
    start: addMinutes(start, -bufferMinutes),
    end: addMinutes(end, bufferMinutes),
  };
}

export function overlapMinutes(
  windowStart: Date,
  windowEnd: Date,
  blockStart: Date,
  blockEnd: Date,
): number {
  const start = Math.max(windowStart.getTime(), blockStart.getTime());
  const end = Math.min(windowEnd.getTime(), blockEnd.getTime());
  if (end <= start) return 0;
  return Math.round((end - start) / 60000);
}

export function evaluateAvailability(input: {
  windowStart: Date;
  windowEnd: Date;
  busy: BusyInterval[];
  threshold: OverlapSetting;
}): DateAvailability {
  const hits = input.busy
    .map((block) => ({
      block,
      minutes: overlapMinutes(input.windowStart, input.windowEnd, block.start, block.end),
    }))
    .filter((hit) => hit.minutes > 0);

  if (hits.length === 0) {
    return { status: "available", busyRanges: [], overlapMinutes: 0 };
  }

  const busyRanges = hits.map((hit) => formatBusyRange(hit.block.start, hit.block.end));
  const total = hits.reduce((sum, hit) => sum + hit.minutes, 0);

  if (input.threshold === "off") {
    return { status: "busy", busyRanges, overlapMinutes: total };
  }

  const limit = Number(input.threshold);
  const eachIsShort = hits.every((hit) => hit.minutes <= limit);
  if (eachIsShort && total <= limit) {
    return { status: "short", busyRanges, overlapMinutes: total };
  }
  return { status: "busy", busyRanges, overlapMinutes: total };
}
