// Sezonowe i tygodniowe wyzwania statystyczne.
// Cele liczymy z lokalnych zdarzeń (`events.ts`) w oknie danego okresu,
// a odebrane nagrody trzymamy w localStorage pod kluczem okresu.

import { dayKey, type GameEvent } from "./events";

export type ChallengeMetric = "legendaries" | "legendaryDays" | "prestiges" | "hours" | "playDays";

export interface ChallengeDef {
  id: string;
  icon: string;
  title: string;
  desc: (goal: number) => string;
  metric: ChallengeMetric;
  /** Cel tygodniowy / sezonowy. */
  weekGoal: number;
  seasonGoal: number;
  rewardGold: number;
  rewardXp: number;
}

export const CHALLENGE_POOL: ChallengeDef[] = [
  {
    id: "ch_leg",
    icon: "✨",
    title: "Łowca Legend",
    desc: (g) => `Zdobądź ${g} legendarnych przedmiotów.`,
    metric: "legendaries",
    weekGoal: 3,
    seasonGoal: 12,
    rewardGold: 1200,
    rewardXp: 260,
  },
  {
    id: "ch_legdays",
    icon: "🍀",
    title: "Szczęśliwe Dni",
    desc: (g) => `Legendarny drop w ${g} różnych dniach.`,
    metric: "legendaryDays",
    weekGoal: 3,
    seasonGoal: 10,
    rewardGold: 1500,
    rewardXp: 320,
  },
  {
    id: "ch_prestige",
    icon: "🥚",
    title: "Cykl Odrodzeń",
    desc: (g) => `Odrodź się ${g} razy.`,
    metric: "prestiges",
    weekGoal: 2,
    seasonGoal: 8,
    rewardGold: 1800,
    rewardXp: 380,
  },
  {
    id: "ch_hours",
    icon: "⏱",
    title: "Bagienny Maraton",
    desc: (g) => `Zagraj łącznie ${g}h.`,
    metric: "hours",
    weekGoal: 3,
    seasonGoal: 12,
    rewardGold: 1000,
    rewardXp: 220,
  },
  {
    id: "ch_days",
    icon: "🗓",
    title: "Regularny Kwak",
    desc: (g) => `Zagraj w ${g} różnych dniach.`,
    metric: "playDays",
    weekGoal: 4,
    seasonGoal: 15,
    rewardGold: 1400,
    rewardXp: 300,
  },
];

export type ChallengeScope = "week" | "season";

export interface ChallengePeriod {
  scope: ChallengeScope;
  /** Stabilny klucz okresu, np. "2026-W35" lub "2026-S3". */
  key: string;
  label: string;
  start: number;
  end: number;
}

function startOfWeek(now: number): Date {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  const dow = (d.getDay() + 6) % 7; // poniedziałek = 0
  d.setDate(d.getDate() - dow);
  return d;
}

function isoWeek(d: Date): { year: number; week: number } {
  const t = new Date(d.getTime());
  t.setHours(0, 0, 0, 0);
  t.setDate(t.getDate() + 3 - ((t.getDay() + 6) % 7));
  const week1 = new Date(t.getFullYear(), 0, 4);
  const week =
    1 + Math.round(((t.getTime() - week1.getTime()) / 86_400_000 - 3 + ((week1.getDay() + 6) % 7)) / 7);
  return { year: t.getFullYear(), week };
}

function fmtDate(ts: number): string {
  const d = new Date(ts);
  return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/** Bieżący tydzień (pon–niedz) oraz sezon (blok 4 tygodni). */
export function currentPeriods(now = Date.now()): ChallengePeriod[] {
  const ws = startOfWeek(now);
  const we = ws.getTime() + 7 * 86_400_000 - 1;
  const { year, week } = isoWeek(ws);

  // Sezon = blok 4 kolejnych tygodni ISO w roku.
  const seasonIndex = Math.floor((week - 1) / 4) + 1;
  const seasonStartWeek = (seasonIndex - 1) * 4 + 1;
  const seasonStart = new Date(ws.getTime() - (week - seasonStartWeek) * 7 * 86_400_000);
  const seasonEnd = seasonStart.getTime() + 4 * 7 * 86_400_000 - 1;

  return [
    {
      scope: "week",
      key: `${year}-W${String(week).padStart(2, "0")}`,
      label: `Tydzień ${week} (${fmtDate(ws.getTime())}–${fmtDate(we)})`,
      start: ws.getTime(),
      end: we,
    },
    {
      scope: "season",
      key: `${year}-S${seasonIndex}`,
      label: `Sezon ${seasonIndex} (${fmtDate(seasonStart.getTime())}–${fmtDate(seasonEnd)})`,
      start: seasonStart.getTime(),
      end: seasonEnd,
    },
  ];
}

/** Prosty deterministyczny hash klucza okresu. */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export interface ActiveChallenge {
  uid: string;
  def: ChallengeDef;
  goal: number;
  period: ChallengePeriod;
  rewardGold: number;
  rewardXp: number;
}

/** Wybiera wyzwania dla okresu: 3 tygodniowe, wszystkie sezonowe skalowane. */
export function challengesFor(period: ChallengePeriod, rerolls: RerollMap = loadRerolls()): ActiveChallenge[] {
  const mult = period.scope === "season" ? 2 : 1;
  let defs =
    period.scope === "season"
      ? CHALLENGE_POOL
      : rotate(CHALLENGE_POOL, hash(period.key) % CHALLENGE_POOL.length).slice(0, 3);
  const swap = rerolls[period.key];
  if (swap) {
    const to = CHALLENGE_POOL.find((d) => d.id === swap.to);
    if (to) defs = defs.map((d) => (d.id === swap.from ? to : d));
  }
  const goalMult = period.scope === "season" && swap?.from === "__goal" ? 1 : 1;
  void goalMult;

  return defs.map((def) => ({
    uid: `${period.key}:${def.id}`,
    def,
    goal: period.scope === "season" ? def.seasonGoal : def.weekGoal,
    period,
    rewardGold: def.rewardGold * mult,
    rewardXp: def.rewardXp * mult,
  }));
}

function rotate<T>(arr: T[], n: number): T[] {
  return [...arr.slice(n), ...arr.slice(0, n)];
}

export type PeriodMetrics = Record<ChallengeMetric, number>;

const EMPTY: PeriodMetrics = { legendaries: 0, legendaryDays: 0, prestiges: 0, hours: 0, playDays: 0 };

/** Liczy metryki tylko dla zdarzeń w oknie okresu. */
export function metricsForPeriod(events: GameEvent[], period: ChallengePeriod): PeriodMetrics {
  const out: PeriodMetrics = { ...EMPTY };
  const legDays = new Set<string>();
  const playDays = new Set<string>();
  let seconds = 0;

  for (const e of events) {
    if (e.ts < period.start || e.ts > period.end) continue;
    const day = dayKey(e.ts);
    if (e.type === "prestige") out.prestiges++;
    else if (e.type === "drop_legendary") {
      out.legendaries++;
      legDays.add(day);
    } else if (e.type === "session_length") {
      seconds += e.value;
      playDays.add(day);
    }
  }

  out.legendaryDays = legDays.size;
  out.playDays = playDays.size;
  out.hours = seconds / 3600;
  return out;
}

export function progressOf(ch: ActiveChallenge, m: PeriodMetrics): number {
  return m[ch.def.metric];
}

export function isComplete(ch: ActiveChallenge, m: PeriodMetrics): boolean {
  return progressOf(ch, m) >= ch.goal;
}

// ——— Odebrane nagrody (per okres) ———
const CLAIM_KEY = "kaczygang.challenges.v1";
export const CHALLENGES_EVENT = "kaczygang:challenges";

export function loadClaimedChallenges(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = JSON.parse(localStorage.getItem(CLAIM_KEY) ?? "[]");
    return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function saveClaimedChallenges(ids: string[]) {
  if (typeof window === "undefined") return;
  try {
    // trzymamy tylko ostatnie 200 wpisów, starsze okresy nie są już potrzebne
    localStorage.setItem(CLAIM_KEY, JSON.stringify([...new Set(ids)].slice(-200)));
  } catch {
    /* brak miejsca — pomijamy */
  }
  window.dispatchEvent(new Event(CHALLENGES_EVENT));
}

/** Czas pozostały do końca okresu w formacie "3d 4h" / "5h 12m". */
export function timeLeft(period: ChallengePeriod, now = Date.now()): string {
  const ms = Math.max(0, period.end - now);
  const d = Math.floor(ms / 86_400_000);
  const h = Math.floor((ms % 86_400_000) / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

// ——— Zmiana (przetasowanie) jednego wyzwania tygodniowego ———
export interface RerollSwap { from: string; to: string }
export type RerollMap = Record<string, RerollSwap>;
const REROLL_KEY = "kaczygang.challengeRerolls.v1";
export const REROLL_COST = 500;

export function loadRerolls(): RerollMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = JSON.parse(localStorage.getItem(REROLL_KEY) ?? "{}");
    return raw && typeof raw === "object" ? (raw as RerollMap) : {};
  } catch {
    return {};
  }
}

/** Zamienia wyzwanie na pierwsze nieaktywne z puli. Jedna zmiana na okres. */
export function rerollChallenge(period: ChallengePeriod, fromId: string, toId: string) {
  const map = loadRerolls();
  map[period.key] = { from: fromId, to: toId };
  const keys = Object.keys(map).slice(-20);
  const trimmed: RerollMap = {};
  for (const k of keys) trimmed[k] = map[k];
  try {
    localStorage.setItem(REROLL_KEY, JSON.stringify(trimmed));
  } catch {
    /* pomijamy */
  }
  window.dispatchEvent(new Event(CHALLENGES_EVENT));
}

export function rerollOptions(period: ChallengePeriod, active: ActiveChallenge[]): ChallengeDef[] {
  const ids = new Set(active.map((a) => a.def.id));
  return CHALLENGE_POOL.filter((d) => !ids.has(d.id));
}
