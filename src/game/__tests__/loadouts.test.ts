import { describe, expect, it } from "vitest";
import { campaignComboTalentMs, talentCooldownReduction } from "../campaignTalents";
import type { Item } from "../data";
import { changedSetBonuses, previewLoadout } from "../loadouts";
import { streetPieces } from "../streetSet";
import { portPieceName, portSetCount } from "../portSet";
import { createInitialState, gameReducer, hydrate, type GameState } from "../useGameState";

function item(slot: Item["slot"], id: string, name = id): Item {
  return { slot, id, name, tier: "rare", level: 0, baseStat: 10, itemLevel: 1 };
}

const hook = item("weapon", "hook", portPieceName("weapon"));
const charm = item("amulet", "charm", portPieceName("amulet"));
const sword = item("weapon", "sword");
const cap = item("helmet", "cap");

it("compares whole sets including the weapon shared by two configurations", () => {
  const before = { weapon: hook, amulet: charm };
  const after = { ...before, weapon: { ...sword, name: streetPieces.weapon }, helmet: { ...cap, name: streetPieces.helmet } };
  expect(changedSetBonuses(before, after)).toEqual([
    { title: "Zestaw portowy", active: false },
    { title: "Ekipa spod 43", active: true },
  ]);
  expect(changedSetBonuses(before, { ...before, helmet: cap })).toEqual([]);
});

function twoBanks() {
  const a = gameReducer({
    ...createInitialState(), level: 20, gold: 0,
    equipped: { weapon: hook, amulet: charm }, inventory: [sword, cap],
    campaignTalent: "rhythm", advancedCampaignTalents: { 12: "returning-wave", 20: "set-mastery" },
  }, { type: "saveLoadout", bank: "A" });
  return gameReducer({
    ...a, equipped: { weapon: sword, helmet: cap }, inventory: [hook, charm],
    campaignTalent: "current", advancedCampaignTalents: { 12: "steady-wind", 20: "independent" },
  }, { type: "saveLoadout", bank: "B" });
}

function ownedIds(state: GameState) {
  return [...Object.values(state.equipped), ...state.inventory].map(item => item.id).sort();
}

function queueDuringFight() {
  return gameReducer({ ...twoBanks(), mobHp: 3, mobMaxHp: 20 }, { type: "selectLoadout", bank: "A" });
}

describe("campaign loadouts", () => {
  it("switches both ways at zero gold using current gear, without cloning items or charging for talents", () => {
    const b = twoBanks();
    expect(b.loadouts?.A?.gear).toEqual({ weapon: "hook", amulet: "charm" });
    const upgraded = { ...hook, level: 5 };
    const state = { ...b, inventory: [upgraded, charm] };
    const a = gameReducer(state, { type: "selectLoadout", bank: "A" });
    expect(a.equipped).toEqual({ weapon: upgraded, amulet: charm });
    expect(a.inventory).toEqual([sword, cap]);
    expect(a.gold).toBe(0);
    expect(a.pendingLoadout).toBeUndefined();
    expect(campaignComboTalentMs(a)).toBe(220);
    expect(talentCooldownReduction(a, "fala")).toBe(2000);
    const repeated = gameReducer(a, { type: "selectLoadout", bank: "A" });
    expect(ownedIds(repeated)).toEqual(ownedIds(state));
    const restored = gameReducer(repeated, { type: "selectLoadout", bank: "B" });
    expect(restored.equipped).toEqual(state.equipped);
    expect(ownedIds(restored)).toEqual(ownedIds(state));
    expect(restored.gold).toBe(0);
    expect(restored.campaignTalent).toBe("current");
    expect(restored.advancedCampaignTalents).toEqual(state.advancedCampaignTalents);
  });

  it("keeps the equipped weapon when a saved piece was sold and previews actual set bonuses", () => {
    const b = twoBanks();
    const state = { ...b, inventory: [charm] };
    const { missing, next } = previewLoadout(state, b.loadouts!.A!);
    expect(missing).toEqual(["weapon"]);
    expect(next.equipped).toEqual({ weapon: sword, amulet: charm });
    expect(state.inventory).toEqual([charm]);
    expect(portSetCount(next.equipped)).toBe(1);
    expect(campaignComboTalentMs(next)).toBe(100);
    const applied = gameReducer(state, { type: "selectLoadout", bank: "A" });
    expect(applied.equipped).toEqual(next.equipped);
    expect(applied.inventory).toEqual(next.inventory);
    expect(ownedIds(applied)).toEqual(ownedIds(state));
  });

  it("preserves a queued bank on reload, protects it from overwrite and applies it on the next campaign kill", () => {
    const queued = queueDuringFight();
    expect(queued.pendingLoadout).toBe("A");
    expect(queued.equipped.weapon).toEqual(sword);
    expect(queued.campaignTalent).toBe("current");
    const reloaded = hydrate(JSON.parse(JSON.stringify(queued)));
    expect(reloaded.pendingLoadout).toBe("A");
    expect(reloaded.loadouts).toEqual(queued.loadouts);
    const attempted = gameReducer(reloaded, { type: "saveLoadout", bank: "A" });
    expect(attempted.loadouts).toEqual(queued.loadouts);
    const wounded = gameReducer(attempted, { type: "click", campaign: true, dmg: 1 });
    expect(wounded.equipped).toEqual(queued.equipped);
    expect(wounded.pendingLoadout).toBe("A");
    const killed = gameReducer(wounded, { type: "click", campaign: true, dmg: 2 });
    expect(killed.totals.kills).toBe(1);
    expect(killed.pendingLoadout).toBeUndefined();
    expect(killed.equipped).toEqual({ weapon: hook, amulet: charm });
    expect(killed.campaignTalent).toBe("rhythm");
  });

  it("does not consume the queue on an arena kill and allows cancellation", () => {
    const queued = queueDuringFight();
    const arena = gameReducer(queued, { type: "click", dmg: 3 });
    expect(arena.pendingLoadout).toBe("A");
    expect(arena.equipped).toEqual(queued.equipped);
    const cancelled = gameReducer(queued, { type: "selectLoadout" });
    expect(cancelled.pendingLoadout).toBeUndefined();
    const killed = gameReducer(cancelled, { type: "click", campaign: true, dmg: 3 });
    expect(killed.equipped).toEqual(queued.equipped);
    expect(killed.campaignTalent).toBe("current");
  });

  it("ignores unknown banks, malformed gear and invalid talents, including a dangling queue", () => {
    const state = hydrate({
      ...twoBanks(), pendingLoadout: "B",
      loadouts: {
        A: { gear: { weapon: "hook", amulet: {}, helmet: "", armor: 9, boots: "x" },
          talent: "invalid", advanced: { 12: "independent", 20: "steady-wind" } },
        B: { gear: [] }, D: { gear: {} },
      },
    });
    expect(Object.keys(state.loadouts!)).toEqual(["A"]);
    expect(state.loadouts?.A?.gear).toEqual({ weapon: "hook" });
    expect(state.loadouts?.A?.talent).toBeUndefined();
    expect(state.loadouts?.A?.advanced?.[12]).toBeUndefined();
    expect(state.loadouts?.A?.advanced?.[20]).toBeUndefined();
    expect(state.pendingLoadout).toBeUndefined();
    expect(gameReducer(state, { type: "saveLoadout", bank: "B" }).loadouts?.B?.gear.weapon).toBe("sword");
    expect(hydrate({ ...state, pendingLoadout: "C" }).pendingLoadout).toBeUndefined();
    expect(hydrate(createInitialState()).loadouts).toEqual({});
  });
});

it("queues C across reload and restores only its path branch without resetting cooldowns", () => {
  const state = createInitialState();
  state.level = 20;
  state.campaignPath = "wave";
  state.mastery = {wave:3};
  state.branches = {wave:"haste"};
  state.skills.fala.cdUntil = Date.now()+10000;
  const saved = gameReducer(state,{type:"saveLoadout",bank:"C"});
  const changed: GameState = {...saved,mobHp:1,mobMaxHp:10,branches:{wave:"power",rhythm:"haste"}};
  const pending = hydrate(gameReducer(changed,{type:"selectLoadout",bank:"C"}));
  expect(pending.pendingLoadout).toBe("C");
  expect(pending.branches?.wave).toBe("power");
  const next = gameReducer(pending,{type:"click",dmg:2,campaign:true});
  expect(next.branches).toEqual({wave:"haste",rhythm:"haste"});
  expect(next.skills.fala.cdUntil).toBe(state.skills.fala.cdUntil);
  expect(next.pendingLoadout).toBeUndefined();
});
