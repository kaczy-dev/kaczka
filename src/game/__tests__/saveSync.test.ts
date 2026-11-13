import { describe, expect, it } from "vitest";
import { pickSave } from "../saveSync";
const s = (resets: number, play: number, kills = 0, ts = 0, level = 1) => ({ level, prestige: { resets }, totals: { playSeconds: play, kills }, lastSavedTs: ts });
describe("save sync", () => {
  it("uses cloud save on a fresh device", () => expect(pickSave(null, s(0, 100)).from).toBe("cloud"));
  it("keeps local when nothing in cloud", () => expect(pickSave(s(0, 5), null).from).toBe("local"));
  it("prefers more rebirths even with less playtime", () => expect(pickSave(s(0, 9000), s(1, 10)).from).toBe("cloud"));
  it("prefers longer playtime at same rebirths", () => expect(pickSave(s(1, 500), s(1, 400)).from).toBe("local"));
  it("a brand new local game never overwrites cloud progress", () => expect(pickSave(s(0, 3, 0, Date.now(), 1), s(0, 3600, 200, 1, 25)).save?.level).toBe(25));
});
