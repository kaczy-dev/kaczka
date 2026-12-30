// Dzienne misje: losowane deterministycznie na podstawie daty (ten sam dzień = te same cele).
import type { LifetimeTotals } from "./useGameState";

export type QuestMetric =
  | "clicks"
  | "kills"
  | "bossKills"
  | "goldEarned"
  | "critHits"
  | "drops"
  | "skillCasts"
  | "upgrades"
  | "dmgDealt"
  | "roundsWon"
  | "furyWaves";

export interface QuestTemplate {
  metric: QuestMetric;
  icon: string;
  label: (target: number) => string;
  /** Bazowy cel; skalowany przez poziom gracza. */
  base: number;
  /** Mnożnik nagrody względem trudności. */
  reward: number;
  minLevel?: number;
  maxTarget?: number;
}

export const QUEST_TEMPLATES: QuestTemplate[] = [
  { metric: "clicks",     icon: "👆", base: 150, reward: 1.0, label: (t) => `Kliknij ${t}× w moby` },
  { metric: "kills",      icon: "⚔️", base: 30,  reward: 1.2, label: (t) => `Ubij ${t} mobów` },
  { metric: "bossKills",  icon: "👑", base: 3,   reward: 2.0, label: (t) => `Pokonaj ${t} bossów` },
  { metric: "goldEarned", icon: "🪙", base: 600, reward: 0.9, label: (t) => `Zdobądź ${t} złota` },
  { metric: "critHits",   icon: "💥", base: 25,  reward: 1.3, label: (t) => `Wyprowadź ${t} trafień krytycznych` },
  { metric: "drops",      icon: "🎁", base: 8,   reward: 1.5, label: (t) => `Zdobądź ${t} dropów` },
  { metric: "skillCasts", icon: "✨", base: 6,   reward: 1.4, label: (t) => `Użyj ${t}× umiejętności` },
  { metric: "furyWaves", icon: "🌊", base: 2, reward: 1.6, minLevel: 5, maxTarget: 3, label: (t) => `Użyj ${t}× Złotej Fali podczas Furii` },
  { metric: "upgrades",   icon: "🔨", base: 4,   reward: 1.4, label: (t) => `Ulepsz ekwipunek ${t}×` },
  { metric: "dmgDealt", icon: "🎯", base: 175, reward: 1.2, label: (t) => `Zadaj ${t.toLocaleString("pl-PL")} obrażeń` },
];

const dailyChallenge: QuestTemplate = {
  metric: "roundsWon", icon: "🏁", base: 1, reward: 2,
  label: () => "Wygraj rundę w kampanii",
};

const rotatingQuestsPerDay = 3;
export const QUESTS_PER_DAY = rotatingQuestsPerDay + 1;

export interface DailyQuest {
  id: string;
  metric: QuestMetric;
  target: number;
  rewardGold: number;
  rewardXp: number;
  claimed: boolean;
}

export interface DailyState {
  /** Dzień w formacie YYYY-MM-DD (czas lokalny). */
  day: string;
  quests: DailyQuest[];
  /** Snapshot liczników w momencie rozpoczęcia dnia — progres = totals - baseline. */
  baseline: Partial<LifetimeTotals> & Partial<Record<QuestMetric, number>>;
  /** Liczba dni z rzędu z ukończonymi wszystkimi misjami. */
  streak: number;
  /** Ostatni dzień, w którym zaliczono pełny set (do liczenia serii). */
  lastCompletedDay: string | null;
}

export function todayKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Losuje zestaw misji na dany dzień. Deterministyczne dla (day, level). */
export function rollDailyQuests(day: string, level: number): DailyQuest[] {
  const rnd = mulberry32(hashString(`${day}|${Math.max(1, level)}`));
  const pool = QUEST_TEMPLATES.filter(template => level >= (template.minLevel ?? 1));
  const picked: DailyQuest[] = [];
  const lvlScale = 1 + Math.max(0, level - 1) * 0.12;

  for (let i = 0; i < rotatingQuestsPerDay && pool.length > 0; i++) {
    const idx = Math.floor(rnd() * pool.length);
    const tpl = pool.splice(idx, 1)[0];
    const variance = 0.85 + rnd() * 0.45; // 0.85 – 1.30
    const target = Math.min(tpl.maxTarget ?? Infinity, Math.max(1, Math.round(tpl.base * lvlScale * variance)));
    const difficulty = target / tpl.base;
    picked.push({
      id: `${day}-${tpl.metric}`,
      metric: tpl.metric,
      target,
      rewardGold: Math.max(25, Math.round(70 * tpl.reward * difficulty * lvlScale)),
      rewardXp: Math.max(10, Math.round(30 * tpl.reward * difficulty * lvlScale)),
      claimed: false,
    });
  }
  picked.push({
    id: `${day}-${dailyChallenge.metric}`,
    metric: dailyChallenge.metric,
    target: dailyChallenge.base,
    rewardGold: Math.round(70 * dailyChallenge.reward * lvlScale),
    rewardXp: Math.round(30 * dailyChallenge.reward * lvlScale),
    claimed: false,
  });
  return picked;
}

export function templateFor(metric: QuestMetric): QuestTemplate {
  if (metric === dailyChallenge.metric) return dailyChallenge;
  return QUEST_TEMPLATES.find((t) => t.metric === metric)!;
}

export function emptyDaily(level = 1, day = todayKey()): DailyState {
  return { day, quests: rollDailyQuests(day, level), baseline: {}, streak: 0, lastCompletedDay: null };
}

/** Aktualny progres misji na podstawie liczników lifetime i baseline dnia. */
export function questProgress(q: DailyQuest, totals: Record<string, number>, baseline: Record<string, number>): number {
  const cur = totals[q.metric] ?? 0;
  const base = baseline[q.metric] ?? 0;
  return Math.max(0, cur - base);
}

export function isQuestComplete(q: DailyQuest, totals: Record<string, number>, baseline: Record<string, number>): boolean {
  return questProgress(q, totals, baseline) >= q.target;
}

export function questPct(q: DailyQuest, totals: Record<string, number>, baseline: Record<string, number>): number {
  return Math.min(100, Math.floor((questProgress(q, totals, baseline) / q.target) * 100));
}

export function prioritizeDailyQuests(
  quests: readonly DailyQuest[],
  totals: Record<string, number>,
  baseline: Record<string, number>,
) {
  const ready: DailyQuest[] = [];
  const active: DailyQuest[] = [];
  const claimed: DailyQuest[] = [];
  for (const quest of quests) {
    if (quest.claimed) claimed.push(quest);
    else if (isQuestComplete(quest, totals, baseline)) ready.push(quest);
    else active.push(quest);
  }
  const next = active.reduce<DailyQuest | undefined>((closest, quest) => {
    if (!closest || questProgress(quest, totals, baseline) / quest.target >
      questProgress(closest, totals, baseline) / closest.target) return quest;
    return closest;
  }, undefined);
  return { ready, active, claimed, next };
}

/** Czy poprzedni dzień = wczoraj względem podanego (do serii). */
export function isYesterday(prev: string | null, current: string): boolean {
  if (!prev) return false;
  const d = new Date(`${current}T00:00:00`);
  d.setDate(d.getDate() - 1);
  return todayKey(d) === prev;
}
