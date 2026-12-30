import { describe, expect, it } from "vitest";
import { frameDeadline } from "./frameDeadline";

describe("render frame deadline", () => {
  for (const refresh of [60, 90, 120, 144]) {
    it.each([30, 60])("renders %i frames per second on a " + refresh + " Hz display", fps => {
      let deadline = 0;
      let renders = 0;
      for (let frame = 0; frame < refresh * 2; frame++) {
        const next = frameDeadline(frame * 1000 / refresh, deadline, 1000 / fps);
        if (next !== null) {
          deadline = next;
          renders++;
        }
      }
      expect(renders).toBe(fps * 2);
    });
  }

  it("does not recover missed frames in a burst after a stall", () => {
    const interval = 1000 / 60;
    const next = frameDeadline(200, 30, interval);
    expect(next).toBe(200 + interval);
    expect(frameDeadline(208, next!, interval)).toBeNull();
  });
});
