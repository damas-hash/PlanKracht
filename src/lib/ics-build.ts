import { zonedLocalToUtc } from "@/lib/time";

export type IcsEventInput = {
  uid: string;
  date: string;
  startTime: string;
  endTime: string;
  summary: string;
  location: string;
  description: string;
};

const VTIMEZONE = [
  "BEGIN:VTIMEZONE",
  "TZID:Europe/Amsterdam",
  "X-LIC-LOCATION:Europe/Amsterdam",
  "BEGIN:DAYLIGHT",
  "TZOFFSETFROM:+0100",
  "TZOFFSETTO:+0200",
  "TZNAME:CEST",
  "DTSTART:19700329T020000",
  "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU",
  "END:DAYLIGHT",
  "BEGIN:STANDARD",
  "TZOFFSETFROM:+0200",
  "TZOFFSETTO:+0100",
  "TZNAME:CET",
  "DTSTART:19701025T030000",
  "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU",
  "END:STANDARD",
  "END:VTIMEZONE",
].join("\r\n");

export function buildTrainingIcs(events: IcsEventInput[], now = new Date()): string {
  const stamp = formatUtcStamp(now);
  const body = events.map((event) => renderEvent(event, stamp)).join("\r\n");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//PlanKracht//Training//NL",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    VTIMEZONE,
    body,
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

function renderEvent(event: IcsEventInput, stamp: string): string {
  const lines = [
    "BEGIN:VEVENT",
    `UID:${icsEscape(event.uid)}`,
    `DTSTAMP:${stamp}`,
    `DTSTART;TZID=Europe/Amsterdam:${compactLocal(event.date, event.startTime)}`,
    `DTEND;TZID=Europe/Amsterdam:${compactLocal(event.date, event.endTime)}`,
    `SUMMARY:${icsEscape(event.summary)}`,
    `LOCATION:${icsEscape(event.location)}`,
    `DESCRIPTION:${icsEscape(event.description)}`,
    "END:VEVENT",
  ];
  return lines.map(foldLine).join("\r\n");
}

export function compactLocal(date: string, time: string): string {
  const [hour, minute] = time.split(":");
  return `${date.replace(/-/g, "")}T${hour}${minute}00`;
}

export function icsEscape(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\n|\r/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function foldLine(line: string): string {
  if (line.length <= 73) return line;
  const parts: string[] = [];
  let rest = line;
  parts.push(rest.slice(0, 73));
  rest = rest.slice(73);
  while (rest.length > 72) {
    parts.push(` ${rest.slice(0, 72)}`);
    rest = rest.slice(72);
  }
  if (rest) parts.push(` ${rest}`);
  return parts.join("\r\n");
}

function formatUtcStamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

export function trainingInstants(date: string, startTime: string, endTime: string): {
  start: Date;
  end: Date;
} {
  return {
    start: zonedLocalToUtc(date, startTime),
    end: zonedLocalToUtc(date, endTime),
  };
}
