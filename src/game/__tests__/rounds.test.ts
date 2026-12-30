import { describe, it, expect } from "vitest";
import {
  clampRoundTarget,
  createInitialState,
  gameReducer,
  hydrate,
  migrateSave,
  nextMobIndex,
  ROUND_TARGET_DEFAULT,
  simulateOffline,
} from "../useGameState";
import { GILDED_BOSS_AFFIX, MOBS_PER_BOSS } from "../data";
import { readSavedGame } from "../savedGame";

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

  it("otwiera starszy zapis bez zapisanego przeciwnika", () => {
    const saved = readSavedGame({ version: 5, zoneId: 2, level: 12, gold: 431 });
    expect(hydrate(saved)).toMatchObject({ zoneId: 2, unlockedZone: 2, mobIndex: 0, gold: 431 });
  });

  it("w trzeciej rundzie wystawia pozłacanego bossa z większym HP", () => {
    const state = createInitialState();
    const beforeBoss = { ...state, mobHp: 1, round: { ...state.round, points: 900 } };
    const attack = { type: "click", dmg: 1 } as const;
    const normal = gameReducer(beforeBoss, attack);
    const gilded = gameReducer(
      { ...beforeBoss, totals: { ...state.totals, roundsWon: 2 } },
      attack,
    );
    expect(normal.mobAffix).toBeNull();
    expect(gilded.mobIndex).toBe(MOBS_PER_BOSS - 1);
    expect(gilded.mobAffix).toBe(GILDED_BOSS_AFFIX.id);
    expect(gilded.mobMaxHp).toBe(Math.round(normal.mobMaxHp * GILDED_BOSS_AFFIX.hpMul));
    const saved = readSavedGame(JSON.parse(JSON.stringify(gilded)));
    expect(saved).not.toBeNull();
    expect(hydrate(saved).mobAffix).toBe(gilded.mobAffix);
  });

  it("wypłaca tę samą nagrodę za pozłacanego bossa online i offline", () => {
    const state = createInitialState();
    const boss = {
      ...state,
      mobIndex: MOBS_PER_BOSS - 1,
      mobAffix: GILDED_BOSS_AFFIX.id,
      mobHp: 1,
      round: { ...state.round, points: 1000 },
      stats: { ...state.stats, dexterity: 10 },
      totals: { ...state.totals, roundsWon: 8 },
    };
    const live = gameReducer(boss, { type: "click", dmg: 10 });
    const offline = simulateOffline(boss, 1);
    expect(live.gold - boss.gold).toBe(36);
    expect(live.roundHistory[0]).toMatchObject({ gold: 36, xp: 30, expeditionGold: 0, gilded: true });
    expect(offline.gain).toMatchObject({ gold: 36, bossKills: 1, expeditionGold: 0 });
    expect(offline.state.roundHistory).toEqual(live.roundHistory);
    expect(offline.state.lastRoundRewardIsLive).toBe(false);
    expect(offline.state.totals.roundsWon).toBe(live.totals.roundsWon);
  });

  it("zachowuje podsumowanie ostatniej rundy bez oznaczenia go jako nowe zwycięstwo", () => {
    const state = createInitialState();
    const won = gameReducer(
      { ...state, mobIndex: MOBS_PER_BOSS - 1, mobHp: 1, round: { ...state.round, points: 1000 } },
      { type: "click", dmg: 1 },
    );
    expect(won.gold - state.gold).toBe(58);
    expect(won.roundHistory).toEqual([{ round: 1, zoneId: 0, gold: 18, xp: 30, expeditionGold: 40, passportGold: 0, gilded: false }]);
    const restored = hydrate(readSavedGame(JSON.parse(JSON.stringify(won))));
    expect(restored.roundHistory).toEqual(won.roundHistory);
    expect(restored.lastRoundRewardIsLive).toBe(false);
    expect(restored.gold).toBe(won.gold);
    expect(hydrate({ ...won, roundHistory: undefined, lastRoundReward: won.roundHistory[0] }).roundHistory).toEqual(won.roundHistory);
    expect(hydrate({ ...won, roundHistory: [{ ...won.roundHistory[0], zoneId: 999 }] }).roundHistory).toEqual([]);
    expect(hydrate({ ...won, roundHistory: undefined }).roundHistory).toEqual([]);
  });

  it("zapisuje tylko pięć ostatnich rund i porządkuje starszy zapis bez duplikatów", () => {
    let state = createInitialState();
    for (let i = 0; i < 7; i++) {
      state = gameReducer(
        { ...state, mobIndex: MOBS_PER_BOSS - 1, mobHp: 1, round: { ...state.round, points: 1000 } },
        { type: "click", dmg: 1 },
      );
    }
    expect(state.roundHistory.map(reward => reward.round)).toEqual([7, 6, 5, 4, 3]);
    const restored = hydrate({
      ...state,
      roundHistory: [...state.roundHistory.slice().reverse(), state.roundHistory[0], { ...state.roundHistory[0], round: 8 }],
    });
    expect(restored.roundHistory).toEqual(state.roundHistory);
    expect(restored.totals.roundsWon).toBe(7);
    expect(restored.gold).toBe(state.gold);
  });
});
