export type ResolvedPlace = {
  key: string;
  name: string;
  lat: number;
  lon: number;
};

type City = ResolvedPlace & { aliases: string[] };

const CITIES: City[] = [
  { key: "amsterdam", name: "Amsterdam", lat: 52.3676, lon: 4.9041, aliases: ["amsterdam"] },
  { key: "amstelveen", name: "Amstelveen", lat: 52.3089, lon: 4.8606, aliases: ["amstelveen"] },
  { key: "zaandam", name: "Zaandam", lat: 52.442, lon: 4.8292, aliases: ["zaandam", "zaanstad"] },
  { key: "haarlem", name: "Haarlem", lat: 52.3874, lon: 4.6462, aliases: ["haarlem"] },
  { key: "alkmaar", name: "Alkmaar", lat: 52.6324, lon: 4.7534, aliases: ["alkmaar"] },
  { key: "hoorn", name: "Hoorn", lat: 52.6425, lon: 5.0597, aliases: ["hoorn"] },
  { key: "heerhugowaard", name: "Heerhugowaard", lat: 52.6686, lon: 4.836, aliases: ["heerhugowaard"] },
  { key: "castricum", name: "Castricum", lat: 52.5483, lon: 4.668, aliases: ["castricum"] },
  { key: "noordwijk", name: "Noordwijk", lat: 52.237, lon: 4.446, aliases: ["noordwijk"] },
  { key: "leiden", name: "Leiden", lat: 52.1601, lon: 4.497, aliases: ["leiden"] },
  { key: "alphen", name: "Alphen aan den Rijn", lat: 52.128, lon: 4.665, aliases: ["alphen", "alphen aan den rijn"] },
  { key: "den-haag", name: "Den Haag", lat: 52.0705, lon: 4.3007, aliases: ["den haag", "s gravenhage", "the hague"] },
  { key: "delft", name: "Delft", lat: 52.0116, lon: 4.3571, aliases: ["delft"] },
  { key: "zoetermeer", name: "Zoetermeer", lat: 52.057, lon: 4.493, aliases: ["zoetermeer"] },
  { key: "gouda", name: "Gouda", lat: 52.0115, lon: 4.7105, aliases: ["gouda"] },
  { key: "rotterdam", name: "Rotterdam", lat: 51.9225, lon: 4.4792, aliases: ["rotterdam"] },
  { key: "capelle", name: "Capelle aan den IJssel", lat: 51.929, lon: 4.577, aliases: ["capelle", "capelle aan den ijssel"] },
  { key: "spijkenisse", name: "Spijkenisse", lat: 51.845, lon: 4.329, aliases: ["spijkenisse"] },
  { key: "dordrecht", name: "Dordrecht", lat: 51.8133, lon: 4.6901, aliases: ["dordrecht"] },
  { key: "gorinchem", name: "Gorinchem", lat: 51.83, lon: 4.975, aliases: ["gorinchem", "gorkum"] },
  { key: "breda", name: "Breda", lat: 51.5719, lon: 4.7683, aliases: ["breda"] },
  { key: "oosterhout", name: "Oosterhout", lat: 51.645, lon: 4.859, aliases: ["oosterhout"] },
  { key: "roosendaal", name: "Roosendaal", lat: 51.5306, lon: 4.4653, aliases: ["roosendaal"] },
  { key: "bergen-op-zoom", name: "Bergen op Zoom", lat: 51.495, lon: 4.291, aliases: ["bergen op zoom"] },
  { key: "middelburg", name: "Middelburg", lat: 51.4988, lon: 3.6109, aliases: ["middelburg"] },
  { key: "goes", name: "Goes", lat: 51.504, lon: 3.888, aliases: ["goes"] },
  { key: "tilburg", name: "Tilburg", lat: 51.5555, lon: 5.0913, aliases: ["tilburg"] },
  { key: "den-bosch", name: "Den Bosch", lat: 51.6978, lon: 5.3037, aliases: ["den bosch", "s hertogenbosch", "hertogenbosch"] },
  { key: "eindhoven", name: "Eindhoven", lat: 51.4416, lon: 5.4697, aliases: ["eindhoven"] },
  { key: "helmond", name: "Helmond", lat: 51.479, lon: 5.657, aliases: ["helmond"] },
  { key: "veldhoven", name: "Veldhoven", lat: 51.418, lon: 5.402, aliases: ["veldhoven"] },
  { key: "uden", name: "Uden", lat: 51.661, lon: 5.619, aliases: ["uden"] },
  { key: "venray", name: "Venray", lat: 51.525, lon: 5.975, aliases: ["venray"] },
  { key: "venlo", name: "Venlo", lat: 51.3704, lon: 6.1724, aliases: ["venlo"] },
  { key: "weert", name: "Weert", lat: 51.251, lon: 5.706, aliases: ["weert"] },
  { key: "sittard", name: "Sittard", lat: 51.0, lon: 5.869, aliases: ["sittard", "sittard geleen"] },
  { key: "maastricht", name: "Maastricht", lat: 50.8514, lon: 5.691, aliases: ["maastricht"] },
  { key: "heerlen", name: "Heerlen", lat: 50.8882, lon: 5.9795, aliases: ["heerlen"] },
  { key: "valkenburg", name: "Valkenburg", lat: 50.865, lon: 5.83, aliases: ["valkenburg"] },
  { key: "nijmegen", name: "Nijmegen", lat: 51.8126, lon: 5.8372, aliases: ["nijmegen"] },
  { key: "arnhem", name: "Arnhem", lat: 51.9851, lon: 5.8987, aliases: ["arnhem"] },
  { key: "ede", name: "Ede", lat: 52.046, lon: 5.666, aliases: ["ede"] },
  { key: "wageningen", name: "Wageningen", lat: 51.97, lon: 5.665, aliases: ["wageningen"] },
  { key: "apeldoorn", name: "Apeldoorn", lat: 52.2112, lon: 5.9699, aliases: ["apeldoorn"] },
  { key: "deventer", name: "Deventer", lat: 52.255, lon: 6.1639, aliases: ["deventer"] },
  { key: "zutphen", name: "Zutphen", lat: 52.14, lon: 6.195, aliases: ["zutphen"] },
  { key: "doetinchem", name: "Doetinchem", lat: 51.965, lon: 6.288, aliases: ["doetinchem"] },
  { key: "zevenaar", name: "Zevenaar", lat: 51.93, lon: 6.07, aliases: ["zevenaar"] },
  { key: "enschede", name: "Enschede", lat: 52.2215, lon: 6.8937, aliases: ["enschede"] },
  { key: "almelo", name: "Almelo", lat: 52.357, lon: 6.662, aliases: ["almelo"] },
  { key: "winterswijk", name: "Winterswijk", lat: 51.972, lon: 6.72, aliases: ["winterswijk"] },
  { key: "utrecht", name: "Utrecht", lat: 52.0907, lon: 5.1214, aliases: ["utrecht"] },
  { key: "zeist", name: "Zeist", lat: 52.09, lon: 5.233, aliases: ["zeist"] },
  { key: "amersfoort", name: "Amersfoort", lat: 52.1561, lon: 5.3878, aliases: ["amersfoort"] },
  { key: "hilversum", name: "Hilversum", lat: 52.2292, lon: 5.1669, aliases: ["hilversum", "bussum"] },
  { key: "almere", name: "Almere", lat: 52.3508, lon: 5.2647, aliases: ["almere"] },
  { key: "lelystad", name: "Lelystad", lat: 52.5185, lon: 5.4714, aliases: ["lelystad"] },
  { key: "veenendaal", name: "Veenendaal", lat: 52.026, lon: 5.558, aliases: ["veenendaal"] },
  { key: "tiel", name: "Tiel", lat: 51.886, lon: 5.429, aliases: ["tiel"] },
  { key: "culemborg", name: "Culemborg", lat: 51.956, lon: 5.227, aliases: ["culemborg"] },
  { key: "woerden", name: "Woerden", lat: 52.085, lon: 4.883, aliases: ["woerden", "ijsselstein"] },
  { key: "zwolle", name: "Zwolle", lat: 52.5168, lon: 6.083, aliases: ["zwolle"] },
  { key: "emmeloord", name: "Emmeloord", lat: 52.71, lon: 5.748, aliases: ["emmeloord"] },
  { key: "emmen", name: "Emmen", lat: 52.779, lon: 6.906, aliases: ["emmen"] },
  { key: "hoogeveen", name: "Hoogeveen", lat: 52.722, lon: 6.476, aliases: ["hoogeveen"] },
  { key: "assen", name: "Assen", lat: 52.992, lon: 6.564, aliases: ["assen"] },
  { key: "groningen", name: "Groningen", lat: 53.2194, lon: 6.5665, aliases: ["groningen"] },
  { key: "leeuwarden", name: "Leeuwarden", lat: 53.2012, lon: 5.7999, aliases: ["leeuwarden"] },
  { key: "drachten", name: "Drachten", lat: 53.112, lon: 6.098, aliases: ["drachten"] },
  { key: "heerenveen", name: "Heerenveen", lat: 52.96, lon: 5.926, aliases: ["heerenveen"] },
  { key: "sneek", name: "Sneek", lat: 53.032, lon: 5.658, aliases: ["sneek"] },
  { key: "stadskanaal", name: "Stadskanaal", lat: 52.99, lon: 6.95, aliases: ["stadskanaal"] },
  { key: "hoogezand", name: "Hoogezand", lat: 53.16, lon: 6.76, aliases: ["hoogezand"] },
  { key: "appingedam", name: "Appingedam", lat: 53.321, lon: 6.858, aliases: ["appingedam"] },
];

const BY_ALIAS = new Map<string, City>();
for (const city of CITIES) {
  for (const alias of city.aliases) BY_ALIAS.set(alias, city);
}

/** First two digits of a Dutch postcode, mapped to a nearby city for estimates. */
const POSTCODE_PREFIX: Record<string, string> = {
  "10": "amsterdam",
  "11": "amsterdam",
  "12": "hilversum",
  "13": "almere",
  "14": "hilversum",
  "15": "zaandam",
  "16": "hoorn",
  "17": "heerhugowaard",
  "18": "alkmaar",
  "19": "castricum",
  "20": "haarlem",
  "21": "haarlem",
  "22": "noordwijk",
  "23": "leiden",
  "24": "alphen",
  "25": "den-haag",
  "26": "delft",
  "27": "zoetermeer",
  "28": "gouda",
  "29": "capelle",
  "30": "rotterdam",
  "31": "rotterdam",
  "32": "spijkenisse",
  "33": "dordrecht",
  "34": "woerden",
  "35": "utrecht",
  "36": "utrecht",
  "37": "zeist",
  "38": "amersfoort",
  "39": "veenendaal",
  "40": "tiel",
  "41": "culemborg",
  "42": "gorinchem",
  "43": "middelburg",
  "44": "goes",
  "45": "middelburg",
  "46": "bergen-op-zoom",
  "47": "roosendaal",
  "48": "breda",
  "49": "oosterhout",
  "50": "tilburg",
  "51": "tilburg",
  "52": "den-bosch",
  "53": "den-bosch",
  "54": "uden",
  "55": "veldhoven",
  "56": "eindhoven",
  "57": "helmond",
  "58": "venray",
  "59": "venlo",
  "60": "weert",
  "61": "sittard",
  "62": "maastricht",
  "63": "valkenburg",
  "64": "heerlen",
  "65": "nijmegen",
  "66": "nijmegen",
  "67": "ede",
  "68": "arnhem",
  "69": "zevenaar",
  "70": "doetinchem",
  "71": "winterswijk",
  "72": "zutphen",
  "73": "apeldoorn",
  "74": "deventer",
  "75": "enschede",
  "76": "almelo",
  "77": "hoogeveen",
  "78": "emmen",
  "79": "hoogeveen",
  "80": "zwolle",
  "81": "zwolle",
  "82": "lelystad",
  "83": "emmeloord",
  "84": "heerenveen",
  "85": "heerenveen",
  "86": "sneek",
  "87": "sneek",
  "88": "leeuwarden",
  "89": "leeuwarden",
  "90": "appingedam",
  "91": "leeuwarden",
  "92": "drachten",
  "93": "assen",
  "94": "assen",
  "95": "stadskanaal",
  "96": "hoogezand",
  "97": "groningen",
  "98": "groningen",
  "99": "appingedam",
};

export function normalizePlace(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function resolvePlace(input: string): ResolvedPlace | null {
  const normalized = normalizePlace(input);
  if (!normalized) return null;

  const postcode = normalized.match(/^(\d{4})\b/);
  if (postcode) {
    const city = cityByKey(POSTCODE_PREFIX[postcode[1].slice(0, 2)]);
    if (city) return city;
  }

  const direct = BY_ALIAS.get(normalized);
  if (direct) return direct;

  // "Utrecht centrum" or "gemeente Leiden" still resolves when the city name is present.
  for (const city of CITIES) {
    if (city.aliases.some((alias) => normalized.includes(alias))) return city;
  }
  return null;
}

function cityByKey(key: string | undefined): ResolvedPlace | null {
  if (!key) return null;
  const city = CITIES.find((item) => item.key === key);
  if (!city) return null;
  return { key: city.key, name: city.name, lat: city.lat, lon: city.lon };
}

export function placeCacheKey(input: string): string {
  return resolvePlace(input)?.key ?? normalizePlace(input);
}

export function haversineKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
