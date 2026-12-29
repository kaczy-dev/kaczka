import { expect, it, vi } from "vitest";
import { pathKeys, type Path } from "../campaignMastery";
import { campaignComboTalentMs } from "../campaignTalents";
import { comboWindowMs, createInitialState, gameReducer, rollAttack, type GameState } from "../useGameState";
import { MOBS_PER_BOSS } from "../data";

// Fixed manual inputs and crit rolls isolate the style from random drops and passive income.
function duel(path: Path, cadence: number) {
  let state: GameState = { ...createInitialState(), level:20, zoneId:6, mobIndex:MOBS_PER_BOSS-1,
    mobHp:100000, mobMaxHp:100000, campaignPath:path, stats:{strength:10,dexterity:0,vitality:1} };
  const start = Date.now();
  const window = comboWindowMs(1) + campaignComboTalentMs(state);
  let combo = 0, waves = 0, fury = 0, previous = -Infinity;
  for (let t=0; t<=99000; t+=50) {
    const now = start+t;
    vi.setSystemTime(now);
    for (const id of ["furia","fala"] as const) {
      if (state.skills[id].cdUntil > now) continue;
      state = gameReducer(state,{type:"castSkill",id,campaign:true});
      if (id === "fala") waves++;
      else fury++;
    }
    if (t % cadence) continue;
    combo = t-previous < window ? combo+1 : 1;
    previous = t;
    const counter = [3000,6000,9000].includes(t);
    const hit = rollAttack(state, combo, now, .99, counter);
    state = gameReducer(state,{type:"click",...hit,at:now,combo,counter,campaign:true});
  }
  return {path, waves, fury, combo, damage:100000-state.mobHp};
}

it("gives each path its own advantage at identical level and equipment", () => {
  vi.useFakeTimers();
  try {
    const regular = pathKeys.map(path => duel(path,500));
    const slow = pathKeys.map(path => duel(path,1550));
    expect(regular.map(r => r.waves)).toEqual([3,4,3]);
    expect(regular.map(r => r.fury)).toEqual([5,5,6]);
    expect(slow[0].combo).toBeGreaterThan(10);
    expect(slow.slice(1).map(r => r.combo)).toEqual([1,1]);
    expect(regular.every(r => r.damage > 0 && r.damage < 100000)).toBe(true);
  } finally { vi.useRealTimers(); }
});
