import { describe, expect, it } from "vitest";
import { zonedLocalToUtc } from "@/lib/time";
import {
  baseDriveMinutes,
  buildRoutesRequest,
  cacheKeyFor,
  estimateDriveMinutes,
  exceedsPreference,
  parseGoogleDuration,
  resolveDriveMinutes,
  travelBufferMinutes,
  type CacheHit,
  type CacheKey,
} from "@/lib/travel";

function at(date: string, time: string): Date {
  return zonedLocalToUtc(date, time);
}

describe("reistijd schatting", () => {
  it("kent een realistische basistijd voor Amsterdam naar Utrecht", () => {
    const base = baseDriveMinutes("Amsterdam", "Utrecht");
    expect(base.recognized).toBe(true);
    expect(base.minutes).toBeGreaterThanOrEqual(35);
    expect(base.minutes).toBeLessThanOrEqual(55);
  });

  it("gebruikt dezelfde basistijd in beide richtingen", () => {
    expect(baseDriveMinutes("Utrecht", "Rotterdam").minutes).toBe(58);
    expect(baseDriveMinutes("Rotterdam", "Utrecht").minutes).toBe(58);
    expect(baseDriveMinutes("Den Haag", "Rotterdam").minutes).toBe(28);
  });

  it("rekent een postcode naar dezelfde stad als de plaatsnaam", () => {
    expect(baseDriveMinutes("3511", "1012").minutes).toBe(baseDriveMinutes("Utrecht", "Amsterdam").minutes);
  });

  it("houdt dezelfde plaats kort", () => {
    const local = baseDriveMinutes("Rotterdam", "rotterdam");
    expect(local.recognized).toBe(true);
    expect(local.minutes).toBeGreaterThanOrEqual(12);
    expect(local.minutes).toBeLessThanOrEqual(30);
  });

  it("verhoogt de rijtijd in de spits op een werkdag", () => {
    const calm = estimateDriveMinutes("Amsterdam", "Rotterdam", at("2027-01-19", "11:00"));
    const rush = estimateDriveMinutes("Amsterdam", "Rotterdam", at("2027-01-19", "08:15"));
    expect(rush.minutes).toBeGreaterThan(calm.minutes);
    expect(rush.minutes).toBe(Math.round(calm.minutes * 1.35));
  });

  it("past de spits niet toe in het weekend of buiten de vensters", () => {
    const base = baseDriveMinutes("Utrecht", "Eindhoven").minutes;
    expect(estimateDriveMinutes("Utrecht", "Eindhoven", at("2027-01-23", "08:00")).minutes).toBe(base);
    expect(estimateDriveMinutes("Utrecht", "Eindhoven", at("2027-01-19", "07:29")).minutes).toBe(base);
    expect(estimateDriveMinutes("Utrecht", "Eindhoven", at("2027-01-19", "09:30")).minutes).toBe(base);
    expect(estimateDriveMinutes("Utrecht", "Eindhoven", at("2027-01-19", "16:00")).minutes).toBeGreaterThan(base);
    expect(estimateDriveMinutes("Utrecht", "Eindhoven", at("2027-01-19", "18:30")).minutes).toBe(base);
  });

  it("geeft een herkenbare schatting als de plaats onbekend is", () => {
    const result = estimateDriveMinutes("Atlantis", "Utrecht", at("2027-01-19", "11:00"));
    expect(result.recognized).toBe(false);
    expect(result.minutes).toBeGreaterThan(0);
  });

  it("cached op herkomst, bestemming, dagsoort en tijdvak", () => {
    const morning = cacheKeyFor("Den Haag", "3511 AB", at("2027-01-19", "09:10"));
    const evening = cacheKeyFor("den haag", "Utrecht", at("2027-01-19", "17:40"));
    expect(morning.origin).toBe("den-haag");
    expect(morning.destination).toBe("utrecht");
    expect(morning.dayType).toBe("weekday");
    expect(morning.timeSlot).toBe("09:00");
    expect(evening.timeSlot).toBe("17:30");
    expect(cacheKeyFor("Utrecht", "Groningen", at("2027-01-23", "10:00")).dayType).toBe("saturday");
  });
});

describe("buffer en voorkeur", () => {
  it("telt bij automatisch 15 minuten parkeren en inloop op", () => {
    expect(travelBufferMinutes("automatic", 48, 60)).toBe(63);
  });

  it("gebruikt bij een vaste buffer alleen die buffer", () => {
    expect(travelBufferMinutes("fixed", 48, 30)).toBe(30);
    expect(travelBufferMinutes("fixed", 48, 0)).toBe(0);
  });

  it("waarschuwt zacht als de rit langer is dan de voorkeur", () => {
    expect(exceedsPreference(61, 60)).toBe(true);
    expect(exceedsPreference(60, 60)).toBe(false);
  });
});

describe("Google Routes", () => {
  it("vraagt TRAFFIC_AWARE met een verkeersmodel en het trainingstijdstip", () => {
    const departure = at("2027-01-21", "13:00");
    const body = buildRoutesRequest({
      origin: "Utrecht",
      destination: "Rotterdam",
      departure,
      trafficModel: "PESSIMISTIC",
    });
    expect(body.routingPreference).toBe("TRAFFIC_AWARE");
    expect(body.trafficModel).toBe("PESSIMISTIC");
    expect(body.travelMode).toBe("DRIVE");
    expect(body.departureTime).toBe(departure.toISOString());
    expect(body.origin.address).toContain("Utrecht");
    expect(body.destination.address).toContain("Nederland");
  });

  it("leest de duur in seconden om naar minuten", () => {
    expect(parseGoogleDuration("2400s")).toBe(40);
    expect(parseGoogleDuration("1845s")).toBe(31);
  });

  it("valt terug op de schatting als er geen sleutel is, en bewaart de cache", async () => {
    const store = new Map<string, CacheHit>();
    const keyOf = (key: CacheKey) => `${key.origin}|${key.destination}|${key.dayType}|${key.timeSlot}`;
    const departure = at("2027-01-19", "11:00");
    const first = await resolveDriveMinutes("Amsterdam", "Utrecht", departure, {
      cacheGet: async (key) => store.get(keyOf(key)) ?? null,
      cacheSet: async (key, value) => {
        store.set(keyOf(key), value);
      },
    });
    expect(first.source).toBe("estimate");
    expect(first.estimated).toBe(true);
    expect(store.size).toBe(1);

    let called = false;
    const second = await resolveDriveMinutes("Amsterdam", "Utrecht", departure, {
      apiKey: "test-sleutel",
      cacheGet: async (key) => store.get(keyOf(key)) ?? null,
      cacheSet: async () => {
        throw new Error("cache hoeft niet opnieuw");
      },
      fetchImpl: async () => {
        called = true;
        throw new Error("geen netwerk");
      },
    });
    expect(called).toBe(false);
    expect(second.minutes).toBe(first.minutes);
    expect(second.source).toBe("estimate");
  });

  it("gebruikt Google als de route terugkomt", async () => {
    const seen: unknown[] = [];
    const result = await resolveDriveMinutes("Leiden", "Delft", at("2027-02-03", "09:00"), {
      apiKey: "test-sleutel",
      trafficModel: "BEST_GUESS",
      cacheGet: async () => null,
      cacheSet: async () => undefined,
      fetchImpl: async (_url, init) => {
        seen.push(JSON.parse(String(init?.body)));
        return new Response(JSON.stringify({ routes: [{ duration: "1500s" }] }), { status: 200 });
      },
    });
    expect(result).toMatchObject({ minutes: 25, source: "google", estimated: false });
    expect(seen[0]).toMatchObject({
      routingPreference: "TRAFFIC_AWARE",
      trafficModel: "BEST_GUESS",
    });
  });

  it("valt terug als Google een fout geeft", async () => {
    const result = await resolveDriveMinutes("Haarlem", "Alkmaar", at("2027-02-03", "11:00"), {
      apiKey: "test-sleutel",
      cacheGet: async () => null,
      cacheSet: async () => undefined,
      fetchImpl: async () => new Response("nee", { status: 403 }),
    });
    expect(result.source).toBe("estimate");
    expect(result.minutes).toBeGreaterThan(0);
  });
});
