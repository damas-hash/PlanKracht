import { describe, expect, it } from "vitest";
import { buildTrainingIcs, trainingInstants } from "@/lib/ics-build";
import { parseIcsBusyBlocks } from "@/lib/ics-parse";
import { zonedLocalToUtc } from "@/lib/time";

describe("kalenderuitnodiging", () => {
  const ics = buildTrainingIcs([
    {
      uid: "aanvraag-1-20270119@plankracht",
      date: "2027-01-19",
      startTime: "09:00",
      endTime: "12:30",
      summary: "Feedback in de praktijk",
      location: "Academiegebouw, Utrecht",
      description: "Training voor Zorggroep Horizon. Trainer: Sanne Veldhuis",
    },
    {
      uid: "aanvraag-1-20270121@plankracht",
      date: "2027-01-21",
      startTime: "13:00",
      endTime: "16:30",
      summary: "Feedback, oefenen; dag 2",
      location: "WTC Beursplein, Rotterdam",
      description: "Training voor Zorggroep Horizon. Trainer: Sanne Veldhuis",
    },
  ]);

  it("maakt een geldige meerdaagse agenda met van-tot en plaats per datum", () => {
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("VERSION:2.0");
    expect(ics).toContain("PRODID:-//PlanKracht//Training//NL");
    expect(ics).toContain("BEGIN:VTIMEZONE");
    expect(ics).toContain("TZID:Europe/Amsterdam");
    expect(ics.split("BEGIN:VEVENT")).toHaveLength(3);
    expect(ics).toContain("DTSTART;TZID=Europe/Amsterdam:20270119T090000");
    expect(ics).toContain("DTEND;TZID=Europe/Amsterdam:20270119T123000");
    expect(ics).toContain("DTSTART;TZID=Europe/Amsterdam:20270121T130000");
    expect(ics).toContain("DTEND;TZID=Europe/Amsterdam:20270121T163000");
    expect(ics).toContain("LOCATION:Academiegebouw\\, Utrecht");
    expect(ics).toContain("LOCATION:WTC Beursplein\\, Rotterdam");
    expect(ics).toContain("SUMMARY:Feedback\\, oefenen\\; dag 2");
    expect(ics).not.toMatch(/km-vergoeding|reiskosten|€|euro per/i);
  });

  it("komt via de parser weer uit op dezelfde tijden", () => {
    const blocks = parseIcsBusyBlocks(
      ics,
      zonedLocalToUtc("2027-01-01", "00:00"),
      zonedLocalToUtc("2027-02-01", "00:00"),
    );
    expect(blocks).toHaveLength(2);
    const first = trainingInstants("2027-01-19", "09:00", "12:30");
    expect(blocks[0].start.toISOString()).toBe(first.start.toISOString());
    expect(blocks[0].end.toISOString()).toBe(first.end.toISOString());
    expect(JSON.stringify(blocks)).not.toContain("Zorggroep");
    expect(JSON.stringify(blocks)).not.toContain("Sanne");
  });

  it("rekent zomertijd terug naar UTC", () => {
    const summer = trainingInstants("2027-07-15", "09:00", "12:30");
    expect(summer.start.toISOString()).toBe("2027-07-15T07:00:00.000Z");
    const winter = trainingInstants("2027-01-19", "09:00", "12:30");
    expect(winter.start.toISOString()).toBe("2027-01-19T08:00:00.000Z");
  });
});
