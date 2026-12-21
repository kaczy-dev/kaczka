import { describe, expect, it } from "vitest";
import { dailyTraining, readTrainingRecords, recordTrainingResult, weeklyTraining } from "../trainingRecords";

function createStorage() {
  const data = new Map<string, string>([["kaczygang.save.v1", "campaign"]]);
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
  };
}

describe("lokalne rekordy treningu", () => {
  it("zachowuje tylko najlepszy czas osobno dla każdej areny", () => {
    const storage = createStorage();
    const win = { zoneId: 0, startedAt: 1000, finishedAt: 2500, boostedWaves: 0 };
    expect(recordTrainingResult(storage, win).newBest).toBe(true);
    expect(recordTrainingResult(storage, win).newBest).toBe(false);
    expect(recordTrainingResult(storage, { ...win, finishedAt: 3000 }).newBest).toBe(false);
    expect(recordTrainingResult(storage, { ...win, zoneId: 1, finishedAt: 3000 }).newBest).toBe(true);
    expect(recordTrainingResult(storage, { ...win, finishedAt: 2300 }).newBest).toBe(true);
    expect(readTrainingRecords(storage).best.slice(0, 3)).toEqual([1300, 2000, null]);
    expect(storage.getItem("kaczygang.save.v1")).toBe("campaign");
  });

  it("wymaga właściwego bossa i wzmocnionej Fali do jednorazowego zaliczenia dnia", () => {
    const now = new Date(2026, 11, 16, 15).getTime();
    const daily = dailyTraining(now);
    const tomorrow = dailyTraining(new Date(2026, 11, 17, 15).getTime());
    const storage = createStorage();
    const win = { zoneId: daily.zone.id, startedAt: now - 1000, finishedAt: now, boostedWaves: 1 };
    expect(tomorrow.zone.id).not.toBe(daily.zone.id);
    expect(recordTrainingResult(storage, { ...win, boostedWaves: 0 }).newDaily).toBe(false);
    expect(recordTrainingResult(storage, { ...win, zoneId: tomorrow.zone.id }).newDaily).toBe(false);
    expect(recordTrainingResult(storage, win).newDaily).toBe(true);
    expect(recordTrainingResult(storage, win).newDaily).toBe(false);
    expect(readTrainingRecords(storage).dailyCompleted).toBe(daily.day);
  });

  it("pomija wadliwy rekord i odrzuca czas po cofnięciu zegara", () => {
    const storage = createStorage();
    storage.setItem("kaczygang.training.best.0", "NaN");
    expect(readTrainingRecords(storage).best[0]).toBeNull();
    expect(recordTrainingResult(storage, {
      zoneId: 0, startedAt: 2000, finishedAt: 1000, boostedWaves: 0,
    }).newBest).toBe(false);
  });
});

it("zachowuje najwyższy medal i nadaje brąz za wcześniejsze rekordy", () => {
  const storage = createStorage();
  storage.setItem("kaczygang.training.best.0", "800");
  expect(readTrainingRecords(storage).medals[0]).toBe("Brąz");
  const win = { zoneId: 0, startedAt: 1000, finishedAt: 2500, boostedWaves: 1 };
  expect(recordTrainingResult(storage, win).newMedal).toBe(true);
  expect(readTrainingRecords(storage).medals[0]).toBe("Srebro");
  expect(recordTrainingResult(storage, { ...win, perfectCounters: 1 }).newMedal).toBe(true);
  expect(recordTrainingResult(storage, { ...win, boostedWaves: 0 }).newMedal).toBe(false);
  expect(readTrainingRecords(storage).medals[0]).toBe("Złoto");
  expect(readTrainingRecords(storage).best[0]).toBe(800);
});

it("zalicza wyzwanie tylko raz w tygodniu i tylko za złoto na właściwej arenie", () => {
  const monday = new Date(2026, 11, 14, 12).getTime();
  const sunday = new Date(2026, 11, 20, 12).getTime();
  const nextMonday = new Date(2026, 11, 21, 12).getTime();
  const week = weeklyTraining(monday);
  const nextWeek = weeklyTraining(nextMonday);
  expect(weeklyTraining(sunday)).toEqual(week);
  expect(nextWeek.zone.id).not.toBe(week.zone.id);
  const storage = createStorage();
  const win = { zoneId: week.zone.id, startedAt: monday - 1000, finishedAt: monday, boostedWaves: 1 };
  expect(recordTrainingResult(storage, win).newWeekly).toBe(false);
  const gold = { ...win, perfectCounters: 1 };
  expect(recordTrainingResult(storage, { ...gold, zoneId: nextWeek.zone.id }).newWeekly).toBe(false);
  expect(recordTrainingResult(storage, gold).newWeekly).toBe(true);
  expect(recordTrainingResult(storage, { ...gold, finishedAt: sunday }).newWeekly).toBe(false);
  expect(recordTrainingResult(storage, { ...gold, zoneId: nextWeek.zone.id, finishedAt: nextMonday }).newWeekly).toBe(true);
  expect(readTrainingRecords(storage).weeklyCompleted).toBe(nextWeek.week);
});
