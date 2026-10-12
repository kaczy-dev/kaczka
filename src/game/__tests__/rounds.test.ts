import { describe, it, expect } from "vitest";
import { clampRoundTarget, nextMobIndex, ROUND_TARGET_DEFAULT, migrateSave } from "../useGameState";
import { MOBS_PER_BOSS } from "../data";

describe("rundy", () => {
  it("domyślny próg to 1000 punktów", () => {
    expect(ROUND_TARGET_DEFAULT).toBe(1000);
  });
  it("boss pojawia się dopiero po osiągnięciu progu", () => {
    expect(nextMobIndex(3, 900, 1000)).not.toBe(MOBS_PER_BOSS - 1);
    expect(nextMobIndex(3, 1000, 1000)).toBe(MOBS_PER_BOSS - 1);
  });
  it("próg jest przycinany do 100–10000", () => {
    expect(clampRoundTarget(5)).toBe(100);
    expect(clampRoundTarget(99999)).toBe(10000);
  });
  it("stary zapis dostaje licznik wygranych i próg 1000", () => {
    const m = migrateSave({ version: 6, totals: {}, mobIndex: MOBS_PER_BOSS - 1 });
    expect(m.totals.roundsWon).toBe(0);
    expect(m.round.target).toBe(1000);
    expect(m.mobIndex).toBe(0);
  });
});
