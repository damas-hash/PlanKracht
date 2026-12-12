import fs from "fs";
import path from "path";

/** Writable path for the Netlify demo. The function bundle itself is read-only. */
export const NETLIFY_DEMO_DATABASE_URL = "file:/tmp/plankracht-demo.db";

export type DatabaseDecision = {
  url: string;
  runtimeBootstrap: boolean;
};

export function decideDatabase(input: {
  netlify: boolean;
  databaseUrl?: string;
  sqliteWritable: boolean;
}): DatabaseDecision {
  const configured = input.databaseUrl?.trim();
  if (configured && !configured.startsWith("file:")) {
    return { url: configured, runtimeBootstrap: false };
  }
  if (input.netlify || !input.sqliteWritable) {
    return { url: NETLIFY_DEMO_DATABASE_URL, runtimeBootstrap: true };
  }
  return { url: configured || "file:./dev.db", runtimeBootstrap: false };
}

/** Prisma resolves a relative SQLite file against the `prisma` folder. */
export function sqliteFilePath(url: string): string {
  const raw = decodeURIComponent(url.slice("file:".length)).replace(/^\/\//, "");
  if (path.isAbsolute(raw)) return raw;
  return path.resolve(process.cwd(), "prisma", raw);
}

export function isSqlitePathWritable(filePath: string): boolean {
  try {
    const directory = path.dirname(filePath);
    fs.mkdirSync(directory, { recursive: true });
    fs.accessSync(directory, fs.constants.W_OK);
    if (fs.existsSync(filePath)) fs.accessSync(filePath, fs.constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

let cached: DatabaseDecision | null = null;

export function databaseDecision(): DatabaseDecision {
  if (cached) return cached;
  const configured = process.env.DATABASE_URL;
  const sqliteUrl = configured?.trim().startsWith("file:") ? configured.trim() : "file:./dev.db";
  cached = decideDatabase({
    netlify: process.env.NETLIFY === "true",
    databaseUrl: configured,
    sqliteWritable: !configured || configured.trim().startsWith("file:") ? isSqlitePathWritable(sqliteFilePath(sqliteUrl)) : true,
  });
  return cached;
}
