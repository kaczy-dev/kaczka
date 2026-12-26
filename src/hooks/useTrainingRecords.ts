import { useCallback, useEffect, useState } from "react";
import { dailyTraining, weeklyTraining, readTrainingRecords, recordTrainingResult, trainingStoragePrefix, type TrainingResult } from "@/game/trainingRecords";

const memoryRecords = new Map<string, string>();

const deviceStorage = {
  getItem(key: string) {
    const fallback = memoryRecords.get(key);
    if (fallback !== undefined) return fallback;
    try { return window.localStorage.getItem(key); } catch { return null; }
  },
  setItem(key: string, value: string) {
    try {
      window.localStorage.setItem(key, value);
      memoryRecords.delete(key);
    } catch {
      memoryRecords.set(key, value);
    }
  },
};

export function useTrainingRecords() {
  const [records, setRecords] = useState<ReturnType<typeof readTrainingRecords> | null>(null);
  const [daily, setDaily] = useState<ReturnType<typeof dailyTraining> | null>(null);
  const [weekly, setWeekly] = useState<ReturnType<typeof weeklyTraining> | null>(null);
  const refresh = useCallback(() => {
    setRecords(readTrainingRecords(deviceStorage));
    const now = Date.now();
    setDaily(dailyTraining(now));
    setWeekly(weeklyTraining(now));
  }, []);

  useEffect(() => {
    refresh();
    const interval = window.setInterval(refresh, 60_000);
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key.startsWith(trainingStoragePrefix)) refresh();
    };
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", onStorage);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", onStorage);
    };
  }, [refresh]);

  const save = useCallback((result: TrainingResult) => {
    const outcome = recordTrainingResult(deviceStorage, result);
    refresh();
    return outcome;
  }, [refresh]);

  return { records, daily, weekly, save };
}
