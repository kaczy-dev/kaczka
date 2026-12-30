import { expect, it, vi } from "vitest";
import { chains, forgeBudget, forgeTrait } from "../campaignForge";
import { generateItem, upgradeCost } from "../data";
import { createInitialState, gameReducer } from "../useGameState";

it.each(["wir", "furia"] as const)("checks +5, order and campaign for %s", id => {
  vi.useFakeTimers();
  try {
    const chain = chains[id];
    const item = generateItem(id === "wir" ? 8 : 9, chain.slot);
    expect(forgeTrait(item)).toBe(chain.text);
    item.level = 3;
    expect(forgeBudget(item)).toBe(upgradeCost(item) + upgradeCost({...item,level:4}));
    const state = {...createInitialState(),level:20,equipped:{[item.slot]: item}};
    const cast = {type:"castSkill", id, campaign:true} as const;
    const baseline = gameReducer(state,cast).skills[id].cdUntil;
    state.skills[chain.requires].activeUntil = Date.now()+1000;
    expect(gameReducer(state,cast).skills[id].cdUntil).toBe(baseline);
    item.level = 5;
    expect(gameReducer(state,cast).skills[id].cdUntil).toBe(baseline-chain.ms);
    expect(gameReducer(state,{...cast,campaign:false}).skills[id].cdUntil).toBe(baseline);
    vi.advanceTimersByTime(1000);
    expect(gameReducer(state,cast).skills[id].cdUntil).toBe(baseline+1000);
  } finally { vi.useRealTimers(); }
});

it("charges exactly once for +5 and rejects insufficient funds without partial upgrades", () => {
  const item = {...generateItem(8,"helmet"),level:2};
  const gold = forgeBudget(item);
  const state = {...createInitialState(),inventory:[item],gold};
  const action = {type:"upgrade",itemId:item.id,toFive:true} as const;
  const poor = {...state,gold:gold-1};
  expect(gameReducer(poor,action)).toEqual(poor);
  const after = gameReducer(state,action);
  expect(after.gold).toBe(0);
  expect(after.inventory[0].level).toBe(5);
  expect(after.totals.upgrades).toBe(3);
  const rich = {...after,gold:100000};
  expect(gameReducer(rich,action)).toEqual(rich);
});
