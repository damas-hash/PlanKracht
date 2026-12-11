import { buildTrainingIcs } from "@/lib/ics-build";

export type CalendarDate = {
  date: string;
  startTime: string;
  endTime: string;
  city: string;
  venue: string;
};

export function buildRequestIcs(input: {
  requestId: string;
  title: string;
  clientName: string;
  trainerName: string;
  dates: CalendarDate[];
}): string {
  return buildTrainingIcs(
    input.dates.map((date) => ({
      uid: `${input.requestId}-${date.date}-${date.startTime.replace(":", "")}@plankracht`,
      date: date.date,
      startTime: date.startTime,
      endTime: date.endTime,
      summary: input.title,
      location: [date.venue, date.city].filter(Boolean).join(", "),
      description: `Training voor ${input.clientName}. Trainer: ${input.trainerName}.`,
    })),
  );
}

export function icsFilename(title: string): string {
  const slug = title
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${slug || "training"}.ics`;
}
