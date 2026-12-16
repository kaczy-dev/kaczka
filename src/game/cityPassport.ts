import { ZONES_BY_LEVEL, zoneTier, type Zone } from "./data";

type Stamp = NonNullable<Zone["landmark"]>;

export const PASSPORT_ZONES = ZONES_BY_LEVEL.filter(
  (zone): zone is Zone & { landmark: Stamp } => zone.landmark !== undefined && zone.passport !== false,
);
export const PASSPORT_REWARD = 300;

export function nextPassportZone(stamps: readonly Stamp[]) {
  return PASSPORT_ZONES.find(zone => !stamps.includes(zone.landmark));
}

export function firstVictoryDestination(roundsWon: number, stamps: readonly Stamp[], unlockedZone: number) {
  if (roundsWon !== 1) return undefined;
  const next = nextPassportZone(stamps);
  return next && zoneTier(next) <= unlockedZone ? next : undefined;
}

export function readCityStamps(raw: unknown): Stamp[] {
  if (!Array.isArray(raw)) return [];
  return PASSPORT_ZONES.map(zone => zone.landmark).filter(stamp => raw.includes(stamp));
}
