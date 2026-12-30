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
    expect(campaignWave(state,0,9)).toMatchObject({preview:8, hint:"Po trafieniu zostanie 8 HP. Fala ×2 przy 35% HP lub mniej."});
    expect(campaignWave(state,0,10).preview).toBeNull();
    expect(campaignWave({...state,mobHp:35},0,1).preview).toBeNull();
    expect(campaignWave({...state,mobHp:80,mobMaxHp:101},0,9).preview).toBe(8);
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

it("reforges only eligible items once and preserves the reward, engraving and loadout identity", () => {
  const state = player();
  state.gold = 3000;
  state.rusalkaReward = {wins:2,claimed:true,itemId:"amulet"};
  state.equipped.amulet!.imprint = "tempo";
  const action = {type:"forgeLegend",itemId:"amulet"} as const;
  expect(gameReducer(state,action)).toEqual(state);
  state.rusalkaReward.wins = 3;
  const poor = {...state,gold:999};
  expect(gameReducer(poor,action)).toEqual(poor);
  const after = hydrate(gameReducer(state,action));
  expect(after.equipped.amulet).toMatchObject({tier:"duck",level:5,imprint:"tempo",id:"amulet",saleLocked:true});
  expect(after.gold).toBe(2000);
  expect(after.rusalkaReward).toEqual(state.rusalkaReward);
  expect(gameReducer(after,action).gold).toBe(2000);
  const bag = {...state,inventory:[state.equipped.amulet!],equipped:{}};
  expect(gameReducer(bag,action).inventory[0].tier).toBe("duck");
});

it("requires the matching legendary set piece, title and combat trigger for mastery II", () => {
  const s = player();
  s.skills.wir.activeUntil = s.skills.furia.activeUntil = 5000;
  s.mastery = {rhythm:10,wave:3,counter:2};
  s.campaignPath = "wave";
  s.equipped.helmet!.tier = "duck";
  expect(campaignWave(s,1,100).effects).toContain("Falownik +10%");
  s.equipped.armor!.tier = "duck";
  expect(campaignWave(s,1,100).multiplier).toBeCloseTo(23*1.15*1.05);
  s.campaignPath = "rhythm";
  expect(campaignWave(s,1,100).cooldown).toBe(28000);
  s.campaignPath = "counter";
  s.equipped.weapon = {...s.equipped.weapon!,name:"Hak Dźwigozaura",tier:"duck"};
  expect(campaignWave(s,1,100).multiplier).toBeCloseTo(23);
  s.encounterCounters = 1;
  expect(campaignWave(s,1,100).multiplier).toBeCloseTo(23*1.2);
  s.mastery.counter = 1;
  expect(campaignWave(s,1,100).multiplier).toBeCloseTo(23);
});

it.each(["wave","counter","rhythm"] as const)("keeps %s choices separate and gates them on mastery", path => {
  const s = player();
  s.campaignPath = path;
  const choose = {type:"chooseBranch",path,branch:"power"} as const;
  expect(gameReducer(s,choose).branches).toBeUndefined();
  s.mastery = {wave:3,rhythm:10,counter:2};
  s.skills.wir.activeUntil = s.skills.furia.activeUntil = 5000;
  s.encounterCounters = 1;
  const base = campaignWave(s,1,100);
  const power = gameReducer(s,choose);
  expect(hydrate(power).branches?.[path]).toBe("power");
  expect(campaignWave(power,1,100).multiplier).toBeCloseTo(base.multiplier * ({wave:1.05,rhythm:1.06,counter:1.08}[path]));
  const haste = gameReducer(power,{...choose,branch:"haste"});
  expect(campaignWave(haste,1,100).cooldown).toBe(base.cooldown-(path==="counter"?3000:2000));
  expect(campaignWave(haste,1,100).damage).toBe(base.damage);
  const inactive = {...power,campaignPath:undefined};
  expect(campaignWave(inactive,1,100).damage).toBe(campaignWave({...inactive,branches:{}},1,100).damage);
});

it("extends only running campaign skills and ignores duplicate gems", () => {
  vi.useFakeTimers();
  try {
    const s = player();
    const gem = {type:"socketGem",itemId:"armor",gem:"amber"} as const;
    expect(gameReducer(s,gem).equipped.armor?.gem).toBeUndefined();
    for (const piece of Object.values(s.equipped)) Object.assign(piece,{tier:"duck",level:7,gem:"amber"});
    const socketed = hydrate(gameReducer(s,{...gem,gem:"emerald"}));
    expect(socketed.equipped.armor?.gem).toBe("emerald");
    expect(campaignWave(socketed,Date.now(),10)).toMatchObject({windExtension:0,furyExtension:0});
    const end = Date.now()+1000;
    socketed.skills.wir.activeUntil = socketed.skills.furia.activeUntil = end;
    const after = gameReducer(socketed,cast);
    expect(after.skills.wir.activeUntil).toBe(end+1000);
    expect(after.skills.furia.activeUntil).toBe(end+2000);
    expect(gameReducer(socketed,{...cast,campaign:false}).skills.wir.activeUntil).toBe(end);
  } finally { vi.useRealTimers(); }
});
