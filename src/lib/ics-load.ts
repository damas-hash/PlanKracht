import type { BusyInterval } from "@/lib/availability";
import { demoIcs } from "@/lib/demo-ics";
import { parseIcsBusyBlocks } from "@/lib/ics-parse";

const memory = new Map<string, { at: number; blocks: BusyInterval[] }>();
const MAX_ICS_CHARS = 2_000_000;
const TTL_MS = 5 * 60 * 1000;

export async function loadIcsBusy(
  url: string | null | undefined,
  rangeStart: Date,
  rangeEnd: Date,
): Promise<{ blocks: BusyInterval[]; error: boolean }> {
  if (!url?.trim()) return { blocks: [], error: false };
  const cacheKey = `${url}|${rangeStart.toISOString()}|${rangeEnd.toISOString()}`;
  const remembered = memory.get(cacheKey);
  if (remembered && Date.now() - remembered.at < TTL_MS) {
    return { blocks: remembered.blocks, error: false };
  }

  const text = await readIcs(url.trim());
  if (text == null) return { blocks: [], error: true };
  const blocks = parseIcsBusyBlocks(text, rangeStart, rangeEnd);
  memory.set(cacheKey, { at: Date.now(), blocks });
  return { blocks, error: false };
}

async function readIcs(url: string): Promise<string | null> {
  const demoKey = url.match(/\/api\/demo-ics\/([^/?#]+)/)?.[1];
  if (demoKey || url.startsWith("/api/demo-ics/")) {
    const key = decodeURIComponent(demoKey ?? url.split("/").pop() ?? "");
    return demoIcs(key);
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const response = await fetch(url, { signal: controller.signal, cache: "no-store" });
    clearTimeout(timer);
    if (!response.ok) return null;
    const text = await response.text();
    if (text.length > MAX_ICS_CHARS) return null;
    return text;
  } catch {
    return null;
  }
}
