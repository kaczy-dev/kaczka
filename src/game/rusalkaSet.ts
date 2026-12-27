import type { Item } from "./data";
import type { SkillRuntime } from "./skills";

export const rusalkaPieces = { armor: "Płaszcz znad Rusałki", amulet: "Medalion Rusałki" };
export const rusalkaExtensionMs = 1000;

export function isRusalkaPiece(item: Item) {
  return (item.slot === "armor" || item.slot === "amulet") && item.name === rusalkaPieces[item.slot];
}

export function rusalkaSetCount(equipped: Partial<Record<Item["slot"], Item>>) {
  return [equipped.armor, equipped.amulet].filter(item => item && isRusalkaPiece(item)).length;
}

export function extendRusalkaWhirlwind(runtime: SkillRuntime, now: number) {
  if (!runtime.whirlwindStyle || runtime.rusalkaExtended || now >= runtime.activeUntil) return runtime;
  return { ...runtime, activeUntil: runtime.activeUntil + rusalkaExtensionMs, rusalkaExtended: true };
}
