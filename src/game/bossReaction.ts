import { MOBS_PER_BOSS, ZONES } from "./data";

export const dodgeRecovery = 160;
export const counterWindow = 2000;
export const warningWindow = 900;

const reactions = {
  lasztownia: { threshold: 0.7, warning: "Nadciąga hak" },
  "dworzec-niebuszewo": { threshold: 0.5, warning: "Kontrola biletów" },
} as const;

export function bossReaction(zoneId: number, mobIndex: number) {
  if (mobIndex !== MOBS_PER_BOSS - 1) return;
  const place = ZONES[zoneId]?.landmark;
  if (place === "lasztownia" || place === "dworzec-niebuszewo") return reactions[place];
}

export function crossedReactionThreshold(before: number, health: number, threshold: number) {
  return health > 0 && before > threshold && health <= threshold;
}
