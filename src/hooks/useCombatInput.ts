import { useEffect, useState } from "react";

export function compactCombat() {
  return window.matchMedia("(max-width: 639px), (orientation: landscape) and (max-height: 480px)").matches;
}

type Position = { clientX: number; clientY: number };

export function createCombatGesture() {
  let start: { x: number; y: number } | null = null;
  let cancelled = false;
  function checkMovement(event: Position) {
    const point = start;
    if (point && Math.hypot(event.clientX - point.x, event.clientY - point.y) > 10) {
      cancelled = true;
    }
    return cancelled;
  }
  return {
    onPointerDown(event: Position) {
      start = { x: event.clientX, y: event.clientY };
      cancelled = false;
    },
    onPointerMove: checkMovement,
    onPointerUp(event: Position) {
      checkMovement(event);
      start = null;
    },
    onPointerCancel() {
      start = null;
      cancelled = true;
    },
    acceptClick(detail: number) {
      if (detail === 0) return true;
      if (cancelled) return false;
      cancelled = true;
      return true;
    },
  };
}

export function useAttackButton(attack: () => void) {
  const [{ acceptClick, ...pointerHandlers }] = useState(createCombatGesture);
  return {
    ...pointerHandlers,
    onClick(event: { detail: number }) {
      if (acceptClick(event.detail)) attack();
    },
  };
}

export function useDamageBurst(zone: number, kills: number) {
  const [burst, setBurst] = useState<{ value: number; crit: boolean; time: number; count: number }>();
  useEffect(() => setBurst(undefined), [zone, kills]);
  useEffect(() => {
    const clear = () => setBurst(undefined);
    document.addEventListener("visibilitychange", clear);
    return () => document.removeEventListener("visibilitychange", clear);
  }, []);
  useEffect(() => {
    if (!burst) return;
    const timer = window.setTimeout(() => setBurst(undefined), 900);
    return () => window.clearTimeout(timer);
  }, [burst]);

  function showDamage(value: number, crit: boolean) {
    const time = performance.now();
    setBurst(previous => {
      if (!previous || time - previous.time > 280) return { value, crit, time, count: 1 };
      return { value: previous.value + value, crit: previous.crit || crit, time, count: previous.count + 1 };
    });
  }
  return { burst, showDamage };
}
