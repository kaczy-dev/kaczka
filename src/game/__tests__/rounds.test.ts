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
    expect(offline.gain).toMatchObject({ gold: 36, bossKills: 1, expeditionGold: 0 });
    expect(offline.state.totals.roundsWon).toBe(live.totals.roundsWon);
  });
});
