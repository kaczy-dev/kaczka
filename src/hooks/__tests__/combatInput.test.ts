import { expect, it } from "vitest";
import { createCombatGesture } from "../useCombatInput";

const point = { clientX: 120, clientY: 210 };

it("odrzuca kliknięcie wskaźnika bez gestu i przekierowane do sąsiedniego przycisku", () => {
  const gesture = createCombatGesture();
  const attack = new EventTarget();
  const skill = new EventTarget();
  expect(gesture.acceptClick(1, skill)).toBe(false);
  gesture.onPointerDown({ ...point, currentTarget: attack });
  gesture.onPointerUp({ ...point, currentTarget: attack });
  expect(gesture.acceptClick(1, skill)).toBe(false);
  expect(gesture.acceptClick(1, attack)).toBe(true);
});

it("rozlicza dotyk przy puszczeniu i ignoruje wtórny click", () => {
  const gesture = createCombatGesture();
  const touch = { ...point, pointerId: 7 };
  gesture.onPointerDown(touch);
  expect(gesture.onPointerUp({ ...touch, pointerId: 8 })).toBe(false);
  expect(gesture.onPointerUp(touch) && gesture.acceptClick(1)).toBe(true);
  expect(gesture.acceptClick(1)).toBe(false);
  expect(gesture.onPointerUp(touch)).toBe(false);
  expect(gesture.acceptClick(0)).toBe(true);
});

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
  expect(gesture.onPointerUp(point)).toBe(false);
  expect(gesture.acceptClick(1)).toBe(false);
  gesture.onPointerDown(point);
  gesture.onPointerCancel();
  expect(gesture.onPointerUp(point)).toBe(false);
  expect(gesture.acceptClick(1)).toBe(false);
  expect(gesture.acceptClick(0)).toBe(true);
});

it("ignoruje ruch drugiego palca przy dotyku przycisku", () => {
  const gesture = createCombatGesture();
  const first = { ...point, pointerId: 7 };
  gesture.onPointerDown(first);
  expect(gesture.onPointerMove({ ...point, clientY: 280, pointerId: 8 })).toBe(false);
  expect(gesture.onPointerUp(first)).toBe(true);
  expect(gesture.acceptClick(1)).toBe(true);
});

it("utrata przechwycenia aktywnego dotyku anuluje atak do następnego gestu", () => {
  const gesture = createCombatGesture();
  const touch = { ...point, pointerId: 7 };
  gesture.onPointerDown(touch);
  expect(gesture.onLostPointerCapture(touch.pointerId)).toBe(true);
  expect(gesture.onLostPointerCapture(touch.pointerId)).toBe(false);
  expect(gesture.onPointerUp(touch)).toBe(false);
  expect(gesture.acceptClick(1)).toBe(false);
  gesture.onPointerDown(touch);
  expect(gesture.onPointerUp(touch)).toBe(true);
  expect(gesture.acceptClick(1)).toBe(true);
});

it("utrata przechwycenia innego palca nie przerywa ataku", () => {
  const gesture = createCombatGesture();
  const touch = { ...point, pointerId: 7 };
  gesture.onPointerDown(touch);
  expect(gesture.onLostPointerCapture(8)).toBe(false);
  expect(gesture.onPointerUp(touch)).toBe(true);
  expect(gesture.acceptClick(1)).toBe(true);
});

it("automatyczne zwolnienie przechwycenia po pointerup zachowuje jeden click", () => {
  const gesture = createCombatGesture();
  const mouse = { ...point, pointerId: 1, currentTarget: new EventTarget() };
  gesture.onPointerDown(mouse);
  expect(gesture.onPointerUp(mouse)).toBe(true);
  expect(gesture.onLostPointerCapture(mouse.pointerId)).toBe(false);
  expect(gesture.acceptClick(1, mouse.currentTarget)).toBe(true);
  expect(gesture.acceptClick(1, mouse.currentTarget)).toBe(false);
});

it("nie dolicza dotknięcia po serii i przyjmuje następne stuknięcie", () => {
  const gesture = createCombatGesture();
  gesture.onPointerDown(point);
  gesture.suppressTap();
  expect(gesture.onPointerUp(point)).toBe(false);
  expect(gesture.acceptClick(1)).toBe(false);
  gesture.onPointerDown(point);
  expect(gesture.onPointerUp(point)).toBe(true);
  expect(gesture.acceptClick(1)).toBe(true);
});
