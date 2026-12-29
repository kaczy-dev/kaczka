import { describe, expect, it, vi } from "vitest";
import { campaignWave } from "../campaignWave";
import { clickDamage, createInitialState, gameReducer, hydrate, type GameState } from "../useGameState";
import { streetPieces } from "../streetSet";
import { rusalkaPieces } from "../rusalkaSet";
import type { Slot } from "../data";

function player(): GameState {
  const s = createInitialState();
  const equipped: GameState["equipped"] = {};
  const names = { ...streetPieces, ...rusalkaPieces };
  for (const slot of Object.keys(names) as Slot[]) {
    equipped[slot] = { slot, id:slot, name:names[slot], tier:"rare", level:5, itemLevel:1, baseStat:10 };
  }
  return { ...s, equipped, zoneId:6, mobIndex:9, mobHp:75000, mobMaxHp:100000,
    level:20, totals:{ ...s.totals, bossKills:1 }, waveStyle:"vortex" };
}
const cast = {type:"castSkill", id:"fala", campaign:true} as const;
describe("campaign wave tactics", () => {
  it("uses the preview on cast, extends Fury once and respects cooldown and reload", () => {
    vi.useFakeTimers();
    try {
      const now = Date.now();
      const state = player();
      state.skills.wir.activeUntil = now+1000;
      state.skills.furia.activeUntil = now+2000;
      const wave = campaignWave(state,now,clickDamage(state));
      expect(wave.multiplier).toBeCloseTo(16*1.25*1.15*1.05);
      expect(wave.cooldown).toBe(31000);
      const after = gameReducer(state,cast);
      expect(state.mobHp-after.mobHp).toBe(wave.damage);
      expect(after.skills.fala.cdUntil-now).toBe(wave.cooldown);
      expect(after.skills.furia.activeUntil-now).toBe(3000);
      expect(gameReducer(hydrate(after),cast).skills).toEqual(after.skills);
      const outside = gameReducer(state,{...cast,campaign:false});
      expect(outside.skills.fala.cdUntil-now).toBe(35000);
      expect(outside.skills.furia.activeUntil-now).toBe(2000);
    } finally { vi.useRealTimers(); }
  });
  it("expires exactly on the deadline and requires full sets", () => {
    const state = player();
    state.skills.wir.activeUntil = state.skills.furia.activeUntil = 5000;
    expect(campaignWave(state,5000,10)).toMatchObject({lake:false,street:false,vortex:false,damage:160});
    delete state.equipped.armor;
    delete state.equipped.helmet;
    expect(campaignWave(state,4999,10)).toMatchObject({lake:false,street:false,vortex:true});
  });
  it("prioritizes lethal damage over waiting for the boss window", () => {
    const state = {...player(),zoneId:1,mobHp:80,mobMaxHp:100};
    expect(campaignWave(state,0,10).lethal).toBe(true);
    expect(campaignWave(state,0,9).hint).toBe("Czekaj do 35% HP");
    const locked = {...state,level:11,waveStyle:"base" as const};
    expect(gameReducer(locked,{type:"setWaveStyle",style:"vortex"}).waveStyle).toBe("base");
  });
});

it("applies only the mastered active path and checks each relic independently", () => {
  const state = player();
  state.mastery = { rhythm:10, wave:3, counter:2 };
  state.skills.wir.activeUntil = state.skills.furia.activeUntil = 5000;
  state.campaignPath = "rhythm";
  expect(campaignWave(state,1,100).cooldown).toBe(29000);
  state.campaignPath = "wave";
  expect(campaignWave(state,1,100).multiplier).toBeCloseTo(23*1.1*1.05);
  state.campaignPath = "counter";
  expect(campaignWave(state,1,100).multiplier).toBeCloseTo(23*1.05);
  state.encounterCounters = 1;
  expect(campaignWave(state,1,100).multiplier).toBeCloseTo(23*1.15*1.05);
  state.equipped.weapon!.level = 4;
  state.equipped.amulet!.level = 4;
  state.mastery.counter = 1;
  expect(campaignWave(state,1,100)).toMatchObject({cooldown:32000, effects:""});
});
