import { prisma } from "@/lib/db";
import {
  cacheKeyFor,
  resolveDriveMinutes,
  type CacheHit,
  type CacheKey,
  type DriveResult,
  type TrafficModel,
} from "@/lib/travel";

const memory = new Map<string, { hit: CacheHit; at: number }>();
const inflight = new Map<string, Promise<DriveResult>>();

function cacheId(key: CacheKey): string {
  return `${key.origin}|${key.destination}|${key.dayType}|${key.timeSlot}`;
}

function isFresh(source: string, at: number): boolean {
  const age = Date.now() - at;
  const hasKey = Boolean(process.env.GOOGLE_MAPS_API_KEY);
  if (source === "google") return age < 7 * 24 * 60 * 60 * 1000;
  if (hasKey) return age < 60 * 60 * 1000;
  return age < 30 * 24 * 60 * 60 * 1000;
}

async function readCache(key: CacheKey): Promise<CacheHit | null> {
  const remembered = memory.get(cacheId(key));
  if (remembered && isFresh(remembered.hit.source, remembered.at)) return remembered.hit;

  const row = await prisma.travelCache.findUnique({
    where: {
      origin_destination_dayType_timeSlot: {
        origin: key.origin,
        destination: key.destination,
        dayType: key.dayType,
        timeSlot: key.timeSlot,
      },
    },
  });
  if (!row || !isFresh(row.source, row.updatedAt.getTime())) return null;
  const hit: CacheHit = {
    minutes: row.minutes,
    source: row.source === "google" ? "google" : "estimate",
    recognized: row.recognized,
  };
  memory.set(cacheId(key), { hit, at: row.updatedAt.getTime() });
  return hit;
}

async function writeCache(key: CacheKey, hit: CacheHit): Promise<void> {
  memory.set(cacheId(key), { hit, at: Date.now() });
  try {
    await prisma.travelCache.upsert({
      where: {
        origin_destination_dayType_timeSlot: {
          origin: key.origin,
          destination: key.destination,
          dayType: key.dayType,
          timeSlot: key.timeSlot,
        },
      },
      create: {
        origin: key.origin,
        destination: key.destination,
        dayType: key.dayType,
        timeSlot: key.timeSlot,
        minutes: hit.minutes,
        source: hit.source,
        recognized: hit.recognized,
      },
      update: {
        minutes: hit.minutes,
        source: hit.source,
        recognized: hit.recognized,
      },
    });
  } catch (error) {
    console.error("Reistijd-cache niet opgeslagen", error);
  }
}

function trafficModel(): TrafficModel {
  return process.env.GOOGLE_MAPS_TRAFFIC_MODEL === "PESSIMISTIC" ? "PESSIMISTIC" : "BEST_GUESS";
}

export async function getDriveMinutes(origin: string, destination: string, departure: Date): Promise<DriveResult> {
  const mapKey = cacheId(cacheKeyFor(origin, destination, departure));
  const pending = inflight.get(mapKey);
  if (pending) return pending;

  const promise = resolveDriveMinutes(origin, destination, departure, {
    apiKey: process.env.GOOGLE_MAPS_API_KEY || undefined,
    trafficModel: trafficModel(),
    cacheGet: readCache,
    cacheSet: writeCache,
  }).finally(() => {
    inflight.delete(mapKey);
  });
  inflight.set(mapKey, promise);
  return promise;
}
