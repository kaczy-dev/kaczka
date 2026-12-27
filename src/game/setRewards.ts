import { ZONES, type Item, type Slot } from "./data";
import { portPieceName } from "./portSet";
import { rusalkaPieces } from "./rusalkaSet";
import { streetPieces } from "./streetSet";

export const setRewardWins = 3;
export type SetRewardProgress = { wins: number; claimed: boolean; itemId?: string };
export const setRewards = {
  portReward: { title: "Zestaw portowy", place: "Łasztowni", landmark: "lasztownia",
    pieces: { weapon: portPieceName("weapon"), amulet: portPieceName("amulet") } },
  rusalkaReward: { title: "Wiatr znad Rusałki", place: "Parku Kasprowicza", landmark: "park-kasprowicza",
    pieces: rusalkaPieces },
  streetReward: { title: "Ekipa spod 43", place: "Pubu Klatka 43", landmark: "pub-klatka-43",
    pieces: streetPieces },
} as const;
export type SetRewardKey = keyof typeof setRewards;
export const setRewardKeys = Object.keys(setRewards) as SetRewardKey[];

export function setRewardForLandmark(landmark: (typeof ZONES)[number]["landmark"]) {
  return setRewardKeys.find(key => setRewards[key].landmark === landmark);
}

export function readSetReward(progress?: SetRewardProgress): SetRewardProgress {
  const wins = progress?.wins ?? 0;
  return {
    wins: Number.isSafeInteger(wins) ? Math.min(setRewardWins, Math.max(0, wins)) : 0,
    claimed: progress?.claimed === true,
    itemId: typeof progress?.itemId === "string" ? progress.itemId : undefined,
  };
}

export function missingSetPieces(key: SetRewardKey, inventory: readonly Item[], equipped: Partial<Record<Slot, Item>>) {
  const pieces: Partial<Record<Slot, string>> = setRewards[key].pieces;
  return (Object.keys(pieces) as Slot[]).flatMap(slot => {
    const name = pieces[slot];
    if (!name || equipped[slot]?.name === name || inventory.some(item => item.slot === slot && item.name === name)) return [];
    return [{ slot, name }];
  });
}

export function setRewardZone(key: SetRewardKey) {
  return ZONES.find(zone => zone.landmark === setRewards[key].landmark);
}
