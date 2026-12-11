import type { BusyInterval } from "@/lib/availability";
import { zonedLocalToUtc } from "@/lib/time";

const ALLOWED = new Set(["DTSTART", "DTEND", "RRULE", "EXDATE", "RECURRENCE-ID"]);

const WINDOWS_TZ: Record<string, string> = {
  "w. europe standard time": "Europe/Amsterdam",
  "romance standard time": "Europe/Paris",
  "gmt standard time": "Europe/London",
  utc: "UTC",
  "tzone://microsoft/custom": "Europe/Amsterdam",
};

type Prop = { name: string; value: string; params: Record<string, string> };

/**
 * Reads busy intervals from an ICS feed.
 * Titles, summaries, descriptions and locations are never parsed.
 */
export function parseIcsBusyBlocks(ics: string, rangeStart: Date, rangeEnd: Date): BusyInterval[] {
  const unfolded = unfold(ics);
  const blocks: BusyInterval[] = [];
  for (const event of extractEvents(unfolded)) {
    blocks.push(...expandEvent(event, rangeStart, rangeEnd));
  }
  return blocks.sort((a, b) => a.start.getTime() - b.start.getTime());
}

function unfold(ics: string): string {
  return ics.replace(/\r\n/g, "\n").replace(/\r/g, "\n").replace(/\n[ \t]/g, "");
}

function extractEvents(ics: string): Prop[][] {
  const events: Prop[][] = [];
  const chunks = ics.split(/BEGIN:VEVENT/i).slice(1);
  for (const chunk of chunks) {
    const body = chunk.split(/END:VEVENT/i)[0] ?? "";
    const props: Prop[] = [];
    for (const line of body.split("\n")) {
      const prop = parseLine(line);
      if (prop) props.push(prop);
    }
    if (props.length) events.push(props);
  }
  return events;
}

function parseLine(line: string): Prop | null {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("BEGIN:") || trimmed.startsWith("END:")) return null;
  const colon = trimmed.indexOf(":");
  if (colon <= 0) return null;
  const left = trimmed.slice(0, colon);
  const value = trimmed.slice(colon + 1).trim();
  const bits = left.split(";");
  const name = bits[0].toUpperCase();
  if (!ALLOWED.has(name)) return null;
  const params: Record<string, string> = {};
  for (const bit of bits.slice(1)) {
    const eq = bit.indexOf("=");
    if (eq === -1) continue;
    params[bit.slice(0, eq).toUpperCase()] = bit.slice(eq + 1).replace(/^"|"$/g, "");
  }
  return { name, value, params };
}

function expandEvent(props: Prop[], rangeStart: Date, rangeEnd: Date): BusyInterval[] {
  const startProp = props.find((prop) => prop.name === "DTSTART");
  if (!startProp) return [];
  const endProp = props.find((prop) => prop.name === "DTEND");
  const start = parseIcsDate(startProp.value, startProp.params);
  const end = endProp
    ? parseIcsDate(endProp.value, endProp.params)
    : {
        date: new Date(start.date.getTime() + (start.allDay ? 24 * 60 * 60000 : 60 * 60000)),
        allDay: start.allDay,
      };
  if (end.date.getTime() <= start.date.getTime()) return [];

  const duration = end.date.getTime() - start.date.getTime();
  const rule = props.find((prop) => prop.name === "RRULE");
  const exdates = new Set(
    props
      .filter((prop) => prop.name === "EXDATE")
      .flatMap((prop) => prop.value.split(","))
      .map((value) => parseIcsDate(value.trim(), props.find((p) => p.name === "EXDATE")?.params ?? {}).date.getTime()),
  );

  const starts = rule
    ? expandRrule(start.date, rule.value, rangeStart, rangeEnd)
    : [start.date];

  return starts
    .filter((item) => !exdates.has(item.getTime()))
    .map((item) => ({ start: item, end: new Date(item.getTime() + duration) }))
    .filter((interval) => interval.end > rangeStart && interval.start < rangeEnd);
}

function expandRrule(first: Date, rule: string, rangeStart: Date, rangeEnd: Date): Date[] {
  const parts = Object.fromEntries(
    rule.split(";").map((bit) => {
      const [key, value] = bit.split("=");
      return [key.toUpperCase(), value ?? ""];
    }),
  );
  const freq = parts.FREQ || "DAILY";
  const interval = Math.max(1, Number(parts.INTERVAL || "1"));
  const count = parts.COUNT ? Number(parts.COUNT) : Infinity;
  const until = parts.UNTIL ? parseIcsDate(parts.UNTIL, {}).date : null;
  const byday = parts.BYDAY ? parts.BYDAY.split(",") : [];
  const results: Date[] = [];
  const horizon = until && until < rangeEnd ? until : rangeEnd;

  const push = (date: Date) => {
    if (results.length >= count) return;
    if (date.getTime() < first.getTime()) return;
    if (until && date.getTime() > until.getTime()) return;
    results.push(date);
  };

  if (freq === "WEEKLY" && byday.length) {
    const cursor = new Date(first);
    cursor.setUTCHours(0, 0, 0, 0);
    const weekStart = new Date(first);
    let guard = 0;
    while (cursor <= horizon && results.length < count && guard < 800) {
      const dayCode = utcDayCode(cursor);
      const weeksFromStart = Math.floor((cursor.getTime() - startOfUtcWeek(weekStart)) / (7 * 24 * 60 * 60000));
      if (weeksFromStart % interval === 0 && byday.includes(dayCode) && cursor >= startOfUtcDay(first)) {
        const occurrence = new Date(cursor);
        occurrence.setUTCHours(first.getUTCHours(), first.getUTCMinutes(), first.getUTCSeconds(), 0);
        push(occurrence);
      }
      cursor.setUTCDate(cursor.getUTCDate() + 1);
      guard += 1;
    }
    return results;
  }

  let cursor = new Date(first);
  let guard = 0;
  while (cursor <= horizon && results.length < count && guard < 500) {
    push(new Date(cursor));
    if (freq === "MONTHLY") cursor = addMonthsUtc(cursor, interval);
    else if (freq === "WEEKLY") cursor = new Date(cursor.getTime() + interval * 7 * 24 * 60 * 60000);
    else cursor = new Date(cursor.getTime() + interval * 24 * 60 * 60000);
    guard += 1;
  }
  return results;
}

function utcDayCode(date: Date): string {
  return ["SU", "MO", "TU", "WE", "TH", "FR", "SA"][date.getUTCDay()];
}

function startOfUtcDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function startOfUtcWeek(date: Date): number {
  const day = startOfUtcDay(date);
  const weekday = day.getUTCDay();
  day.setUTCDate(day.getUTCDate() - weekday);
  return day.getTime();
}

function addMonthsUtc(date: Date, months: number): Date {
  const next = new Date(date);
  const day = next.getUTCDate();
  next.setUTCDate(1);
  next.setUTCMonth(next.getUTCMonth() + months);
  const last = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0)).getUTCDate();
  next.setUTCDate(Math.min(day, last));
  return next;
}

function parseIcsDate(value: string, params: Record<string, string>): { date: Date; allDay: boolean } {
  const raw = value.trim();
  if (params.VALUE === "DATE" || /^\d{8}$/.test(raw)) {
    const iso = `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}`;
    return { date: zonedLocalToUtc(iso, "00:00"), allDay: true };
  }

  const extended = raw.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?(Z)?$/);
  const basic = raw.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z)?$/);
  const match = extended ?? basic;
  if (!match) return { date: new Date(NaN), allDay: false };

  const year = match[1];
  const month = match[2];
  const day = match[3];
  const hour = match[4];
  const minute = match[5];
  const isUtc = Boolean(match[7]) || raw.endsWith("Z");
  const isoDate = `${year}-${month}-${day}`;
  const time = `${hour}:${minute}`;

  if (isUtc || (params.TZID ?? "").toUpperCase() === "UTC") {
    return { date: new Date(`${isoDate}T${time}:00Z`), allDay: false };
  }

  const zone = mapZone(params.TZID);
  if (zone === "UTC") return { date: new Date(`${isoDate}T${time}:00Z`), allDay: false };
  return { date: zonedLocalToUtc(isoDate, time, zone), allDay: false };
}

function mapZone(tzid: string | undefined): string {
  if (!tzid) return "Europe/Amsterdam";
  const cleaned = tzid.replace(/^"|"$/g, "");
  return WINDOWS_TZ[cleaned.toLowerCase()] ?? cleaned;
}
