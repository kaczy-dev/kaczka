import { expect, it } from "vitest";
import { createDodgeGesture } from "../useDodgeInput";

const start = { clientX: 120, clientY: 210, pointerId: 1 };
const left = { ...start, clientX: 80 };

it.each([
  [0, 0, "tap"], [-16, 0, "tap"], [23, 3, "tap"], [24, 21, "tap"],
  [-24, 2, "left"], [24, -2, "right"], [30, 75, undefined],
] as const)("resolves a dodge at (%i, %i) only once", (dx, dy, result) => {
  const gesture = createDodgeGesture();
  gesture.begin(start);
  const end = { ...start, clientX: start.clientX + dx, clientY: start.clientY + dy };
  expect(gesture.finish(end)).toBe(result);
  expect(gesture.finish(end)).toBeUndefined();
});

it("ignores another finger and leaves the original gesture intact", () => {
  const gesture = createDodgeGesture();
  const second = { ...left, pointerId: 2 };
  gesture.begin(start);
  gesture.begin(second);
  gesture.interrupt(2);
  expect(gesture.finish(second)).toBeUndefined();
  expect(gesture.finish(left)).toBe("left");
});

it("rejects a scroll, a lost pointer and a change of warning even if the finger returns", () => {
  const gesture = createDodgeGesture();
  gesture.begin(start);
  gesture.move({ ...start, clientY: 250 });
  expect(gesture.finish(start)).toBeUndefined();
  gesture.begin(start);
  gesture.interrupt(1);
  expect(gesture.finish(left)).toBeUndefined();
  gesture.begin(start);
  gesture.cancel();
  expect(gesture.finish(left)).toBeUndefined();
});
