import { whatsAppLink } from "@/lib/phone";
import { formatDutchDateLong } from "@/lib/time";

export type MessageDate = {
  date: string;
  startTime: string;
  endTime: string;
  city: string;
  venue: string;
  status: "available" | "short" | "busy";
  busyRanges: string[];
};

export function locationLine(city: string, venue: string): string {
  if (venue && city) return `${venue} in ${city}`;
  return venue || city;
}

export function shortOverlapNote(date: Pick<MessageDate, "date" | "status" | "busyRanges">): string | null {
  if (date.status !== "short" || date.busyRanges.length === 0) return null;
  const ranges = date.busyRanges.join(" en ");
  return `Op ${formatDutchDateLong(date.date)} zie ik iets van ${ranges}. Kun je kijken of dat te verschuiven is?`;
}

export function buildWhatsAppMessage(input: {
  trainerName: string;
  plannerName: string;
  title: string;
  clientName: string;
  dates: MessageDate[];
  responseUrl: string;
}): string {
  const firstName = input.trainerName.trim().split(/\s+/)[0] || input.trainerName;
  const lines = [
    `Hoi ${firstName},`,
    "",
    `Kun je ${input.title} doen bij ${input.clientName}?`,
    "",
    ...input.dates.map(
      (date) =>
        `${formatDutchDateLong(date.date)}, ${date.startTime} tot ${date.endTime}, ${locationLine(date.city, date.venue)}`,
    ),
  ];

  const questions = input.dates.flatMap((date) => {
    const note = shortOverlapNote(date);
    return note ? [note] : [];
  });

  if (questions.length) {
    lines.push("", ...questions);
  }

  lines.push(
    "",
    "Laat het hier weten:",
    input.responseUrl,
    "",
    "Dank je wel.",
    input.plannerName.trim().split(/\s+/)[0] || input.plannerName,
  );

  return lines.join("\n");
}

export function buildWhatsAppHref(phone: string, message: string): string | null {
  return whatsAppLink(phone, message);
}

export type CloudSendResult =
  | { mode: "sent" }
  | { mode: "not_configured" }
  | { mode: "failed"; detail: string };

/**
 * Adapter for a later Meta WhatsApp Cloud API connection.
 * Without WHATSAPP_TOKEN and WHATSAPP_PHONE_NUMBER_ID it does nothing.
 */
export async function sendWhatsAppCloud(input: {
  toDigits: string;
  body: string;
  token?: string;
  phoneNumberId?: string;
  fetchImpl?: typeof fetch;
}): Promise<CloudSendResult> {
  const token = input.token ?? process.env.WHATSAPP_TOKEN;
  const phoneNumberId = input.phoneNumberId ?? process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneNumberId) return { mode: "not_configured" };

  const response = await (input.fetchImpl ?? fetch)(
    `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: input.toDigits,
        type: "text",
        text: { preview_url: true, body: input.body },
      }),
    },
  );
  if (!response.ok) {
    return { mode: "failed", detail: `WhatsApp Cloud API ${response.status}` };
  }
  return { mode: "sent" };
}

export function buildConfirmationEmail(input: {
  trainerName: string;
  plannerName: string;
  title: string;
  clientName: string;
  dates: Array<{ date: string; startTime: string; endTime: string; city: string; venue: string }>;
}): { subject: string; text: string } {
  const firstName = input.trainerName.trim().split(/\s+/)[0] || input.trainerName;
  const dateLines = input.dates.map(
    (date) =>
      `${formatDutchDateLong(date.date)}, ${date.startTime} tot ${date.endTime}, ${locationLine(date.city, date.venue)}`,
  );
  const text = [
    `Hoi ${firstName},`,
    "",
    `Fijn dat je ${input.title} voor ${input.clientName} kunt doen. Hieronder staan de afspraken. In de bijlage zit een kalenderbestand (.ics) dat je in je agenda kunt zetten.`,
    "",
    ...dateLines,
    "",
    "Lukt er toch iets niet, bel of app me even.",
    "",
    `Groet,`,
    input.plannerName,
  ].join("\n");
  return {
    subject: `Bevestigd: ${input.title}`,
    text,
  };
}

export type EmailSendResult =
  | { mode: "sent" }
  | { mode: "not_configured" }
  | { mode: "failed"; detail: string };

export async function sendConfirmationEmail(input: {
  to: string;
  subject: string;
  text: string;
  icsFilename: string;
  icsContent: string;
  apiKey?: string;
  from?: string;
  fetchImpl?: typeof fetch;
}): Promise<EmailSendResult> {
  const apiKey = input.apiKey ?? process.env.RESEND_API_KEY;
  if (!apiKey) return { mode: "not_configured" };
  const from = input.from ?? process.env.RESEND_FROM ?? "PlanKracht <planning@example.com>";
  const response = await (input.fetchImpl ?? fetch)("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [input.to],
      subject: input.subject,
      text: input.text,
      attachments: [
        {
          filename: input.icsFilename,
          content: Buffer.from(input.icsContent, "utf8").toString("base64"),
        },
      ],
    }),
  });
  if (!response.ok) return { mode: "failed", detail: `Resend ${response.status}` };
  return { mode: "sent" };
}
