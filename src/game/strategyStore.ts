export interface SavedStrategy { goal: string; plan: string; ts: number; done: number[] }
const KEY = "kaczygang.strategy.v1";
export const STRATEGY_EVENT = "kaczygang:strategy-updated";

export function loadStrategy(): SavedStrategy | null {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? "null"); return v && typeof v.plan === "string" ? { done: [], ...v } : null; } catch { return null; }
}
export function saveStrategy(s: SavedStrategy | null) {
  if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(STRATEGY_EVENT));
}
/** Dzieli plan na kroki: każda niepusta linia, bez myślników i gwiazdek na początku. */
export function planSteps(plan: string): string[] {
  return plan.split("\n").map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").replace(/\*\*/g, "").trim()).filter(Boolean);
}
