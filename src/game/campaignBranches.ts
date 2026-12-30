import { pathKeys, type Path } from "./campaignMastery";
import type { Item } from "./data";

export const branches = {
  rhythm: { power: "Mocny takt", haste: "Bis", trigger: "Podczas Wiru", percent: 6, seconds: 2 },
  wave: { power: "Grzywa Odry", haste: "Powrotna fala", trigger: "Podczas Furii", percent: 5, seconds: 2 },
  counter: { power: "Odwet", haste: "Drugi hak", trigger: "Po kontrze na bossie", percent: 8, seconds: 3 },
} as const;
export type Branch = "power" | "haste";
export type Branches = Partial<Record<Path, Branch>>;

export function readBranches(raw?: Branches) {
  const clean: Branches = {};
  for (const path of pathKeys) {
    const value = raw?.[path];
    if (value === "power" || value === "haste") clean[path] = value;
  }
  return clean;
}

export const gems = {
  amber: "Bursztyn · Furia +1 s",
  emerald: "Szmaragd · Wir +1 s",
} as const;

export function hasSocket(item: Item) {
  return item.tier === "duck" && item.level >= 7;
}
