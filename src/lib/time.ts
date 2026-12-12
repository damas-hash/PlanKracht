const AMSTERDAM = "Europe/Amsterdam";

type Parts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  weekday: number;
};

function readParts(date: Date, timeZone: string): Parts {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const bag: Record<string, string> = {};
  for (const part of dtf.formatToParts(date)) {
    if (part.type !== "literal") bag[part.type] = part.value;
  }
  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  return {
    year: Number(bag.year),
    month: Number(bag.month),
    day: Number(bag.day),
    hour: Number(bag.hour === "24" ? "0" : bag.hour),
    minute: Number(bag.minute),
    second: Number(bag.second),
    weekday: weekdayMap[bag.weekday] ?? 0,
  };
}

/** Interprets a wall-clock time in a timezone as a UTC instant. */
export function zonedLocalToUtc(
  date: string,
  time: string,
  timeZone = AMSTERDAM,
): Date {
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute, 0);
  const parts = readParts(new Date(utcGuess), timeZone);
  const asZone = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
  const offset = asZone - utcGuess;
  return new Date(utcGuess - offset);
}

export function amsterdamParts(date: Date): Parts {
  return readParts(date, AMSTERDAM);
}

export function formatTimeAmsterdam(date: Date): string {
  const parts = amsterdamParts(date);
  return `${String(parts.hour).padStart(2, "0")}:${String(parts.minute).padStart(2, "0")}`;
}

export function formatDutchDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const noon = new Date(Date.UTC(year, month - 1, day, 12));
  return new Intl.DateTimeFormat("nl-NL", {
    weekday: "short",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(noon);
}

export function formatDutchDateLong(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const noon = new Date(Date.UTC(year, month - 1, day, 12));
  return new Intl.DateTimeFormat("nl-NL", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(noon);
}

export type DayType = "weekday" | "saturday" | "sunday";

export function dayTypeOf(date: Date): DayType {
  const weekday = amsterdamParts(date).weekday;
  if (weekday === 0) return "sunday";
  if (weekday === 6) return "saturday";
  return "weekday";
}

/** Half-hour bucket in Amsterdam, such as "08:30". */
export function timeSlotOf(date: Date): string {
  const parts = amsterdamParts(date);
  const minute = parts.minute < 30 ? 0 : 30;
  return `${String(parts.hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

/**
 * Weekday rush in the Netherlands: 07:30-09:30 and 16:00-18:30.
 * The end minute is exclusive.
 */
export function isWeekdayRush(date: Date): boolean {
  const parts = amsterdamParts(date);
  if (parts.weekday === 0 || parts.weekday === 6) return false;
  const minutes = parts.hour * 60 + parts.minute;
  const morning = minutes >= 7 * 60 + 30 && minutes < 9 * 60 + 30;
  const evening = minutes >= 16 * 60 && minutes < 18 * 60 + 30;
  return morning || evening;
}

export function formatBusyRange(start: Date, end: Date): string {
  const minutes = (end.getTime() - start.getTime()) / 60000;
  if (minutes >= 20 * 60) return "hele dag";
  return `${formatTimeAmsterdam(start)} - ${formatTimeAmsterdam(end)}`;
}

export function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60000);
}
