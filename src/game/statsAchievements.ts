// Osiągnięcia oparte na lokalnych statystykach zdarzeń (prestiże, legendarne dropy, czas gry).
// Postęp liczony z `src/game/events.ts`; odebrane nagrody trzymamy w localStorage.

import { dayKey, type GameEvent } from "./events";

export interface StatsMetrics {
  /** Liczba odrodzeń (prestiży) w historii zdarzeń. */
  prestiges: number;
  /** Liczba legendarnych dropów. */
  legendaries: number;
  /** Liczba różnych dni, w których padł legendarny drop. */
  legendaryDays: number;
  /** Łączny czas gry w sekundach. */
  seconds: number;
  /** Liczba dni z jakąkolwiek sesją gry. */
  playDays: number;
  /** Najdłuższa seria kolejnych dni z sesją. */
  streak: number;
}

export function computeMetrics(events: GameEvent[]): StatsMetrics {
  const legDays = new Set<string>();
  const playDays = new Set<string>();
  let prestiges = 0;
  let legendaries = 0;
  let seconds = 0;

  for (const e of events) {
    const day = dayKey(e.ts);
    if (e.type === "prestige") prestiges++;
    else if (e.type === "drop_legendary") {
      legendaries++;
      legDays.add(day);
    } else if (e.type === "session_length") {
      seconds += e.value;
      playDays.add(day);
    }
  }

  const sorted = [...playDays].sort();
  let streak = 0;
  let run = 0;
  let prev: number | null = null;
  for (const d of sorted) {
    const t = new Date(d + "T12:00:00").getTime();
    run = prev !== null && Math.round((t - prev) / 86_400_000) === 1 ? run + 1 : 1;
    streak = Math.max(streak, run);
    prev = t;
  }

  return {
    prestiges,
    legendaries,
    legendaryDays: legDays.size,
    seconds,
    playDays: playDays.size,
    streak,
  };
}

export type StatsMetricKey = "prestiges" | "legendaries" | "legendaryDays" | "hours" | "playDays" | "streak";

export interface StatsAchievement {
  id: string;
  icon: string;
  title: string;
  desc: string;
  metric: StatsMetricKey;
  goal: number;
  rewardGold: number;
  rewardXp: number;
}

export const STATS_ACHIEVEMENTS: StatsAchievement[] = [
  { id: "sa_prestige_1",  icon: "🥚", title: "Nowy Początek",     desc: "Odrodź się 1 raz.",                       metric: "prestiges",    goal: 1,  rewardGold: 250,  rewardXp: 60 },
  { id: "sa_prestige_5",  icon: "🐣", title: "Cykl Życia",        desc: "Odrodź się 5 razy.",                      metric: "prestiges",    goal: 5,  rewardGold: 1200, rewardXp: 260 },
  { id: "sa_prestige_15", icon: "🌠", title: "Wieczny Powrót",    desc: "Odrodź się 15 razy.",                     metric: "prestiges",    goal: 15, rewardGold: 4000, rewardXp: 800 },
  { id: "sa_leg_1",       icon: "🦆", title: "Pierwsze Piórko",   desc: "Zdobądź 1 legendarny przedmiot.",         metric: "legendaries",  goal: 1,  rewardGold: 300,  rewardXp: 80 },
  { id: "sa_leg_10",      icon: "✨", title: "Kolekcjoner Legend", desc: "Zdobądź 10 legendarnych przedmiotów.",   metric: "legendaries",  goal: 10, rewardGold: 2000, rewardXp: 420 },
  { id: "sa_legdays_3",   icon: "📅", title: "Szczęśliwe Dni",    desc: "Legendarny drop w 3 różnych dniach.",     metric: "legendaryDays", goal: 3, rewardGold: 900,  rewardXp: 200 },
  { id: "sa_legdays_7",   icon: "🍀", title: "Tydzień Fortuny",   desc: "Legendarny drop w 7 różnych dniach.",     metric: "legendaryDays", goal: 7, rewardGold: 2600, rewardXp: 520 },
  { id: "sa_time_1h",     icon: "⏱", title: "Godzina na Bagnach", desc: "Zagraj łącznie 1 godzinę.",              metric: "hours",        goal: 1,  rewardGold: 400,  rewardXp: 100 },
  { id: "sa_time_5h",     icon: "🕰", title: "Bagienny Bywalec",  desc: "Zagraj łącznie 5 godzin.",                metric: "hours",        goal: 5,  rewardGold: 1800, rewardXp: 380 },
  { id: "sa_time_20h",    icon: "🏕", title: "Mieszkaniec Moczar", desc: "Zagraj łącznie 20 godzin.",              metric: "hours",        goal: 20, rewardGold: 6000, rewardXp: 1200 },
  { id: "sa_days_3",      icon: "🗓", title: "Regularny Kwak",    desc: "Zagraj w 3 różnych dniach.",              metric: "playDays",     goal: 3,  rewardGold: 500,  rewardXp: 120 },
  { id: "sa_streak_3",    icon: "🔥", title: "Seria 3 Dni",       desc: "Zagraj 3 dni z rzędu.",                   metric: "streak",       goal: 3,  rewardGold: 800,  rewardXp: 180 },
  { id: "sa_streak_7",    icon: "🌟", title: "Seria 7 Dni",       desc: "Zagraj 7 dni z rzędu.",                   metric: "streak",       goal: 7,  rewardGold: 3000, rewardXp: 600 },
];

export function progressOf(a: StatsAchievement, m: StatsMetrics): number {
  if (a.metric === "hours") return m.seconds / 3600;
  return m[a.metric];
}

export function isComplete(a: StatsAchievement, m: StatsMetrics): boolean {
  return progressOf(a, m) >= a.goal;
}

const CLAIM_KEY = "kaczygang.statsAch.v1";

export function loadClaimed(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = JSON.parse(localStorage.getItem(CLAIM_KEY) ?? "[]");
    return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function saveClaimed(ids: string[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(CLAIM_KEY, JSON.stringify([...new Set(ids)]));
  } catch {
    /* brak miejsca — pomijamy */
  }
  window.dispatchEvent(new Event("kaczygang:statsAch"));
}

// ——— Trwały postęp (peak) ———
// Zdarzenia mają 30-dniową retencję, więc dodatkowo utrwalamy najwyższe
// osiągnięte wartości metryk, aby postęp nie znikał między sesjami.
const PEAK_KEY = "kaczygang.statsAchPeak.v1";

const EMPTY_METRICS: StatsMetrics = {
  prestiges: 0,
  legendaries: 0,
  legendaryDays: 0,
  seconds: 0,
  playDays: 0,
  streak: 0,
};

export function loadPeakMetrics(): StatsMetrics {
  if (typeof window === "undefined") return { ...EMPTY_METRICS };
  try {
    const raw = JSON.parse(localStorage.getItem(PEAK_KEY) ?? "{}");
    if (!raw || typeof raw !== "object") return { ...EMPTY_METRICS };
    const out = { ...EMPTY_METRICS };
    for (const k of Object.keys(EMPTY_METRICS) as (keyof StatsMetrics)[]) {
      const v = (raw as Record<string, unknown>)[k];
      if (typeof v === "number" && Number.isFinite(v) && v > 0) out[k] = v;
    }
    return out;
  } catch {
    return { ...EMPTY_METRICS };
  }
}

/** Łączy metryki, biorąc maksimum z każdej wartości. */
export function mergeMetrics(a: StatsMetrics, b: StatsMetrics): StatsMetrics {
  const out = { ...EMPTY_METRICS };
  for (const k of Object.keys(EMPTY_METRICS) as (keyof StatsMetrics)[]) {
    out[k] = Math.max(a[k], b[k]);
  }
  return out;
}

/** Zapisuje i zwraca trwały (nigdy nie malejący) stan metryk. */
export function persistPeakMetrics(current: StatsMetrics): StatsMetrics {
  const merged = mergeMetrics(loadPeakMetrics(), current);
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(PEAK_KEY, JSON.stringify(merged));
    } catch {
      /* brak miejsca — pomijamy */
    }
  }
  return merged;
}

