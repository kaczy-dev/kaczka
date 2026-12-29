import { describe, expect, it, vi } from "vitest";
import { campaignComboTalentMs, talentCooldownReduction } from "../campaignTalents";
import { createInitialState, gameReducer, hydrate, type GameState } from "../useGameState";
import { MOBS_PER_BOSS, type Item } from "../data";

const hook: Item = { id:"h", name:"Hak", slot:"weapon", level:5, itemLevel:1, tier:"rare", baseStat:10 };
function player(): GameState {
  return { ...createInitialState(), level:20, mobIndex:MOBS_PER_BOSS - 1, mobHp:100000, mobMaxHp:100000, gold:0 };
}
const strike = { type:"click", campaign:true, dmg:1, at:1000, counter:true } as const;

describe("campaign mastery", () => {
  it("awards the trident once when the last style is mastered", () => {
    const state = { ...player(), campaignPath:"rhythm" as const, mastery:{wave:3,counter:2,rhythm:9} };
    const before = gameReducer(state,{...strike,combo:9});
    expect(before.achievements).not.toContain("campaign_trident");
    const earned = gameReducer(before,{...strike,combo:10});
    const restored = gameReducer(hydrate(earned),{...strike,combo:11});
    expect(restored.achievements.filter(id => id === "campaign_trident")).toHaveLength(1);
  });
  it("restores a saved style and preserves other mastery records", () => {
    const saved = gameReducer({ ...player(), campaignPath:"counter", mastery:{rhythm:10} }, { type:"saveLoadout", bank:"B" });
    const loaded = hydrate(JSON.parse(JSON.stringify(saved)));
    const changed = gameReducer(loaded,{ type:"choosePath", path:"wave" });
    const restored = gameReducer(changed,{ type:"selectLoadout", bank:"B" });
    expect(restored.campaignPath).toBe("counter");
    expect(restored.mastery?.rhythm).toBe(10);
    expect(restored.gold).toBe(0);
  });
  it("grants the wave title once and never exceeds its goal", () => {
    const state = player();
    state.skills.furia.activeUntil = Date.now()+10000;
    state.campaignPath = "wave";
    state.mastery = {wave:2};
    const cast = {type:"castSkill",id:"fala",campaign:true} as const;
    const earned = gameReducer(state, cast);
    const again = gameReducer({...earned,skills:state.skills}, cast);
    expect(again.mastery?.wave).toBe(3);
    expect(again.log.filter(line => line.includes("Władca Odry"))).toHaveLength(1);
  });
  it("queues a free change and credits the finishing hit to the old path", () => {
    const queued = gameReducer({ ...player(), mobHp:1, campaignPath:"rhythm" }, { type:"choosePath", path:"wave" });
    expect(queued.campaignPath).toBe("rhythm");
    const next = gameReducer(queued, { ...strike, combo:10 });
    expect(next.campaignPath).toBe("wave");
    expect(next.mastery?.rhythm).toBe(10);
    expect(hydrate(JSON.parse(JSON.stringify(next))).mastery).toEqual({rhythm:10});
  });
  it("does not grant locked styles or credit outside campaign", () => {
    const state = { ...player(), level:4 };
    expect(gameReducer(state,{type:"choosePath",path:"rhythm"}).campaignPath).toBeUndefined();
    expect(gameReducer({...player(),campaignPath:"rhythm"},{...strike, campaign:false, combo:10}).mastery?.rhythm).toBeFalsy();
  });
  it("requires two real counters on the same boss and reduces Fury cooldown", () => {
    const state = player();
    state.skills.furia.cdUntil = 15000;
    const one = gameReducer({...state,campaignPath:"counter"},strike);
    expect(one.skills.furia.cdUntil).toBe(12000);
    const two = gameReducer(one,strike);
    const three = gameReducer(two,strike);
    expect(two.skills.furia.cdUntil).toBe(10000);
    expect(three.skills.furia.cdUntil).toBe(9000);
    expect(gameReducer(hydrate(three),strike).skills.furia.cdUntil).toBe(9000);
    const exposed = gameReducer(one,{...strike,counter:"exposed"});
    expect(exposed.mastery?.counter).toBe(1);
    expect(gameReducer(exposed,{...strike,counter:"perfect"}).mastery?.counter).toBe(2);
    const defeated = gameReducer(one,{...strike,counter:false,dmg:100000});
    expect(defeated.encounterCounters).toBe(0);
    expect(gameReducer({...defeated,mobIndex:9},strike).mastery?.counter).toBe(1);
  });
  it("counts only accepted Waves during Fury and stacks the equipped imprint", () => {
    const now = 100000;
    const clock = vi.spyOn(Date,"now").mockReturnValue(now);
    try {
      const state = player();
      state.skills.furia.activeUntil = now+1000;
      state.campaignPath = "wave";
      state.equipped.weapon = {...hook,imprint:"tide"};
      const cast = {type:"castSkill",id:"fala",campaign:true} as const;
      const next = gameReducer(state,cast);
      expect(next.skills.fala.cdUntil-now).toBe(31000);
      expect(gameReducer(next,cast).mastery?.wave).toBe(1);
      expect(gameReducer(state,{...cast,campaign:false}).skills.fala.cdUntil-now).toBe(35000);
    } finally { clock.mockRestore(); }
  });
  it("accepts existing +5 items for free and activates only worn gear", () => {
    const action = {type:"imprint", itemId:"h", imprint:"tempo"} as const;
    const state = {...player(),inventory:[hook]};
    const etched = gameReducer(state, action);
    expect(campaignComboTalentMs(etched)).toBe(0);
    const worn = gameReducer(etched,{type:"equip",itemId:"h"});
    expect(campaignComboTalentMs(worn)).toBe(50);
    const changed = gameReducer(worn,{...action,imprint:"tide"});
    expect(campaignComboTalentMs(changed)).toBe(0);
    expect(talentCooldownReduction(changed,"fala")).toBe(1000);
    expect(changed.gold).toBe(0);
    expect(gameReducer({...state,inventory:[{...hook,level:4}]},action).inventory[0].imprint).toBeUndefined();
  });
});
