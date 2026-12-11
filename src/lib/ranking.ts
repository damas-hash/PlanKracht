import type { AvailabilityStatus } from "@/lib/availability";

const STATUS_ORDER: Record<AvailabilityStatus, number> = {
  available: 0,
  short: 1,
  busy: 2,
};

export type RankableTrainer = {
  id: string;
  name: string;
  travelMinutes: number;
  statuses: AvailabilityStatus[];
};

export function overallStatus(statuses: AvailabilityStatus[]): AvailabilityStatus {
  if (statuses.length === 0) return "available";
  if (statuses.some((status) => status === "busy")) return "busy";
  if (statuses.some((status) => status === "short")) return "short";
  return "available";
}

export function rankTrainers<T extends RankableTrainer>(trainers: T[]): T[] {
  return [...trainers].sort((a, b) => {
    const statusDelta =
      STATUS_ORDER[overallStatus(a.statuses)] - STATUS_ORDER[overallStatus(b.statuses)];
    if (statusDelta !== 0) return statusDelta;
    if (a.travelMinutes !== b.travelMinutes) return a.travelMinutes - b.travelMinutes;
    return a.name.localeCompare(b.name, "nl");
  });
}
