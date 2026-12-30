import { describe, expect, it } from "vitest";
import { PASSPORT_ZONES } from "../cityPassport";
import { roundPhase, roundVictoryLine } from "../roundPresentation";

describe("komunikaty rundy", () => {
  it("zmienia etap na progach 25%, 50% i 75%", () => {
    expect(roundPhase(24.99, false)).toBe("Rozgrzewka");
    expect(roundPhase(25, false)).toBe("Kaczy patrol");
    expect(roundPhase(49.99, false)).toBe("Kaczy patrol");
    expect(roundPhase(50, false)).toBe("Półmetek");
    expect(roundPhase(74.99, false)).toBe("Półmetek");
    expect(roundPhase(75, false, "lucznicza")).toBe("Poruszenie pod 43");
    expect(roundPhase(75, false)).toBe("Boss jest blisko");
  });

  it("pokazuje pojedynek, gdy boss jest już na planszy, i dopasowuje żart do strefy", () => {
    expect(roundPhase(0, true, "lucznicza")).toBe("Czas na pojedynek");
    const lines = PASSPORT_ZONES.map(zone => roundVictoryLine(zone.landmark));
    expect(new Set(lines).size).toBe(PASSPORT_ZONES.length);
    expect(lines).not.toContain(roundVictoryLine());
  });
});
