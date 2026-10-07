import { describe, it, expect } from "vitest";
import { mergeProgress, emptyProgress } from "../cloudSync";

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
