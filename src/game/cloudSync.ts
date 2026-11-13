// Synchronizacja postępu (osiągnięcia statystyczne, wyzwania, nagrody) z chmurą.
// Lokalne klucze localStorage są scalane z wierszem `player_progress` w bazie:
// listy id -> suma zbiorów, szczytowe metryki -> maksimum, historia -> unia po id+ts.

import { supabase } from "@/integrations/supabase/client";
import { getCloudProgress, saveCloudProgress } from "@/lib/progress.functions";
import type { GameEvent } from "./events";
import { pickSave, type SaveLike } from "./saveSync";
import { REWARD_HISTORY_EVENT, type RewardHistoryEntry } from "./rewardHistory";

export interface CloudProgress {
  statsAch: string[];
  statsAchPeak: Record<string, number>;
  challenges: string[];
  challengeRerolls: Record<string, string>;
  rewardHistory: RewardHistoryEntry[];
  rankPrizes: string[];
  events: GameEvent[];
  /** Pełny zapis gry: poziom, złoto, ekwipunek, statystyki. */
  save: SaveLike | null;
}

const KEYS = {
  statsAch: "kaczygang.statsAch.v1",
  statsAchPeak: "kaczygang.statsAchPeak.v1",
  challenges: "kaczygang.challenges.v1",
  challengeRerolls: "kaczygang.challengeRerolls.v1",
  rewardHistory: "kaczygang.rewardHistory.v1",
  rankPrizes: "kaczygang.rankPrizes.v1",
  events: "kaczygang.events.v1",
  save: "kaczygang.save.v1",
} as const;

export const SAVE_REPLACED_EVENT = "kaczygang:save-replaced";

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* brak miejsca — pomijamy */
  }
}

export function emptyProgress(): CloudProgress {
  return { statsAch: [], statsAchPeak: {}, challenges: [], challengeRerolls: {}, rewardHistory: [], rankPrizes: [], events: [], save: null };
}

/** Zbiera lokalny postęp ze wszystkich kluczy localStorage. */
export function collectLocalProgress(): CloudProgress {
  return {
    statsAch: readJson<string[]>(KEYS.statsAch, []),
    statsAchPeak: readJson<Record<string, number>>(KEYS.statsAchPeak, {}),
    challenges: readJson<string[]>(KEYS.challenges, []),
    challengeRerolls: readJson<Record<string, string>>(KEYS.challengeRerolls, {}),
    rewardHistory: readJson<RewardHistoryEntry[]>(KEYS.rewardHistory, []),
    rankPrizes: readJson<string[]>(KEYS.rankPrizes, []),
    events: readJson<GameEvent[]>(KEYS.events, []),
    save: readJson<SaveLike | null>(KEYS.save, null),
  };
}

/** Normalizuje dowolny jsonb z bazy do pełnego kształtu CloudProgress. */
export function normalizeProgress(raw: unknown): CloudProgress {
  const p = (raw && typeof raw === "object" ? raw : {}) as Partial<CloudProgress>;
  return {
    statsAch: Array.isArray(p.statsAch) ? p.statsAch.filter((x): x is string => typeof x === "string") : [],
    statsAchPeak: p.statsAchPeak && typeof p.statsAchPeak === "object" ? p.statsAchPeak : {},
    challenges: Array.isArray(p.challenges) ? p.challenges.filter((x): x is string => typeof x === "string") : [],
    challengeRerolls: p.challengeRerolls && typeof p.challengeRerolls === "object" ? p.challengeRerolls : {},
    rewardHistory: Array.isArray(p.rewardHistory) ? p.rewardHistory : [],
    rankPrizes: Array.isArray(p.rankPrizes) ? p.rankPrizes.filter((x): x is string => typeof x === "string") : [],
    events: Array.isArray(p.events) ? p.events : [],
    save: p.save && typeof p.save === "object" ? p.save : null,
  };
}

const union = (a: string[], b: string[]) => [...new Set([...a, ...b])];

/** Scala lokalny i chmurowy postęp tak, żeby nic nie zginęło (unie + maksima). */
export function mergeProgress(local: CloudProgress, cloud: CloudProgress): CloudProgress {
  const peaks: Record<string, number> = { ...cloud.statsAchPeak };
  for (const [k, v] of Object.entries(local.statsAchPeak)) {
    peaks[k] = Math.max(peaks[k] ?? 0, v);
  }
  const seen = new Set<string>();
  const history: RewardHistoryEntry[] = [];
  for (const e of [...local.rewardHistory, ...cloud.rewardHistory]) {
    if (!e || typeof e.id !== "string" || typeof e.ts !== "number") continue;
    const key = `${e.id}:${e.ts}`;
    if (seen.has(key)) continue;
    seen.add(key);
    history.push(e);
  }
  history.sort((a, b) => b.ts - a.ts);
  const evSeen = new Set<string>();
  const events: GameEvent[] = [];
  for (const e of [...cloud.events, ...local.events]) {
    if (!e || typeof e.ts !== "number" || typeof e.type !== "string") continue;
    const key = `${e.type}:${e.ts}:${e.value}`;
    if (evSeen.has(key)) continue;
    evSeen.add(key);
    events.push(e);
  }
  events.sort((a, b) => a.ts - b.ts);
  return {
    statsAch: union(local.statsAch, cloud.statsAch),
    statsAchPeak: peaks,
    challenges: union(local.challenges, cloud.challenges).slice(-200),
    challengeRerolls: { ...cloud.challengeRerolls, ...local.challengeRerolls },
    rewardHistory: history.slice(0, 500),
    rankPrizes: union(local.rankPrizes, cloud.rankPrizes).slice(-60),
    events: events.slice(-2000),
    save: pickSave(local.save, cloud.save).save,
  };
}

/** Zapisuje scalony postęp z powrotem do localStorage i powiadamia panele. */
export function applyLocalProgress(p: CloudProgress) {
  const localSave = readJson<SaveLike | null>(KEYS.save, null);
  if (p.save && p.save !== localSave && pickSave(localSave, p.save).from === "cloud") {
    writeJson(KEYS.save, p.save);
    if (typeof window !== "undefined") window.dispatchEvent(new Event(SAVE_REPLACED_EVENT));
  }
  writeJson(KEYS.statsAch, p.statsAch);
  writeJson(KEYS.statsAchPeak, p.statsAchPeak);
  writeJson(KEYS.challenges, p.challenges);
  writeJson(KEYS.challengeRerolls, p.challengeRerolls);
  writeJson(KEYS.rewardHistory, p.rewardHistory);
  writeJson(KEYS.rankPrizes, p.rankPrizes);
  writeJson(KEYS.events, p.events);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("kaczygang:challenges"));
    window.dispatchEvent(new Event(REWARD_HISTORY_EVENT));
    window.dispatchEvent(new Event("kaczygang:events"));
    window.dispatchEvent(new Event("kaczygang:cloudsync"));
  }
}

// ---- Stan synchronizacji (do UI) ----

export interface SyncState {
  status: "signed-out" | "syncing" | "synced" | "error";
  email: string | null;
  lastSync: number | null;
}

let syncState: SyncState = { status: "signed-out", email: null, lastSync: null };
const listeners = new Set<(s: SyncState) => void>();

export function getSyncState(): SyncState {
  return syncState;
}

export function subscribeSync(listener: (s: SyncState) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function setSyncState(patch: Partial<SyncState>) {
  syncState = { ...syncState, ...patch };
  listeners.forEach((l) => l(syncState));
}

let currentUserId: string | null = null;

/** Pełna synchronizacja po zalogowaniu: pobierz chmurę, scal z lokalem, zapisz obie strony. */
export async function initialCloudSync() {
  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    currentUserId = null;
    setSyncState({ status: "signed-out", email: null });
    return;
  }
  currentUserId = data.user.id;
  setSyncState({ status: "syncing", email: data.user.email ?? null });
  try {
    const remote = await getCloudProgress();
    const merged = mergeProgress(collectLocalProgress(), normalizeProgress(remote?.progress));
    applyLocalProgress(merged);
    await saveCloudProgress({ data: { progress: merged as unknown as Record<string, unknown> } });
    setSyncState({ status: "synced", lastSync: Date.now() });
  } catch {
    setSyncState({ status: "error" });
  }
}

/** Szybki push lokalnego postępu do chmury (co minutę i przy zamykaniu karty). */
export async function pushCloudSync() {
  if (!currentUserId) return;
  try {
    await saveCloudProgress({ data: { progress: collectLocalProgress() as unknown as Record<string, unknown> } });
    setSyncState({ status: "synced", lastSync: Date.now() });
  } catch {
    setSyncState({ status: "error" });
  }
}

export function markSignedOut() {
  currentUserId = null;
  setSyncState({ status: "signed-out", email: null, lastSync: null });
}
