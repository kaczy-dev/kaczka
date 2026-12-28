import { describe, it, expect } from "vitest";
import { ZONES } from "../game/data";
import { createWeatherSampler, scenes, lightAt, qualityStep, weatherAt } from "./scenes";

it("reuses weather samples until the scene or time window changes", () => {
  const sample = createWeatherSampler();
  const initial = sample("lucznicza", 0);
  expect(sample("lucznicza", 899_999)).toBe(initial);
  const next = sample("lucznicza", 900_000);
  expect(next).not.toBe(initial);
  expect(next).toEqual(weatherAt("lucznicza", 900_000));
  const pub = sample("pub-klatka-43", 900_000);
  expect(pub).not.toBe(next);
  expect(pub).toEqual(weatherAt("pub-klatka-43", 900_000));
  expect(sample("pub-klatka-43", 0)).toEqual(weatherAt("pub-klatka-43", 0));
});

describe("Szczecin graphics", () => {
  it("covers every arena with a distinct scene and portraits", () => {
    expect(Object.keys(scenes).sort()).toEqual(ZONES.map((z) => z.landmark).sort());
    const portraits = ZONES.flatMap((z) => z.mobs.map((m) => m.variant ?? m.art));
    expect(new Set(portraits).size).toBe(20);
  });
  it("keeps local lighting boundaries and weather stable", () => {
    expect([4, 5, 7, 17, 19, 21].map(lightAt)).toEqual([
      "night",
      "dawn",
      "day",
      "golden",
      "twilight",
      "night",
    ]);
    expect(weatherAt("lucznicza", 1)).toEqual(weatherAt("lucznicza", 899999));
    for (let n = 0; n < 40; n++) expect(weatherAt("pub-klatka-43", n * 900000).storm).toBe(false);
  });
  it("changes quality gradually and stays inside the automatic range", () => {
    expect([
      qualityStep(2, 32),
      qualityStep(1, 21),
      qualityStep(1, 16),
      qualityStep(0, 40),
      qualityStep(2, 15),
    ]).toEqual([1, 1, 2, 0, 2]);
  });
});
