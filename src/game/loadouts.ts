import { campaignTalents, readAdvancedCampaignTalents, type AdvancedCampaignTalents, type CampaignTalent } from "./campaignTalents";
import { SLOT_INFO, type Slot } from "./data";
import type { GameState } from "./useGameState";

export const banks = ["A", "B"] as const;
export type Bank = typeof banks[number];
const slots = Object.keys(SLOT_INFO) as Slot[];
type Loadout = {
  gear: Partial<Record<Slot, string>>;
  talent?: CampaignTalent;
  advanced?: AdvancedCampaignTalents;
};
export type Loadouts = Partial<Record<Bank, Loadout>>;

export function readLoadouts(raw?: Loadouts): Loadouts {
  const result: Loadouts = {};
  for (const bank of banks) {
    const saved = raw?.[bank];
    if (!saved?.gear || typeof saved.gear !== "object" || Array.isArray(saved.gear)) continue;
    const gear: Loadout["gear"] = {};
    for (const slot of slots) {
      const id = saved.gear[slot];
      if (typeof id === "string" && id) gear[slot] = id;
    }
    result[bank] = {
      gear,
      talent: campaignTalents.find(t => t.id === saved.talent)?.id,
      advanced: readAdvancedCampaignTalents(saved.advanced ?? {}),
    };
  }
  return result;
}

export function captureLoadout(state: GameState): Loadout {
  const gear: Loadout["gear"] = {};
  for (const slot of slots) {
    const item = state.equipped[slot];
    if (item) gear[slot] = item.id;
  }
  return { gear, talent: state.campaignTalent, advanced: state.advancedCampaignTalents };
}

export function previewLoadout(state: GameState, saved: Loadout) {
  const equipped = { ...state.equipped };
  const inventory = [...state.inventory];
  const missing: Slot[] = [];
  for (const slot of slots) {
    const id = saved.gear[slot];
    const current = equipped[slot];
    if (current?.id === id) continue;
    if (id) {
      const index = inventory.findIndex(item => item.id === id && item.slot === slot);
      if (index < 0) {
        missing.push(slot);
        continue;
      }
      equipped[slot] = inventory.splice(index, 1)[0];
    } else delete equipped[slot];
    if (current) inventory.push(current);
  }
  const advanced = { ...state.advancedCampaignTalents };
  for (const tier of [12, 20] as const) {
    const talent = saved.advanced?.[tier];
    if (state.level >= tier && talent) Object.assign(advanced, { [tier]: talent });
  }
  return { missing, next: { ...state, equipped, inventory,
    campaignTalent: state.level >= 5 && saved.talent ? saved.talent : state.campaignTalent,
    advancedCampaignTalents: advanced, pendingLoadout: undefined } };
}

export function applyPendingLoadout(state: GameState) {
  const saved = state.pendingLoadout && state.loadouts?.[state.pendingLoadout];
  return saved ? previewLoadout(state, saved).next : state;
}
