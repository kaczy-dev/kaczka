import { describe, expect, it } from "vitest";
import { MOBS_PER_BOSS } from "../data";
import { createInitialState, resumeGame } from "../useGameState";

function setup() {
  const state = createInitialState();
  return {
    ...state,
    lastSavedTs: Date.now(),
    stats: { ...state.stats, dexterity: 1 },
    mobHp: 100000,
    mobMaxHp: 100000,
  };
}

describe("powrót do gry", () => {
  it("nalicza pełne sekundy krótkiej przerwy bez modalu i czasu aktywnej gry", () => {
    const state = setup();
    const next = resumeGame(state, state.lastSavedTs + 30999);
    expect(next.mobHp).toBe(state.mobHp - 30);
    expect(next.offlineSummary).toBeNull();
    expect(next.totals.playSeconds).toBe(state.totals.playSeconds);
  });

  it("rozlicza bossa tylko raz przy ponownym wznowieniu", () => {
    const state = setup();
    const now = state.lastSavedTs + 45000;
    const next = resumeGame({
      ...state, mobHp: 1, mobIndex: MOBS_PER_BOSS - 1,
      round: { ...state.round, points: state.round.target },
    }, now);
    expect(next.offlineSummary).toMatchObject({ seconds: 45, bossKills: 1 });
    expect(next.lastRoundRewardIsLive).toBe(false);
    expect(next.totals.roundsWon).toBe(1);
    expect(resumeGame(next, now)).toEqual(next);
  });

  it("ogranicza postęp do ośmiu godzin", () => {
    const state = setup();
    const next = resumeGame(state, state.lastSavedTs + 12 * 3600000);
    expect(next.offlineSummary?.seconds).toBe(28800);
    expect(next.mobHp).toBe(state.mobHp - 28800);
  });

  it("pomija symulację bez automatycznych obrażeń", () => {
    const state = setup();
    state.stats.dexterity = 0;
    const next = resumeGame(state, state.lastSavedTs + 60000);
    expect(next.offlineSummary).toBeNull();
    expect(next.mobHp).toBe(state.mobHp);
  });

  it("pokazuje powrót przed pierwszą wygraną bez naliczania nagród", () => {
    const state = setup();
    state.stats.dexterity = 0;
    state.totals.clicks = 12;
    state.round.points = 100;
    const now = state.lastSavedTs + 60000;
    const next = resumeGame(state, now);
    expect(next.offlineSummary).toMatchObject({ manual: true, seconds: 60, gold: 0, kills: 0 });
    expect(next.round).toEqual(state.round);
    expect(next.totals).toEqual(state.totals);
    expect(next.mobHp).toBe(state.mobHp);
    expect(resumeGame(next, now)).toEqual(next);
  });

  it("pokazuje cel na powrót po pierwszej wygranej bez DPS i kończy tę wskazówkę po drugiej", () => {
    const state = setup();
    state.stats.dexterity = 0;
    state.totals.clicks = 12;
    state.totals.roundsWon = 1;
    const now = state.lastSavedTs + 60000;
    expect(resumeGame(state, now).offlineSummary?.manual).toBe(true);
    state.totals.roundsWon = 2;
    expect(resumeGame(state, now).offlineSummary).toBeNull();
  });
});
