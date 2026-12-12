import { describe, expect, it } from "vitest";
import { overallStatus, rankTrainers } from "@/lib/ranking";

describe("volgorde van trainers", () => {
  it("zet vrij voor een uitroepteken en dat weer voor bezet", () => {
    expect(overallStatus(["available", "available"])).toBe("available");
    expect(overallStatus(["available", "short"])).toBe("short");
    expect(overallStatus(["short", "busy"])).toBe("busy");

    const ranked = rankTrainers([
      { id: "bezet", name: "Lisa", travelMinutes: 20, statuses: ["busy", "available"] },
      { id: "kort", name: "Sanne", travelMinutes: 70, statuses: ["available", "short"] },
      { id: "ver", name: "Noor", travelMinutes: 140, statuses: ["available", "available"] },
      { id: "dichtbij", name: "Fatima", travelMinutes: 40, statuses: ["available", "available"] },
    ]);
    expect(ranked.map((trainer) => trainer.id)).toEqual(["dichtbij", "ver", "kort", "bezet"]);
  });

  it("sorteert gelijke reistijd op naam", () => {
    const ranked = rankTrainers([
      { id: "b", name: "Thomas", travelMinutes: 50, statuses: ["available"] },
      { id: "a", name: "Eva", travelMinutes: 50, statuses: ["available"] },
    ]);
    expect(ranked.map((trainer) => trainer.name)).toEqual(["Eva", "Thomas"]);
  });
});
