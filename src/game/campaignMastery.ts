import { MOBS_PER_BOSS, type Item } from "./data";
import type { GameState } from "./useGameState";

export const paths = {
  rhythm: { name: "Rytmik", chain: "Wir → Fala · odnowienie Fali −2 s", perk: "+100 ms na combo", task: "Zbuduj combo ×10", goal: 10, title: "Metronom Niebuszewa" },
  wave: { name: "Falownik", chain: "Furia → Fala · +10% obrażeń Fali", perk: "Fala odnawia się o 3 s szybciej", task: "Użyj Fali podczas Furii 3 razy", goal: 3, title: "Władca Odry" },
  counter: { name: "Kontrujący", chain: "Po kontrze na bossie · +15% obrażeń Fali do końca starcia", perk: "Kolejne kontry na bossie skracają odnowienie Furii o 3, 2 i 1 s", task: "Wykonaj 2 kontry na jednym bossie", goal: 2, title: "Dyżurny od haka" },
} as const;
export type Path = keyof typeof paths;
export const pathKeys = Object.keys(paths) as Path[];
export const readPath = (value: unknown) => pathKeys.find(key => key === value);
export type Mastery = Partial<Record<Path, number>>;
export const pathLevel = 5;
export const masteryTitle = "Trójząb Szczecina";

export function masteredCount(mastery?: Mastery) {
  return pathKeys.reduce((n, key) => n + Number((mastery?.[key] ?? 0) >= paths[key].goal), 0);
}

export function readMastery(raw?: Mastery) {
  const result: Mastery = {};
  for (const key of pathKeys) {
    const n = raw?.[key];
    if (typeof n === "number" && Number.isSafeInteger(n) && n > 0) result[key] = Math.min(n, paths[key].goal);
  }
  return result;
}

export function activePath(state: { level: number; campaignPath?: Path }) {
  return state.level >= pathLevel ? state.campaignPath : undefined;
}

export function imprintCount(gear: GameState["equipped"] = {}, imprint: NonNullable<Item["imprint"]>) {
  return Object.values(gear).filter(item => item && item.level >= 5 && item.imprint === imprint).length;
}

export function advanceMastery(state: GameState, path: Path, value: number): GameState {
  if (activePath(state) !== path) return state;
  const previous = state.mastery?.[path] ?? 0;
  const next = Math.min(paths[path].goal, value);
  if (next <= previous) return state;
  const title = paths[path].title;
  return { ...state, mastery: { ...state.mastery, [path]: next },
    log: next === paths[path].goal ? [`🏅 Nowy tytuł · ${title}`, ...state.log].slice(0, 30) : state.log };
}

export function recordStrike(state: GameState, combo: number, counter: boolean, now: number) {
  if (activePath(state) === "rhythm") return advanceMastery(state, "rhythm", combo);
  if (!counter || activePath(state) !== "counter" || state.mobIndex !== MOBS_PER_BOSS - 1) return state;
  const count = (state.encounterCounters ?? 0) + 1;
  if (count > 3) return state;
  const furia = state.skills.furia;
  const cdUntil = Math.max(now, furia.activeUntil, furia.cdUntil - (4 - count) * 1000);
  return advanceMastery({ ...state, encounterCounters: count,
    skills: cdUntil < furia.cdUntil ? { ...state.skills, furia: { ...furia, cdUntil } } : state.skills,
  }, "counter", count);
}
