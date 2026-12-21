import { ZONES } from "./data";
import { todayKey } from "./quests";

export const trainingStoragePrefix = "kaczygang.training.";
const recordPrefix = trainingStoragePrefix + "best.";
const medalPrefix = trainingStoragePrefix + "medal.";
const dailyKey = trainingStoragePrefix + "daily";
const weeklyKey = trainingStoragePrefix + "weekly";
const msPerDay = 86_400_000;

export function dailyTraining(now: number) {
  const date = new Date(now);
  const day = todayKey(date);
  const dayIndex = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / msPerDay;
  const index = ((dayIndex % ZONES.length) + ZONES.length) % ZONES.length;
  return { day, zone: ZONES[index] };
}

export function weeklyTraining(now: number) {
  const monday = new Date(now);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const dayIndex = Date.UTC(monday.getFullYear(), monday.getMonth(), monday.getDate()) / msPerDay;
  const weekIndex = Math.floor(dayIndex / 7);
  const index = ((weekIndex % ZONES.length) + ZONES.length) % ZONES.length;
  return { week: todayKey(monday), zone: ZONES[index] };
}

export interface TrainingResult {
  zoneId: number;
  startedAt: number;
  finishedAt: number;
  boostedWaves: number;
  perfectCounters?: number;
}

export const trainingMedals = ["Brąz", "Srebro", "Złoto"] as const;
export type TrainingMedal = typeof trainingMedals[number];

export function trainingMedal(result: Pick<TrainingResult, "boostedWaves" | "perfectCounters">): TrainingMedal {
  return trainingMedals[Number(result.boostedWaves > 0) + Number((result.perfectCounters ?? 0) > 0)];
}

export function trainingDuration(startedAt: number, finishedAt: number) {
  return Math.max(0, finishedAt - startedAt);
}

export function trainingTime(milliseconds: number) {
  return (milliseconds / 1000).toLocaleString("pl-PL", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }) + " s";
}

type TrainingStorage = Pick<Storage, "getItem" | "setItem">;

export function readTrainingRecords(storage: Pick<TrainingStorage, "getItem">) {
  const best = ZONES.map(zone => {
    const raw = storage.getItem(recordPrefix + zone.id);
    if (raw === null || !/^\d+$/.test(raw)) return null;
    const value = Number(raw);
    return Number.isSafeInteger(value) ? value : null;
  });
  const medals = ZONES.map((zone, index) =>
    trainingMedals.find(medal => medal === storage.getItem(medalPrefix + zone.id)) ??
    (best[index] == null ? null : trainingMedals[0]),
  );
  return { best, medals, dailyCompleted: storage.getItem(dailyKey), weeklyCompleted: storage.getItem(weeklyKey) };
}

export function recordTrainingResult(storage: TrainingStorage, result: TrainingResult) {
  const duration = trainingDuration(result.startedAt, result.finishedAt);
  if (!Number.isSafeInteger(duration) || result.finishedAt < result.startedAt ||
    !ZONES.some(zone => zone.id === result.zoneId)) {
    return { newBest: false, newDaily: false, newMedal: false, newWeekly: false };
  }
  const { best, medals, dailyCompleted, weeklyCompleted } = readTrainingRecords(storage);
  const previous = best[result.zoneId];
  const newBest = previous == null || duration < previous;
  if (newBest) storage.setItem(recordPrefix + result.zoneId, String(duration));

  const medal = trainingMedal(result);
  const previousMedal = medals[result.zoneId];
  const newMedal = previousMedal == null || trainingMedals.indexOf(medal) > trainingMedals.indexOf(previousMedal);
  if (newMedal) storage.setItem(medalPrefix + result.zoneId, medal);

  const daily = dailyTraining(result.finishedAt);
  const newDaily = result.zoneId === daily.zone.id && result.boostedWaves > 0 &&
    dailyCompleted !== daily.day;
  if (newDaily) storage.setItem(dailyKey, daily.day);
  const weekly = weeklyTraining(result.finishedAt);
  const newWeekly = result.zoneId === weekly.zone.id && medal === "Złoto" && weeklyCompleted !== weekly.week;
  if (newWeekly) storage.setItem(weeklyKey, weekly.week);
  return { newBest, newDaily, newMedal, newWeekly };
}
