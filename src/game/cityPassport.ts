import { ZONES_BY_LEVEL, type Zone } from "./data";

type Stamp = NonNullable<Zone["landmark"]>;

export const PASSPORT_ZONES = ZONES_BY_LEVEL.filter(
  (zone): zone is Zone & { landmark: Stamp } => zone.landmark !== undefined,
);
export const PASSPORT_REWARD = 300;

export function nextPassportZone(stamps: readonly Stamp[]) {
  return PASSPORT_ZONES.find(zone => !stamps.includes(zone.landmark));
}

export function readCityStamps(raw: unknown): Stamp[] {
  if (!Array.isArray(raw)) return [];
  return PASSPORT_ZONES.map(zone => zone.landmark).filter(stamp => raw.includes(stamp));
}
