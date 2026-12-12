import type { MessageDate } from "@/lib/messages";

export type OutreachSnapshot = {
  trainerName: string;
  title: string;
  clientName: string;
  dates: MessageDate[];
};

export function parseSnapshot(raw: string): OutreachSnapshot | null {
  try {
    const data = JSON.parse(raw) as Partial<OutreachSnapshot>;
    if (!data || !Array.isArray(data.dates)) return null;
    return {
      trainerName: String(data.trainerName ?? ""),
      title: String(data.title ?? ""),
      clientName: String(data.clientName ?? ""),
      dates: data.dates.map((date) => ({
        date: String(date.date ?? ""),
        startTime: String(date.startTime ?? ""),
        endTime: String(date.endTime ?? ""),
        city: String(date.city ?? ""),
        venue: String(date.venue ?? ""),
        status: date.status === "short" || date.status === "busy" ? date.status : "available",
        busyRanges: Array.isArray(date.busyRanges) ? date.busyRanges.map(String) : [],
      })),
    };
  } catch {
    return null;
  }
}
