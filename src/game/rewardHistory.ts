// Trwała historia odblokowanych osiągnięć i odebranych nagród (localStorage).
// Zapisywana przy każdym odebraniu nagrody z panelu Osiągnięć lub Wyzwań,
// więc przetrwa odświeżenie i retencję zdarzeń.

export type RewardKind = "achievement" | "challenge";

export interface RewardHistoryEntry {
  /** Id osiągnięcia / wyzwania (uid). */
  id: string;
  kind: RewardKind;
  icon: string;
  title: string;
  gold: number;
  xp: number;
  /** Timestamp odebrania (ms). */
  ts: number;
}

const HISTORY_KEY = "kaczygang.rewardHistory.v1";
export const REWARD_HISTORY_EVENT = "kaczygang:rewardHistory";

const MAX_ENTRIES = 500;

export function loadRewardHistory(): RewardHistoryEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "[]");
    if (!Array.isArray(raw)) return [];
    return raw.filter(
      (e): e is RewardHistoryEntry =>
        !!e &&
        typeof e === "object" &&
        typeof (e as RewardHistoryEntry).id === "string" &&
        typeof (e as RewardHistoryEntry).ts === "number" &&
        typeof (e as RewardHistoryEntry).title === "string",
    );
  } catch {
    return [];
  }
}

/** Dopisuje odebrane nagrody do historii (najnowsze na początku) i powiadamia UI. */
export function recordRewards(entries: Omit<RewardHistoryEntry, "ts">[]) {
  if (typeof window === "undefined" || entries.length === 0) return;
  const ts = Date.now();
  const next = [...entries.map((e) => ({ ...e, ts })), ...loadRewardHistory()].slice(0, MAX_ENTRIES);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    /* brak miejsca — pomijamy */
  }
  window.dispatchEvent(new Event(REWARD_HISTORY_EVENT));
}
