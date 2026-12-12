export const PARKING_MINUTES = 15;

export const TIME_OPTIONS: string[] = [];
for (let minutes = 8 * 60; minutes <= 21 * 60; minutes += 30) {
  const hour = String(Math.floor(minutes / 60)).padStart(2, "0");
  const minute = String(minutes % 60).padStart(2, "0");
  TIME_OPTIONS.push(`${hour}:${minute}`);
}

export const TIME_PRESETS = [
  { id: "ochtend", label: "Ochtend", start: "09:00", end: "12:30" },
  { id: "middag", label: "Middag", start: "13:00", end: "16:30" },
  { id: "dag", label: "Hele dag", start: "09:30", end: "16:30" },
  { id: "avond", label: "Avond", start: "18:30", end: "21:00" },
] as const;

export const FIXED_BUFFERS = [0, 30, 45, 60] as const;

export const OVERLAP_OPTIONS = [
  { value: "off", label: "Uit" },
  { value: "30", label: "Tot 30 min" },
  { value: "60", label: "Tot 60 min" },
  { value: "90", label: "Tot 90 min" },
] as const;

export type OverlapSetting = (typeof OVERLAP_OPTIONS)[number]["value"];
export type TravelMode = "automatic" | "fixed";
export type FixedBuffer = (typeof FIXED_BUFFERS)[number];

export const DEMO_EMAIL = "planner@plankracht.nl";
export const DEMO_PASSWORD = "demo-plankracht";

export function isTimeOption(value: string): boolean {
  return TIME_OPTIONS.includes(value);
}

export function parseOverlap(value: string): OverlapSetting {
  if (value === "off" || value === "30" || value === "60" || value === "90") return value;
  return "60";
}

export function parseTravelMode(value: string): TravelMode {
  return value === "fixed" ? "fixed" : "automatic";
}

export function parseFixedBuffer(value: number): FixedBuffer {
  if (value === 0 || value === 30 || value === 45 || value === 60) return value;
  return 45;
}
