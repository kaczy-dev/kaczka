export interface Shot { id: string; src: string; caption: string; ts: number; level: number }
export type DateRange = "all" | "today" | "7d" | "30d";

export function filterShots(shots: Shot[], range: DateRange, minLvl: number | null, maxLvl: number | null, now = Date.now()): Shot[] {
  const day = 86_400_000;
  const startToday = new Date(now); startToday.setHours(0, 0, 0, 0);
  const from = range === "today" ? startToday.getTime() : range === "7d" ? now - 7 * day : range === "30d" ? now - 30 * day : -Infinity;
  return shots.filter((s) => s.ts >= from && (minLvl == null || s.level >= minLvl) && (maxLvl == null || s.level <= maxLvl));
}

export function shotFilename(s: Shot): string {
  const d = new Date(s.ts);
  const p = (n: number) => String(n).padStart(2, "0");
  return `kaczygang-lvl${s.level}-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.jpg`;
}
