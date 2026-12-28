import { describe, expect, it } from "vitest";
import { createInitialState, gameReducer, hydrate, MAX_VITALITY } from "../useGameState";

function character() {
  const base = createInitialState();
  return {
    ...base,
    unspentPoints: 5,
    stats: { ...base.stats, vitality: MAX_VITALITY - 1 },
  };
}

describe("Planowanie rozwoju postaci", () => {
  it("rozlicza wszystkie cechy razem, zachowuje resztę i limit po wczytaniu", () => {
    const state = character();
    const action = {
      type: "allocatePoints",
      points: { strength: 2, dexterity: 1, vitality: 1 },
    } as const;
    const next = gameReducer(state, action);
    expect(next.stats).toEqual({ strength: 3, dexterity: 1, vitality: MAX_VITALITY });
    expect(next.unspentPoints).toBe(1);
    expect(state.unspentPoints).toBe(5);
    const loaded = hydrate(next);
    expect(loaded.stats).toEqual(next.stats);
    expect(loaded.unspentPoints).toBe(1);
    expect(gameReducer(loaded, action)).toBe(loaded);
  });

  it.each([
    { strength: 3, dexterity: 3, vitality: 0 },
    { strength: 1, dexterity: 1, vitality: 2 },
    { strength: -1, dexterity: 2, vitality: 0 },
    { strength: 0.5, dexterity: 0.5, vitality: 0 },
    { strength: 1, dexterity: NaN, vitality: 0 },
  ])("odrzuca cały nieprawidłowy przydział %j", (points) => {
    const state = character();
    expect(gameReducer(state, { type: "allocatePoints", points })).toBe(state);
  });
});
