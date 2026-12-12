import { expect, it } from "vitest";
import { createCombatGesture } from "../useCombatInput";

const point = { clientX: 120, clientY: 210 };

it("przyjmuje po jednym kliknięciu na każdy z dziesięciu dotyków", () => {
  const gesture = createCombatGesture();
  for (let i = 0; i < 10; i++) {
    gesture.onPointerDown(point);
    gesture.onPointerUp(point);
    expect(gesture.acceptClick(1)).toBe(true);
    expect(gesture.acceptClick(1)).toBe(false);
  }
});

it("anuluje atak po przewinięciu lub przerwaniu dotyku i obsługuje klawiaturę", () => {
  const gesture = createCombatGesture();
  gesture.onPointerDown(point);
  gesture.onPointerMove({ ...point, clientY: 240 });
  gesture.onPointerUp(point);
  expect(gesture.acceptClick(1)).toBe(false);
  gesture.onPointerDown(point);
  gesture.onPointerCancel();
  expect(gesture.acceptClick(1)).toBe(false);
  expect(gesture.acceptClick(0)).toBe(true);
});
