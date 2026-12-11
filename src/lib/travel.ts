import { placeCacheKey, resolvePlace, haversineKm } from "@/lib/cities";
import { PARKING_MINUTES, type TravelMode } from "@/lib/constants";
import { dayTypeOf, isWeekdayRush, timeSlotOf } from "@/lib/time";

export const RUSH_MULTIPLIER = 1.35;

/** Off-peak minutes for common Dutch pairs. Direction does not matter. */
const PAIR_MINUTES: Record<string, number> = Object.fromEntries(
  (
    [
      ["amsterdam", "utrecht", 42],
      ["amsterdam", "rotterdam", 72],
      ["amsterdam", "den-haag", 55],
      ["amsterdam", "eindhoven", 88],
      ["amsterdam", "groningen", 140],
      ["amsterdam", "maastricht", 155],
      ["amsterdam", "arnhem", 75],
      ["amsterdam", "nijmegen", 85],
      ["amsterdam", "breda", 90],
      ["amsterdam", "tilburg", 85],
      ["amsterdam", "haarlem", 25],
      ["amsterdam", "amersfoort", 48],
      ["amsterdam", "zwolle", 90],
      ["amsterdam", "leiden", 40],
      ["amsterdam", "almere", 30],
      ["amsterdam", "apeldoorn", 85],
      ["amsterdam", "enschede", 125],
      ["amsterdam", "den-bosch", 78],
      ["amsterdam", "hilversum", 32],
      ["amsterdam", "dordrecht", 85],
      ["amsterdam", "leeuwarden", 135],
      ["utrecht", "rotterdam", 58],
      ["utrecht", "den-haag", 60],
      ["utrecht", "eindhoven", 70],
      ["utrecht", "arnhem", 55],
      ["utrecht", "amersfoort", 25],
      ["utrecht", "groningen", 130],
      ["utrecht", "maastricht", 145],
      ["utrecht", "nijmegen", 70],
      ["rotterdam", "den-haag", 28],
      ["rotterdam", "eindhoven", 85],
      ["rotterdam", "breda", 40],
      ["rotterdam", "groningen", 175],
      ["den-haag", "eindhoven", 100],
      ["eindhoven", "maastricht", 75],
      ["arnhem", "nijmegen", 25],
      ["groningen", "leeuwarden", 40],
      ["amersfoort", "groningen", 115],
    ] as Array<[string, string, number]>
  ).map(([from, to, minutes]) => [pairKey(from, to), minutes]),
);

const UNKNOWN_BASE_MINUTES = 75;

export type DriveSource = "google" | "estimate";

export type DriveResult = {
  minutes: number;
  source: DriveSource;
  estimated: boolean;
  recognized: boolean;
};

export type TrafficModel = "BEST_GUESS" | "PESSIMISTIC";

export type CacheKey = {
  origin: string;
  destination: string;
  dayType: string;
  timeSlot: string;
};

export type CacheHit = {
  minutes: number;
  source: DriveSource;
  recognized: boolean;
};

export type DriveDeps = {
  apiKey?: string;
  trafficModel?: TrafficModel;
  cacheGet: (key: CacheKey) => Promise<CacheHit | null>;
  cacheSet: (key: CacheKey, value: CacheHit) => Promise<void>;
  fetchImpl?: typeof fetch;
};

export function pairKey(a: string, b: string): string {
  return [a, b].sort().join("|");
}

export function baseDriveMinutes(origin: string, destination: string): {
  minutes: number;
  recognized: boolean;
} {
  const from = resolvePlace(origin);
  const to = resolvePlace(destination);
  if (!from || !to) return { minutes: UNKNOWN_BASE_MINUTES, recognized: false };
  if (from.key === to.key) return { minutes: 18, recognized: true };

  const known = PAIR_MINUTES[pairKey(from.key, to.key)];
  if (known) return { minutes: known, recognized: true };

  const roadKm = haversineKm(from, to) * 1.32;
  let speed = 88;
  if (roadKm < 12) speed = 32;
  else if (roadKm < 35) speed = 55;
  else if (roadKm < 90) speed = 78;
  const minutes = Math.max(15, Math.round((roadKm / speed) * 60));
  return { minutes, recognized: true };
}

export function estimateDriveMinutes(origin: string, destination: string, departure: Date): {
  minutes: number;
  recognized: boolean;
} {
  const base = baseDriveMinutes(origin, destination);
  if (!isWeekdayRush(departure)) return base;
  return { minutes: Math.round(base.minutes * RUSH_MULTIPLIER), recognized: base.recognized };
}

export function cacheKeyFor(origin: string, destination: string, departure: Date): CacheKey {
  return {
    origin: placeCacheKey(origin),
    destination: placeCacheKey(destination),
    dayType: dayTypeOf(departure),
    timeSlot: timeSlotOf(departure),
  };
}

export function travelBufferMinutes(
  mode: TravelMode,
  driveMinutes: number,
  fixedBufferMin: number,
): number {
  if (mode === "fixed") return fixedBufferMin;
  return driveMinutes + PARKING_MINUTES;
}

export function exceedsPreference(driveMinutes: number, maxTravelMinutes: number): boolean {
  return driveMinutes > maxTravelMinutes;
}

export function withCountry(place: string): string {
  const trimmed = place.trim();
  if (/nederland|netherlands/i.test(trimmed)) return trimmed;
  return `${trimmed}, Nederland`;
}

export function buildRoutesRequest(input: {
  origin: string;
  destination: string;
  departure: Date;
  trafficModel: TrafficModel;
}) {
  return {
    origin: { address: withCountry(input.origin) },
    destination: { address: withCountry(input.destination) },
    travelMode: "DRIVE" as const,
    routingPreference: "TRAFFIC_AWARE" as const,
    trafficModel: input.trafficModel,
    departureTime: input.departure.toISOString(),
    languageCode: "nl",
    regionCode: "NL",
    units: "METRIC" as const,
  };
}

export function parseGoogleDuration(duration: string): number {
  const match = /^(\d+(?:\.\d+)?)s$/.exec(duration.trim());
  if (!match) throw new Error("Onbekende duur van Google Routes");
  return Math.max(1, Math.round(Number(match[1]) / 60));
}

export async function resolveDriveMinutes(
  origin: string,
  destination: string,
  departure: Date,
  deps: DriveDeps,
): Promise<DriveResult> {
  const key = cacheKeyFor(origin, destination, departure);
  const cached = await deps.cacheGet(key);
  if (cached) {
    return {
      minutes: cached.minutes,
      source: cached.source,
      estimated: cached.source === "estimate",
      recognized: cached.recognized,
    };
  }

  const trafficModel = deps.trafficModel ?? "BEST_GUESS";
  if (deps.apiKey) {
    try {
      const minutes = await fetchGoogleMinutes(
        origin,
        destination,
        departure,
        deps.apiKey,
        trafficModel,
        deps.fetchImpl ?? fetch,
      );
      const hit: CacheHit = { minutes, source: "google", recognized: true };
      await deps.cacheSet(key, hit);
      return { minutes, source: "google", estimated: false, recognized: true };
    } catch {
      // De schatting vangt een missende route, een verlopen sleutel of een netwerkfout op.
    }
  }

  const estimate = estimateDriveMinutes(origin, destination, departure);
  const hit: CacheHit = {
    minutes: estimate.minutes,
    source: "estimate",
    recognized: estimate.recognized,
  };
  await deps.cacheSet(key, hit);
  return {
    minutes: estimate.minutes,
    source: "estimate",
    estimated: true,
    recognized: estimate.recognized,
  };
}

async function fetchGoogleMinutes(
  origin: string,
  destination: string,
  departure: Date,
  apiKey: string,
  trafficModel: TrafficModel,
  fetchImpl: typeof fetch,
): Promise<number> {
  const response = await fetchImpl("https://routes.googleapis.com/directions/v2:computeRoutes", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": "routes.duration,routes.staticDuration",
    },
    body: JSON.stringify(buildRoutesRequest({ origin, destination, departure, trafficModel })),
  });
  if (!response.ok) throw new Error(`Routes API ${response.status}`);
  const body = (await response.json()) as {
    routes?: Array<{ duration?: string }>;
  };
  const duration = body.routes?.[0]?.duration;
  if (!duration) throw new Error("Geen route");
  return parseGoogleDuration(duration);
}
