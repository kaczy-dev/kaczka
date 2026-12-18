import { todayKey } from "./quests";

export const EXPEDITION_MILESTONES = [
  { rounds: 1, gold: 40, postcard: "dworzec-niebuszewo" },
  { rounds: 3, gold: 80, postcard: "lucznicza" },
  { rounds: 8, gold: 160, postcard: "waly-chrobrego" },
] as const;

export type ExpeditionPostcard = (typeof EXPEDITION_MILESTONES)[number]["postcard"];

export function collectExpeditionPostcards(saved: unknown, rounds: number): ExpeditionPostcard[] {
  const album: unknown[] = Array.isArray(saved) ? saved : [];
  return EXPEDITION_MILESTONES
    .filter(goal => rounds >= goal.rounds || album.includes(goal.postcard))
    .map(goal => goal.postcard);
}

export interface ExpeditionState {
  week: string;
  startRounds: number;
}

export function nextExpeditionMilestone(expedition: ExpeditionState, roundsWon: number) {
  const progress = Math.max(0, roundsWon - expedition.startRounds);
  const goal = EXPEDITION_MILESTONES.find(milestone => progress < milestone.rounds);
  return goal ? { goal, progress, remaining: goal.rounds - progress } : undefined;
}

export function expeditionRoundsLabel(remaining: number) {
  return remaining === 1 ? "1 runda" : `${remaining} ${remaining < 5 ? "rundy" : "rund"}`;
}

export function expeditionWeek(date = new Date()): string {
  const monday = new Date(date);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return todayKey(monday);
}

export function currentExpedition(
  saved: unknown,
  rounds: number,
  week = expeditionWeek(),
): ExpeditionState {
  const candidate = saved as Partial<ExpeditionState> | null | undefined;
  if (
    typeof candidate?.week === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(candidate.week) &&
    candidate.week >= week &&
    typeof candidate.startRounds === "number" &&
    Number.isInteger(candidate.startRounds) &&
    candidate.startRounds >= 0 &&
    candidate.startRounds <= rounds
  ) {
    return { week: candidate.week, startRounds: candidate.startRounds };
  }
  return { week, startRounds: rounds };
}

export function expeditionRewards(rounds: number): number {
  return EXPEDITION_MILESTONES.reduce(
    (gold, goal) => gold + (rounds >= goal.rounds ? goal.gold : 0),
    0,
  );
}
