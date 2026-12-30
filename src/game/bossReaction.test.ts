import { campaignDodgeTarget, gradeDodge, counterMultiplier, masteryMoves, resolveDodge } from "./bossReaction";
import { describe, expect, it } from "vitest";
import { bossReaction, crossedBossMove, crossedReactionThreshold } from "./bossReaction";
import { MOBS_PER_BOSS } from "./data";
import { createInitialState, rollAttack } from "./useGameState";

describe("boss reactions", () => {
  it("only starts for supported bosses and on a live downward threshold crossing", () => {
    const boss = MOBS_PER_BOSS - 1;
    expect(bossReaction(6, boss)?.threshold).toBe(0.7);
    expect(bossReaction(5, boss)?.threshold).toBe(0.5);
    expect(bossReaction(1, boss)).toMatchObject({ threshold: 0.6, kind: "ripple" });
    expect(crossedReactionThreshold(0.61, 0.6, 0.6)).toBe(true);
    expect(bossReaction(6, boss - 1)).toBeUndefined();
    expect(bossReaction(0, boss)).toMatchObject({ threshold: 0.8, kind: "lantern" });
    expect(bossReaction(2, boss)).toMatchObject({ threshold: 0.55, kind: "arrow" });
    expect(bossReaction(3, boss)).toMatchObject({ threshold: 0.7, kind: "emerald" });
    expect(bossReaction(4, boss)).toMatchObject({ threshold: 0.45, kind: "steam" });
    expect(bossReaction(7, boss)).toMatchObject({ threshold: 0.75, kind: "clock" });
    expect(bossReaction(8, boss)).toMatchObject({ threshold: 0.58, kind: "crate" });
    expect(bossReaction(9, boss)).toMatchObject({ threshold: 0.72, kind: "foam" });
    expect(crossedReactionThreshold(0.701, 0.7, 0.7)).toBe(true);
    expect(crossedReactionThreshold(0.7, 0.68, 0.7)).toBe(false);
    expect(crossedReactionThreshold(0.8, 0, 0.7)).toBe(false);
  });

  it("applies the counter after normal damage calculation", () => {
    const state = {
      ...createInitialState(),
      zoneId: 6,
      mobIndex: MOBS_PER_BOSS - 1,
      mobHp: 500,
      mobMaxHp: 1000,
    };
    const normal = rollAttack(state, 1, 0, 0.99);
    const counter = rollAttack(state, 1, 0, 0.99, true);
    expect(rollAttack(state, 1, 0, .99, "perfect").dmg).toBe(Math.round(normal.dmg * 1.6));
    expect(counter).toEqual({ dmg: Math.round(normal.dmg * 1.35), crit: normal.crit });
  });

  it.each([[2, .25], [5, .325], [6, .35], [7, .4]])("uses only the first crossing per hit in zone %i", (zoneId, secondThreshold) => {
    const config = bossReaction(zoneId, MOBS_PER_BOSS - 1)!;
    expect(config.second?.threshold).toBe(secondThreshold);
    expect(crossedBossMove(config, 1, secondThreshold - .01)).toBe(config);
    expect(crossedBossMove(config, config.threshold, secondThreshold)).toBe(config.second);
    expect(crossedBossMove(config, secondThreshold, secondThreshold - .01)).toBeUndefined();
    expect(crossedBossMove(config, 1, 0)).toBeUndefined();
  });
});

it("grades the last 200 ms and rejects expired dodges", () => {
  expect([901, 900, 201, 200, 1, 0, -1].map(ms => counterMultiplier(gradeDodge(ms))))
    .toEqual([1, 1.35, 1.35, 1.6, 1.6, 1, 1]);
});

it("keeps the hook directions tied to the HP thresholds even when several moves queue", () => {
  const hook = bossReaction(6, MOBS_PER_BOSS - 1)!;
  expect(masteryMoves(hook).map(move => campaignDodgeTarget(hook, move))).toEqual(["left", "right", "left"]);
});

it("preserves perfect timing for taps and wrong directions, without granting their bonus", () => {
  for (const input of ["tap", "right", "left"] as const) {
    expect(resolveDodge(200, "left", input)).toMatchObject({
      grade: "perfect", direction: input, directionBonus: input === "left",
    });
    expect(resolveDodge(200, undefined, input).directionBonus).toBe(false);
    expect(resolveDodge(0, "left", input).directionBonus).toBe(false);
  }
});

it.each([
  [201, false, 1.35], [201, true, 1.45],
  [200, false, 1.6], [200, true, 1.7],
  [0, true, 1],
] as const)("grades %i ms remaining with direction bonus %s as ×%f", (remaining, bonus, expected) => {
  const state = {
    ...createInitialState(), zoneId: 6, mobIndex: MOBS_PER_BOSS - 1, mobHp: 500, mobMaxHp: 1000,
  };
  const grade = gradeDodge(remaining);
  expect(counterMultiplier(grade, bonus)).toBe(expected);
  const normal = rollAttack(state, 1, 0, .99);
  expect(rollAttack(state, 1, 0, .99, grade, bonus).dmg).toBe(Math.round(normal.dmg * expected));
  expect(rollAttack(state, 1, 0, .99)).toEqual(normal);
  expect(counterMultiplier("exposed", bonus)).toBe(1.25);
});

it("gives every boss three descending reaction thresholds for mastery", () => {
  for (let zone = 0; zone < 10; zone++) {
    const config = bossReaction(zone, MOBS_PER_BOSS - 1)!;
    const [first, second, third] = masteryMoves(config);
    expect(first).toBe(config);
    if (config.second) expect(second).toBe(config.second);
    expect(second.threshold).toBeLessThan(first.threshold);
    expect(third.threshold).toBeLessThan(second.threshold);
    expect(third.threshold).toBeGreaterThan(0);
  }
  expect(counterMultiplier("exposed")).toBe(1.25);
});
