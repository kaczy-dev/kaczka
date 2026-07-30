// Prestiż ("Odrodzenie") — reset postępu w zamian za trwałe mnożniki.
export interface PrestigeState {
  /** Trwałe punkty odrodzenia. */
  points: number;
  /** Ile razy gracz się odrodził. */
  resets: number;
}

export const PRESTIGE_MIN_LEVEL = 25;

export function emptyPrestige(): PrestigeState {
  return { points: 0, resets: 0 };
}

/** Ile punktów da odrodzenie na danym poziomie (0 poniżej progu). */
export function prestigePointsFor(level: number): number {
  if (level < PRESTIGE_MIN_LEVEL) return 0;
  return Math.max(1, Math.floor(Math.pow((level - PRESTIGE_MIN_LEVEL + 5) / 5, 1.35)));
}

/** Mnożnik obrażeń/DPS/złota z punktów prestiżu (+10% za punkt). */
export function prestigeMultiplier(p: PrestigeState | undefined): number {
  return 1 + (p?.points ?? 0) * 0.1;
}

export function canPrestige(level: number): boolean {
  return level >= PRESTIGE_MIN_LEVEL;
}
