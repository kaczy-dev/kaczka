import { describe, expect, it, vi } from "vitest";
import { createInitialState, gameReducer, hydrate, type GameState } from "../useGameState";
import { campaignWave } from "../campaignWave";
import type { SkillId } from "../skills";

function boss() {
  const state = createInitialState();
  state.level = 20;
  state.totals.bossKills = 9;
  return { ...state, zoneId:6, mobIndex:9, mobHp:75000, mobMaxHp:100000 };
}
const cast = (state: GameState, id: SkillId, campaign = true) =>
  gameReducer(state, { type:"castSkill", id, campaign });

describe("campaign boss evolutions", () => {
  it.each(["furia","wir"] as const)("extends the opener once with %s and refunds only one storm", id => {
    vi.useFakeTimers();
    try {
      const first = id === "wir" ? "furia" : "wir";
      const start = cast(boss(),first);
      const end = start.skills[first].activeUntil;
      const combo = cast(start,id);
      expect(combo.skills[first].activeUntil).toBe(end+1000);
      expect(cast(combo,id).skills).toEqual(combo.skills);
      expect(cast(start,id,false).skills[first].activeUntil).toBe(end);
      const storm = cast(combo,"fala");
      expect(storm.skills.wir.cdUntil).toBe(combo.skills.wir.cdUntil-5000);
      expect(cast(hydrate(storm),"fala").skills).toEqual(storm.skills);
      expect(cast(combo,"fala",false).skills.wir).toEqual(combo.skills.wir);
    } finally { vi.useRealTimers(); }
  });

  it("checks level, kills, enemy, exact weakness and deadlines", () => {
    const s = boss();
    s.skills.wir.activeUntil = s.skills.furia.activeUntil = 5000;
    s.skills.wir.cdUntil = 60000;
    const refund = (patch: Partial<GameState>, now = 4999) => campaignWave({...s,...patch},now,10).windRefund;
    expect(refund({})).toBe(5000);
    expect(refund({level:19})).toBe(0);
    expect(refund({totals:{...s.totals,bossKills:8}})).toBe(0);
    expect(refund({mobHp:74999})).toBe(0);
    expect(refund({mobIndex:8})).toBe(0);
    expect(refund({},5000)).toBe(0);
  });
});

it.each(["wave","rhythm","counter"] as const)("resolves the %s finisher only with matching gear and trigger", path => {
  vi.useFakeTimers();
  try {
    const s = boss();
    s.campaignPath = path;
    s.mastery = {rhythm:10,wave:3,counter:2};
    s.encounterCounters = 1;
    s.skills.wir.activeUntil = s.skills.furia.activeUntil = Date.now()+3000;
    s.skills.wir.cdUntil = Date.now()+50000;
    const slot = path === "wave" ? "armor" : path === "rhythm" ? "helmet" : "weapon";
    const name = path === "wave" ? "Płaszcz znad Rusałki" : path === "rhythm" ? "Kaszkiet spod 43" : "Hak Dźwigozaura";
    expect(campaignWave(s,Date.now(),100).finisher).toBeUndefined();
    s.equipped[slot] = {slot,name,id:slot,tier:"duck",level:5,itemLevel:1,baseStat:0};
    const preview = campaignWave(s,Date.now(),100);
    expect(preview.finisher).toBe(path);
    expect(preview.damage).toBe(path==="wave" ? 2576 : path==="counter" ? 2832 : 2000);
    expect(preview.cooldown).toBe(path==="rhythm" ? 28000 : path==="wave" ? 32000 : 35000);
    expect(cast(s,"fala").skills.fala.finisher).toBe(path);
    expect(cast(s,"fala",false).skills.fala.finisher).toBeUndefined();
    if (path==="counter") expect(campaignWave({...s,encounterCounters:0},Date.now(),100).finisher).toBeUndefined();
    expect(campaignWave({...s,mobHp:70000},Date.now(),100).finisher).toBeUndefined();
    expect(campaignWave(s,Date.now()+3000,100).finisher).toBeUndefined();
  } finally { vi.useRealTimers(); }
});

it("awards three real counters once, including a lethal third counter after reload", () => {
  const start = boss();
  const hit = { type:"click", dmg:1, campaign:true, counter:true } as const;
  const first = gameReducer(start,hit);
  const two = hydrate(gameReducer(first,{...hit,counter:"perfect"}));
  expect(two.bossParries).toBe(2);
  const normal = gameReducer(two,{...hit,counter:"exposed",dmg:100000});
  expect(normal.roundHistory[0].perfectGold).toBeUndefined();
  const win = gameReducer(two,{...hit,dmg:100000});
  const bonus = Math.round(normal.roundHistory[0].gold * 0.25);
  expect(bonus).toBeGreaterThan(0);
  expect(win.roundHistory[0].gold).toBe(normal.roundHistory[0].gold+bonus);
  expect(hydrate(win).roundHistory[0].perfectGold).toBe(bonus);
  expect(win.gold).toBe(normal.gold+bonus);
  expect(win.bossParries).toBe(0);
  expect(gameReducer(two,{...hit,campaign:false,dmg:100000}).roundHistory[0].perfectGold).toBeUndefined();
});
