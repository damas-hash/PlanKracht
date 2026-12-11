import { describe, expect, it } from "vitest";
import { evaluateAvailability, evaluationWindow, type BusyInterval } from "@/lib/availability";
import { demoIcs } from "@/lib/demo-ics";
import { parseIcsBusyBlocks } from "@/lib/ics-parse";
import { formatBusyRange, zonedLocalToUtc } from "@/lib/time";

function block(date: string, start: string, end: string): BusyInterval {
  return { start: zonedLocalToUtc(date, start), end: zonedLocalToUtc(date, end) };
}

describe("beschikbaarheid en korte overlap", () => {
  const window = evaluationWindow("2027-01-21", "13:00", "16:30", 30);

  it("rekent het venster als training plus buffer ervoor en erna", () => {
    expect(window.start.toISOString()).toBe(zonedLocalToUtc("2027-01-21", "12:30").toISOString());
    expect(window.end.toISOString()).toBe(zonedLocalToUtc("2027-01-21", "17:00").toISOString());
  });

  it("is vrij als niets overlapt, ook als een blok alleen raakt", () => {
    const result = evaluateAvailability({
      windowStart: window.start,
      windowEnd: window.end,
      busy: [block("2027-01-21", "11:00", "12:30"), block("2027-01-21", "17:00", "18:00")],
      threshold: "60",
    });
    expect(result.status).toBe("available");
    expect(result.busyRanges).toEqual([]);
  });

  it("zet een uitroepteken bij een korte overlap binnen de drempel", () => {
    const result = evaluateAvailability({
      windowStart: window.start,
      windowEnd: window.end,
      busy: [block("2027-01-21", "13:00", "14:00")],
      threshold: "60",
    });
    expect(result.status).toBe("short");
    expect(result.overlapMinutes).toBe(60);
    expect(result.busyRanges).toEqual(["13:00 - 14:00"]);
    expect(JSON.stringify(result)).not.toMatch(/titel|summary|onderwerp/i);
  });

  it("markeert bezet als de overlap langer is dan de drempel", () => {
    const result = evaluateAvailability({
      windowStart: window.start,
      windowEnd: window.end,
      busy: [block("2027-01-21", "13:00", "14:00")],
      threshold: "30",
    });
    expect(result.status).toBe("busy");
  });

  it("markeert elke overlap als bezet wanneer de korte overlap uit staat", () => {
    const result = evaluateAvailability({
      windowStart: window.start,
      windowEnd: window.end,
      busy: [block("2027-01-21", "16:45", "17:15")],
      threshold: "off",
    });
    expect(result.status).toBe("busy");
    expect(result.overlapMinutes).toBe(15);
  });

  it("telt meerdere korte blokken samen", () => {
    const result = evaluateAvailability({
      windowStart: window.start,
      windowEnd: window.end,
      busy: [block("2027-01-21", "12:40", "13:10"), block("2027-01-21", "16:20", "16:50")],
      threshold: "30",
    });
    expect(result.overlapMinutes).toBe(60);
    expect(result.status).toBe("busy");
  });

  it("noemt een lang blok een hele dag, zonder titel", () => {
    expect(formatBusyRange(zonedLocalToUtc("2027-01-19", "00:00"), zonedLocalToUtc("2027-01-20", "00:00"))).toBe(
      "hele dag",
    );
  });
});

describe("ICS, alleen bezette tijd", () => {
  const rangeStart = zonedLocalToUtc("2027-01-01", "00:00");
  const rangeEnd = zonedLocalToUtc("2027-02-01", "00:00");

  it("leest DTSTART en DTEND en laat titels volledig weg", () => {
    const ics = `BEGIN:VCALENDAR
BEGIN:VEVENT
SUMMARY:Geheim gesprek met de directie
DESCRIPTION:Niet tonen, ook geen locatie van de klant
LOCATION:Vertrouwelijk adres
DTSTART:20270121T120000Z
DTEND:20270121T130000Z
END:VEVENT
END:VCALENDAR`;
    const blocks = parseIcsBusyBlocks(ics, rangeStart, rangeEnd);
    expect(blocks).toHaveLength(1);
    expect(Object.keys(blocks[0]).sort()).toEqual(["end", "start"]);
    expect(blocks[0].start.toISOString()).toBe("2027-01-21T12:00:00.000Z");
    expect(blocks[0].end.toISOString()).toBe("2027-01-21T13:00:00.000Z");
    expect(JSON.stringify(blocks)).not.toContain("Geheim");
    expect(JSON.stringify(blocks)).not.toContain("Vertrouwelijk");
  });

  it("begrijpt Amsterdam-tijden, inklapbare regels en een lege samenvatting", () => {
    const ics = [
      "BEGIN:VCALENDAR",
      "BEGIN:VEVENT",
      "SUMMARY:Dit mag niet",
      " overleven na het uitvouwen",
      "DTSTART;TZID=Europe/Amsterdam:20270119T090000",
      "DTEND;TZID=Europe/Am",
      " sterdam:20270119T123000",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\n");
    const blocks = parseIcsBusyBlocks(ics, rangeStart, rangeEnd);
    expect(blocks).toHaveLength(1);
    expect(blocks[0].start.toISOString()).toBe(zonedLocalToUtc("2027-01-19", "09:00").toISOString());
    expect(blocks[0].end.toISOString()).toBe(zonedLocalToUtc("2027-01-19", "12:30").toISOString());
    expect(JSON.stringify(blocks)).not.toContain("Dit mag niet");
  });

  it("leest een hele dag als bezet van middernacht tot middernacht", () => {
    const ics = `BEGIN:VCALENDAR
BEGIN:VEVENT
SUMMARY:Vakantie
DTSTART;VALUE=DATE:20270128
DTEND;VALUE=DATE:20270129
END:VEVENT
END:VCALENDAR`;
    const blocks = parseIcsBusyBlocks(ics, rangeStart, rangeEnd);
    expect(blocks).toHaveLength(1);
    expect(formatBusyRange(blocks[0].start, blocks[0].end)).toBe("hele dag");
    expect(JSON.stringify(blocks)).not.toContain("Vakantie");
  });

  it("laat het onderwerp uit de demo-feed vallen", () => {
    const text = demoIcs("eva");
    expect(text).toContain("Vertrouwelijk coachinggesprek");
    const blocks = parseIcsBusyBlocks(text ?? "", rangeStart, rangeEnd);
    expect(blocks).toHaveLength(1);
    expect(Object.keys(blocks[0]).sort()).toEqual(["end", "start"]);
    expect(JSON.stringify(blocks)).not.toContain("Vertrouwelijk");
    expect(JSON.stringify(blocks)).not.toContain("Geheim");
    expect(blocks[0].start.toISOString()).toBe(zonedLocalToUtc("2027-01-19", "08:45").toISOString());
  });

  it("vouwt een wekelijkse reeks uit en slaat EXDATE over", () => {
    const ics = `BEGIN:VCALENDAR
BEGIN:VEVENT
SUMMARY:Vaste blokkade
DTSTART;TZID=Europe/Amsterdam:20270104T090000
DTEND;TZID=Europe/Amsterdam:20270104T100000
RRULE:FREQ=WEEKLY;COUNT=4
EXDATE;TZID=Europe/Amsterdam:20270111T090000
END:VEVENT
END:VCALENDAR`;
    const blocks = parseIcsBusyBlocks(ics, rangeStart, rangeEnd);
    const labels = blocks.map((item) => item.start.toISOString());
    expect(labels).toEqual([
      zonedLocalToUtc("2027-01-04", "09:00").toISOString(),
      zonedLocalToUtc("2027-01-18", "09:00").toISOString(),
      zonedLocalToUtc("2027-01-25", "09:00").toISOString(),
    ]);
    expect(JSON.stringify(blocks)).not.toContain("blokkade");
  });
});
