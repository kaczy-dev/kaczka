import { describe, expect, it } from "vitest";
import { FORGE_MILESTONES, highestUpgrade } from "../achievements";
import { upgradeCost } from "../data";
import { createInitialState, gameReducer } from "../useGameState";

describe("forge achievements", () => {
  it.each(FORGE_MILESTONES)("unlocks $id at +$goal on equipped gear", ({ id, goal }) => {
    const base = createInitialState();
    const item = { ...base.shop[0].item, level: goal - 1 };
    const state = { ...base, equipped: { [item.slot]: item }, gold: upgradeCost(item) };
    expect(highestUpgrade(state)).toBe(goal - 1);
    expect(state.achievements).not.toContain(id);

    const upgraded = gameReducer(state, { type: "upgrade", itemId: item.id });
    expect(highestUpgrade(upgraded)).toBe(goal);
    expect(upgraded.achievements).toContain(id);
    expect(upgraded.gold).toBe(0);
  });
});
