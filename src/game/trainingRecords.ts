import { ZONES } from "./data";
import { todayKey } from "./quests";

export const trainingStoragePrefix = "kaczygang.training.";
const recordPrefix = trainingStoragePrefix + "best.";
const dailyKey = trainingStoragePrefix + "daily";
const msPerDay = 86_400_000;

export function dailyTraining(now: number) {
  const date = new Date(now);
  const day = todayKey(date);
  const dayIndex = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / msPerDay;
  const index = ((dayIndex % ZONES.length) + ZONES.length) % ZONES.length;
  return { day, zone: ZONES[index] };
}

export interface TrainingResult {
  zoneId: number;
  startedAt: number;
  finishedAt: number;
  boostedWaves: number;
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
  return { best, dailyCompleted: storage.getItem(dailyKey) };
}

export function recordTrainingResult(storage: TrainingStorage, result: TrainingResult) {
  const duration = trainingDuration(result.startedAt, result.finishedAt);
  if (!Number.isSafeInteger(duration) || result.finishedAt < result.startedAt ||
    !ZONES.some(zone => zone.id === result.zoneId)) {
    return { newBest: false, newDaily: false };
  }
  const { best, dailyCompleted } = readTrainingRecords(storage);
  const previous = best[result.zoneId];
  const newBest = previous == null || duration < previous;
  if (newBest) storage.setItem(recordPrefix + result.zoneId, String(duration));

  const daily = dailyTraining(result.finishedAt);
  const newDaily = result.zoneId === daily.zone.id && result.boostedWaves > 0 &&
    dailyCompleted !== daily.day;
  if (newDaily) storage.setItem(dailyKey, daily.day);
  return { newBest, newDaily };
}
