import type { Item } from "./data";
import { isStreetPiece, streetSetCount } from "./streetSet";

const portPieces = { weapon: "Hak Dźwigozaura", amulet: "Zawieszka z puszki paprykarza" };
export const portRewardWins = 3;
export const portRewardSlots = ["weapon", "amulet"] as const;
export type PortRewardSlot = typeof portRewardSlots[number];
type Equipment = Partial<Record<Item["slot"], Item>>;

export function missingPortPieces(inventory: readonly Item[], equipped: Equipment) {
  return portRewardSlots.filter(slot =>
    equipped[slot]?.name !== portPieces[slot] &&
    !inventory.some(item => item.slot === slot && item.name === portPieces[slot]));
}

export function portPieceName(slot: PortRewardSlot) {
  return portPieces[slot];
}

export function isPortPiece(item: Item) {
  return (item.slot === "weapon" || item.slot === "amulet") && item.name === portPieces[item.slot];
}

export function portSetCount(equipped: Equipment) {
  return [equipped.weapon, equipped.amulet].filter(item => item && isPortPiece(item)).length;
}

export function breaksPortSet(equipped: Equipment, item: Item) {
  const current = equipped[item.slot];
  return !!current && isPortPiece(current) && !isPortPiece(item) && portSetCount(equipped) === 2;
}

export function brokenEquipmentSet(equipped: Equipment, item: Item) {
  if (breaksPortSet(equipped, item)) return "Zestaw portowy";
  const current = equipped[item.slot];
  if (current && isStreetPiece(current) && !isStreetPiece(item) && streetSetCount(equipped) === 2) {
    return "Ekipa spod 43";
  }
}

export function portWaveMultiplier(state: { equipped: Equipment; portWave?: "ready" | "spent" }) {
  return state.portWave === "ready" && portSetCount(state.equipped) === 2 ? 1.2 : 1;
}
