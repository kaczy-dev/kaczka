import { describe, it, expect } from "vitest";
import { mergeProgress, emptyProgress, normalizeProgress } from "../cloudSync";
import { createInitialState } from "../useGameState";

describe("walidacja zapisu z chmury", () => {
  it("zachowuje obecny zapis gry w całości", () => {
    const saved = JSON.parse(JSON.stringify(createInitialState()));
    expect(normalizeProgress({ save: saved }).save).toEqual(saved);
  });

  it("odrzuca uszkodzony zapis przed porównaniem postępu", () => {
    const local = normalizeProgress({ save: { level: 4, gold: 70, totals: { kills: 12 } } });
    const cloud = normalizeProgress({
      save: { level: 90, inventory: {}, totals: { kills: 9999 } },
      statsAch: ["a"],
    });

    expect(mergeProgress(local, cloud)).toMatchObject({
      save: local.save,
      statsAch: ["a"],
    });
  });

  it("akceptuje starszy zapis z brakującymi polami", () => {
    const oldSave = { version: 1, level: 3, gold: 25 };
    expect(normalizeProgress({ save: oldSave }).save).toEqual(oldSave);
  });

  it("zachowuje poprawne statystyki i ignoruje wpisy o błędnym typie", () => {
    const progress = normalizeProgress({
      statsAchPeak: { dps: 10, level: "12" },
      challengeRerolls: { daily: "2026-12-07", weekly: false },
    });
    expect(progress.statsAchPeak).toEqual({ dps: 10 });
    expect(progress.challengeRerolls).toEqual({ daily: "2026-12-07" });
  });
});

describe("scalanie postępu z chmurą", () => {
  it("nie gubi odebranych osiągnięć ani wyzwań z żadnego urządzenia", () => {
    const m = mergeProgress(
      { ...emptyProgress(), statsAch: ["a"], challenges: ["w1"] },
      { ...emptyProgress(), statsAch: ["b"], challenges: ["w1", "s1"] },
    );
    expect(m.statsAch.sort()).toEqual(["a", "b"]);
    expect(m.challenges.sort()).toEqual(["s1", "w1"]);
  });
  it("szczytowe statystyki biorą wyższą wartość", () => {
    const m = mergeProgress(
      { ...emptyProgress(), statsAchPeak: { dps: 50 } },
      { ...emptyProgress(), statsAchPeak: { dps: 120, level: 9 } },
    );
    expect(m.statsAchPeak).toEqual({ dps: 120, level: 9 });
  });
  it("zdarzenia z obu stron łączą się bez duplikatów", () => {
    const e = { ts: 1, type: "prestige" as const, value: 30 };
    const m = mergeProgress(
      { ...emptyProgress(), events: [e, { ts: 2, type: "drop_legendary", value: 5 }] },
      { ...emptyProgress(), events: [e] },
    );
    expect(m.events).toHaveLength(2);
  });
});
