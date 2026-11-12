import { describe, expect, it } from "vitest";
import { filterShots, shotFilename, type Shot } from "../gallery";
const now = new Date(2026, 10, 12, 18, 0).getTime();
const day = 86_400_000;
const mk = (id: string, ago: number, level: number): Shot => ({ id, src: "", caption: "", ts: now - ago, level });
const shots = [mk("a", 1000, 5), mk("b", 3 * day, 12), mk("c", 20 * day, 30), mk("d", 60 * day, 50)];
describe("gallery filters", () => {
  it("filters by last 7 days", () => expect(filterShots(shots, "7d", null, null, now).map((s) => s.id)).toEqual(["a", "b"]));
  it("filters by last 30 days", () => expect(filterShots(shots, "30d", null, null, now).map((s) => s.id)).toEqual(["a", "b", "c"]));
  it("filters by level range", () => expect(filterShots(shots, "all", 10, 30, now).map((s) => s.id)).toEqual(["b", "c"]));
  it("combines date and level", () => expect(filterShots(shots, "7d", 10, null, now).map((s) => s.id)).toEqual(["b"]));
  it("names downloads with level and date", () => expect(shotFilename(mk("x", 0, 7))).toBe("kaczygang-lvl7-2026-11-12-1800.jpg"));
});
