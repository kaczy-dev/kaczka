import type { Item } from "./data";

export const streetPieces = { weapon: "Klucz spod 43", helmet: "Kaszkiet spod 43" };
export const streetComboGraceMs = 400;

export function isStreetPiece(item: Item) {
  return (item.slot === "weapon" || item.slot === "helmet") && item.name === streetPieces[item.slot];
}

export function streetSetCount(equipped: Partial<Record<Item["slot"], Item>>) {
  return [equipped.weapon, equipped.helmet].filter(item => item && isStreetPiece(item)).length;
}

export function savesStreetCombo(elapsed: number, windowMs: number, graceMs: number) {
  return elapsed >= windowMs && elapsed < windowMs + graceMs;
}
