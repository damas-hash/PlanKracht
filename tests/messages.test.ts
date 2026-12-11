import { describe, expect, it } from "vitest";
import { toWhatsAppNumber } from "@/lib/phone";
import {
  buildConfirmationEmail,
  buildWhatsAppHref,
  buildWhatsAppMessage,
  sendConfirmationEmail,
  sendWhatsAppCloud,
} from "@/lib/messages";

const dates = [
  {
    date: "2027-01-19",
    startTime: "09:00",
    endTime: "12:30",
    city: "Utrecht",
    venue: "Academiegebouw",
    status: "available" as const,
    busyRanges: [],
  },
  {
    date: "2027-01-21",
    startTime: "13:00",
    endTime: "16:30",
    city: "Rotterdam",
    venue: "WTC Beursplein",
    status: "short" as const,
    busyRanges: ["13:00 - 14:00"],
  },
];

describe("WhatsApp-bericht", () => {
  const message = buildWhatsAppMessage({
    trainerName: "Sanne Veldhuis",
    plannerName: "Alex Martens",
    title: "Feedback in de praktijk",
    clientName: "Zorggroep Horizon",
    dates,
    responseUrl: "https://plankracht.test/reageer/abc",
  });

  it("schrijft informeel en noemt de korte overlap zonder titel", () => {
    expect(message).toContain("Hoi Sanne,");
    expect(message).toContain("Kun je Feedback in de praktijk doen bij Zorggroep Horizon?");
    expect(message).toContain("Feedback in de praktijk");
    expect(message).toContain("Zorggroep Horizon");
    expect(message).toContain("09:00 tot 12:30");
    expect(message).toContain("Academiegebouw in Utrecht");
    expect(message).toContain("WTC Beursplein in Rotterdam");
    expect(message).toContain("13:00 - 14:00");
    expect(message).toContain("te verschuiven");
    expect(message).toContain("https://plankracht.test/reageer/abc");
    expect(message).not.toContain("—");
    expect(message).not.toMatch(/\bu\b|\buw\b/i);
    expect(message).not.toMatch(/titel|onderwerp|geheim/i);
  });

  it("maakt een wa.me-link van een Nederlands nummer", () => {
    expect(toWhatsAppNumber("06 12 34 56 78")).toBe("31612345678");
    expect(toWhatsAppNumber("+31 6 12345678")).toBe("31612345678");
    const href = buildWhatsAppHref("06-12345678", message);
    expect(href?.startsWith("https://wa.me/31612345678?text=")).toBe(true);
  });

  it("stuurt niets naar de Cloud API zonder sleutels", async () => {
    const result = await sendWhatsAppCloud({ toDigits: "31612345678", body: "Hoi", token: "", phoneNumberId: "" });
    expect(result.mode).toBe("not_configured");
  });
});

describe("bevestigingsmail", () => {
  it("houdt een leesbaar voorbeeld en stuurt alleen met een sleutel", async () => {
    const email = buildConfirmationEmail({
      trainerName: "Sanne Veldhuis",
      plannerName: "Alex Martens",
      title: "Feedback in de praktijk",
      clientName: "Zorggroep Horizon",
      dates,
    });
    expect(email.subject).toBe("Bevestigd: Feedback in de praktijk");
    expect(email.text).toContain("Hoi Sanne,");
    expect(email.text).toContain(".ics");
    expect(email.text).not.toContain("—");
    expect(email.text).not.toMatch(/km-vergoeding|€/);

    const skipped = await sendConfirmationEmail({
      to: "sanne@example.com",
      subject: email.subject,
      text: email.text,
      icsFilename: "training.ics",
      icsContent: "BEGIN:VCALENDAR",
      apiKey: "",
    });
    expect(skipped.mode).toBe("not_configured");

    let body: { attachments?: Array<{ filename: string }> } | undefined;
    const sent = await sendConfirmationEmail({
      to: "sanne@example.com",
      subject: email.subject,
      text: email.text,
      icsFilename: "training.ics",
      icsContent: "BEGIN:VCALENDAR",
      apiKey: "re_test",
      from: "PlanKracht <planning@example.com>",
      fetchImpl: async (_url, init) => {
        body = JSON.parse(String(init?.body));
        return new Response("{}", { status: 200 });
      },
    });
    expect(sent.mode).toBe("sent");
    expect(body?.attachments?.[0]?.filename).toBe("training.ics");
  });
});
