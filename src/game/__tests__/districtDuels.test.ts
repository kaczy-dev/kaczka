import { campaignWave } from "../campaignWave";
import { goldenWaveWindow } from "../skills";
import { expect, it, vi } from "vitest";
import { bossReaction, masteryMoves } from "../bossReaction";
import { pathKeys, type Path } from "../campaignMastery";
import { campaignComboTalentMs } from "../campaignTalents";
import { MOBS_PER_BOSS, zoneTier, type Slot, type Zone } from "../data";
import { setRewardKeys, setRewards, setRewardZone, type SetRewardKey } from "../setRewards";
import { savesStreetCombo, streetComboGraceMs, streetSetCount } from "../streetSet";
import { clickDamage, comboWindowMs, createInitialState, gameReducer, rollAttack, type GameState } from "../useGameState";

// Keep all four slot stats equal. Only set names and specialization vary.
function fight(zone: Zone, key: SetRewardKey, path: Path, pause: number | "mixed", hold = false) {
  const start = Date.UTC(2026, 0, 5, 12);
  vi.setSystemTime(start);
  const initial = createInitialState();
  const pieces: Partial<Record<Slot,string>> = setRewards[key].pieces;
  const equipped: GameState["equipped"] = {};
  for (const slot of ["weapon","helmet","armor","amulet"] as const) {
    equipped[slot] = { slot, id:slot, name:pieces[slot] ?? slot, tier:"rare", baseStat:4, itemLevel:1, level:5 };
  }
  let state = gameReducer({ ...initial, level:20, equipped, campaignPath:path,
    unlockedZone:zoneTier(zone), round:{ ...initial.round, points:initial.round.target } },
    { type:"selectZone", zoneId:zone.id });
  expect(state.mobIndex).toBe(MOBS_PER_BOSS-1);
  const moves = masteryMoves(bossReaction(zone.id,state.mobIndex)!);
  const window = comboWindowMs(state.stats.vitality) + campaignComboTalentMs(state);
  let grace = streetSetCount(equipped) === 2 ? streetComboGraceMs : 0;
  let combo = 0, nextHit = 0, last = -Infinity, hits = 0;
  for (let t = 0; t <= 180000; t += 50) {
    const now = start+t;
    vi.setSystemTime(now);
    if (t && t % 1000 === 0) state = gameReducer(state,{type:"tick",dt:1,campaign:true});
    for (const id of ["furia","wir","fala"] as const) {
      if (state.totals.kills || state.skills[id].cdUntil > now) continue;
      if (hold && id === "fala" && goldenWaveWindow(state)?.timing === "upcoming" &&
          !campaignWave(state,now,clickDamage(state)).lethal) continue;
      state = gameReducer(state,{type:"castSkill",id,campaign:true});
    }
    if (!state.totals.kills && t === nextHit) {
      const gap = t-last;
      const rescued = savesStreetCombo(gap,window,grace);
      if (rescued) grace = 0;
      combo = gap < window || rescued ? combo+1 : 1;
      last = t;
      hits++;
      nextHit += pause === "mixed" ? [400,650,1550,500,700,1750,350,950][(hits-1)%8]
        : hits % 6 === 0 ? pause : 500;
      const triggered = moves.length > 0 && state.mobHp <= moves[0].threshold * state.mobMaxHp;
      // The mixed sequence misses the second warning, consuming it without a counter.
      const counter = triggered && !(pause === "mixed" && moves.length === 2) ? "perfect" : false;
      if (triggered) moves.shift();
      const hit = rollAttack(state, combo, now, .99, counter, true);
      state = gameReducer(state,{type:"click",...hit,at:now,combo,counter,campaign:true});
    }
    if (state.totals.kills) return t;
  }
  throw new Error(`Timeout: ${zone.name} / ${key} / ${path}`);
}

it.each([500, 1550, 1750, "mixed"] as const)("compares 27 boss, set and style combinations with cadence %s", pause => {
  vi.useFakeTimers();
  try {
    for (const district of setRewardKeys) {
      const zone = setRewardZone(district)!;
      for (const key of setRewardKeys) {
        const times = pathKeys.map(path => fight(zone,key,path,pause));
        if (process.env.REPORT_DUELS) console.log(pause, zone.name, key, times);
        expect(times.every(t => t > 0)).toBe(true);
        if (pause === 1550) expect(times[0]).toBeLessThanOrEqual(Math.min(times[1],times[2]));
      }
    }
  } finally { vi.useRealTimers(); }
});

it("compares immediate and held waves with identical mixed inputs", () => {
  vi.useFakeTimers();
  try {
    for (const district of setRewardKeys) {
      const zone = setRewardZone(district)!;
      const deltas = setRewardKeys.flatMap(key => pathKeys.map(path =>
        fight(zone,key,path,"mixed",true) - fight(zone,key,path,"mixed")));
      if (process.env.REPORT_DUELS) console.log("held minus immediate",zone.name,deltas.join(","));
      if (zone.waveWeakness === "opening") expect(deltas).toEqual(Array(9).fill(0));
      if (district === "rusalkaReward") expect(deltas.filter(t => t < 0)).toHaveLength(6);
      if (district === "streetReward") expect(deltas.filter(t => t > 0)).toHaveLength(8);
    }
  } finally { vi.useRealTimers(); }
});
