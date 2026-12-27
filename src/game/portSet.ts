import type { Item } from "./data";
import { isStreetPiece, streetSetCount } from "./streetSet";
import { isRusalkaPiece, rusalkaSetCount } from "./rusalkaSet";

const portPieces = { weapon: "Hak Dźwigozaura", amulet: "Zawieszka z puszki paprykarza" };
export type PortRewardSlot = keyof typeof portPieces;
type Equipment = Partial<Record<Item["slot"], Item>>;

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
  if (current && isRusalkaPiece(current) && !isRusalkaPiece(item) && rusalkaSetCount(equipped) === 2) {
    return "Wiatr znad Rusałki";
  }
}

export function portWaveMultiplier(state: { equipped: Equipment; portWave?: "ready" | "spent" }) {
  return state.portWave === "ready" && portSetCount(state.equipped) === 2 ? 1.2 : 1;
}
