import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MOBS_PER_BOSS } from "../data";
import { EXPEDITION_MILESTONES } from "../expedition";
import {
  createInitialState,
  gameReducer,
  hydrate,
  simulateOffline,
  type GameState,
} from "../useGameState";

function atBoss(state: GameState): GameState {
  return {
    ...state,
    mobHp: 1,
    mobMaxHp: 1,
    mobIndex: MOBS_PER_BOSS - 1,
    mobAffix: null,
    round: { ...state.round, points: state.round.target },
  };
}

describe("wyprawa tygodniowa", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 6, 20));
  });
  afterEach(() => vi.useRealTimers());

  it("przyznaje bonus tylko raz za każdy próg i zachowuje go po wczytaniu", () => {
    let state = createInitialState();
    for (let round = 1; round <= 9; round++) {
      const previousGold = state.gold;
      state = gameReducer(atBoss(state), { type: "click", dmg: 1 });
      const reward = EXPEDITION_MILESTONES.find((goal) => goal.rounds === round)?.gold ?? 0;
      expect(state.gold - previousGold).toBe(18 + reward);
      state = hydrate(JSON.parse(JSON.stringify(state)));
      expect(state.expeditionPostcards).toEqual(
        EXPEDITION_MILESTONES.filter(goal => round >= goal.rounds).map(goal => goal.postcard),
      );
    }
  });

  it("zalicza rundę offline i uwzględnia premię w zsumowanym złocie", () => {
    const state = atBoss(createInitialState());
    state.stats.dexterity = 10;

    const online = gameReducer(state, { type: "click", dmg: 10 });
    const offline = simulateOffline(state, 1);
    expect(offline.state.gold).toBe(online.gold);
    expect(offline.state.totals.roundsWon).toBe(1);
    expect(offline.state.expeditionPostcards).toEqual(online.expeditionPostcards);
    expect(offline.state.expeditionPostcards).toEqual(["dworzec-niebuszewo"]);
    expect(offline.gain).toMatchObject({ gold: 58, expeditionGold: 40, bossKills: 1 });
  });

  it("rozpoczyna poniedziałek od zera bez kasowania wygranych rund", () => {
    const sunday = gameReducer(atBoss(createInitialState()), { type: "click", dmg: 1 });
    vi.setSystemTime(new Date(2026, 11, 7, 0, 1));

    const monday = gameReducer(atBoss(sunday), { type: "click", dmg: 1 });
    expect(monday.expedition).toEqual({ week: "2026-12-07", startRounds: 1 });
    expect(monday.totals.roundsWon).toBe(2);
    expect(monday.gold - sunday.gold).toBe(58);
    expect(monday.expeditionPostcards).toEqual(sunday.expeditionPostcards);
  });

  it("zalicza rundę offline do tygodnia, w którym gracz wraca", () => {
    const sunday = gameReducer(atBoss(createInitialState()), { type: "click", dmg: 1 });
    const saved = atBoss(sunday);
    saved.stats.dexterity = 10;
    vi.setSystemTime(new Date(2026, 11, 7, 0, 1));

    const { state, gain } = simulateOffline(hydrate(JSON.parse(JSON.stringify(saved))), 60);
    expect(state.expedition).toEqual({ week: "2026-12-07", startRounds: 1 });
    expect(state.totals.roundsWon).toBe(2);
    expect(gain.expeditionGold).toBe(40);
    expect(state.gold).toBe(saved.gold + gain.gold);
    expect(hydrate(JSON.parse(JSON.stringify(state))).gold).toBe(state.gold);
  });

  it("zaczyna wyprawę na starym zapisie bez wypłaty za dawne rundy", () => {
    const state = hydrate({ version: 7, gold: 100, totals: { roundsWon: 12 } });
    expect(state.expedition.startRounds).toBe(12);
    expect(state.gold).toBe(100);
    const next = gameReducer(atBoss(state), { type: "click", dmg: 1 });
    expect(next.gold - state.gold).toBe(58);
    expect(next.totals.roundsWon).toBe(13);
  });

  it("zachowuje przebieg wyprawy po odrodzeniu", () => {
    const first = gameReducer(atBoss(createInitialState()), { type: "click", dmg: 1 });
    const reborn = gameReducer({ ...first, level: 25 }, { type: "prestige" });
    expect(reborn.expedition).toEqual(first.expedition);
    expect(reborn.totals.roundsWon).toBe(first.totals.roundsWon);
    expect(reborn.expeditionPostcards).toEqual(first.expeditionPostcards);
  });

  it("odtwarza pocztówki z trwającej wyprawy bez ponownej wypłaty", () => {
    const state = hydrate({
      version: 7,
      gold: 120,
      totals: { roundsWon: 20 },
      expedition: { week: "2026-11-30", startRounds: 17 },
    });
    expect(state.expeditionPostcards).toEqual(["dworzec-niebuszewo", "lucznicza"]);
    expect(state.gold).toBe(120);
  });
});
