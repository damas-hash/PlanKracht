import { describe, expect, it } from "vitest";
import { decideDatabase, NETLIFY_DEMO_DATABASE_URL, sqliteFilePath } from "@/lib/database-url";

describe("database op Netlify", () => {
  it("zet de demo op /tmp wanneer Netlify de site draait", () => {
    const decision = decideDatabase({
      netlify: true,
      databaseUrl: "file:./dev.db",
      sqliteWritable: true,
    });
    expect(decision).toEqual({
      url: NETLIFY_DEMO_DATABASE_URL,
      runtimeBootstrap: true,
    });
    expect(sqliteFilePath(decision.url)).toBe("/tmp/plankracht-demo.db");
  });

  it("wijkt uit naar /tmp als het standaardpad niet schrijfbaar is", () => {
    const decision = decideDatabase({
      netlify: false,
      databaseUrl: "file:./dev.db",
      sqliteWritable: false,
    });
    expect(decision.runtimeBootstrap).toBe(true);
    expect(decision.url).toBe(NETLIFY_DEMO_DATABASE_URL);
  });

  it("laat een schrijfbare lokale SQLite-file met rust", () => {
    expect(
      decideDatabase({
        netlify: false,
        databaseUrl: "file:./dev.db",
        sqliteWritable: true,
      }),
    ).toEqual({ url: "file:./dev.db", runtimeBootstrap: false });
  });

  it("houdt PostgreSQL zoals hij is", () => {
    const url = "postgresql://user:pass@host:5432/plankracht";
    expect(
      decideDatabase({ netlify: true, databaseUrl: url, sqliteWritable: false }),
    ).toEqual({ url, runtimeBootstrap: false });
  });
});
