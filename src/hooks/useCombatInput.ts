import { useEffect, useRef, useState } from "react";
import { shouldReduceMotion } from "@/lib/reducedMotion";

export function compactCombat() {
  return window.matchMedia("(max-width: 767px), (orientation: landscape) and (max-height: 480px)").matches;
}

type Position = { clientX: number; clientY: number; pointerId?: number; currentTarget?: EventTarget };

export function observeCombatInterruptions(cancel: () => void) {
  const orientation = window.matchMedia("(orientation: portrait)");
  orientation.addEventListener("change", cancel);
  document.addEventListener("visibilitychange", cancel);
  window.addEventListener("pagehide", cancel);
  window.addEventListener("blur", cancel);
  window.addEventListener("scroll", cancel, { capture: true, passive: true });
  return () => {
    orientation.removeEventListener("change", cancel);
    document.removeEventListener("visibilitychange", cancel);
    window.removeEventListener("pagehide", cancel);
    window.removeEventListener("blur", cancel);
    window.removeEventListener("scroll", cancel, true);
  };
}

export function createCombatGesture() {
  let start: { x: number; y: number; id?: number; target?: EventTarget } | null = null;
  let ready = false;
  let target: EventTarget | undefined;
  let cancelled = false;
  function checkMovement(event: Position) {
    const point = start;
    if (point && point.id === event.pointerId && Math.hypot(event.clientX - point.x, event.clientY - point.y) > 10) {
      cancelled = true;
    }
    return cancelled;
  }
  return {
    onPointerDown(event: Position) {
      start = { x: event.clientX, y: event.clientY, id: event.pointerId, target: event.currentTarget };
      ready = false;
      cancelled = false;
    },
    onPointerMove: checkMovement,
    onPointerUp(event: Position) {
      if (!start || start.id !== event.pointerId) return false;
      checkMovement(event);
      target = start.target;
      ready = !cancelled && target === event.currentTarget;
      start = null;
      return ready;
    },
    onPointerCancel() {
      start = null;
      ready = false;
      cancelled = true;
    },
    acceptClick(detail: number, currentTarget?: EventTarget) {
      if (detail === 0) return true;
      if (!ready || target !== currentTarget) return false;
      ready = false;
      return true;
    },
  };
}

export function useAttackButton(attack: () => void) {
  const [gesture] = useState(createCombatGesture);
  const animation = useRef<Animation | null>(null);
  const pressed = useRef<HTMLButtonElement | null>(null);

  function clearPress() {
    pressed.current?.removeAttribute("data-combat-pressed");
    pressed.current = null;
  }

  useEffect(() => {
    const cancel = () => {
      gesture.onPointerCancel();
      clearPress();
      animation.current?.cancel();
      animation.current = null;
    };
    const stop = observeCombatInterruptions(cancel);
    return () => {
      stop();
      cancel();
    };
  }, [gesture]);
  return {
    onPointerDown(event: React.PointerEvent<HTMLButtonElement>) {
      if (!event.isPrimary || event.button !== 0) return;
      gesture.onPointerDown(event);
      if (event.pointerType !== "touch" || event.currentTarget.getAttribute("aria-disabled") === "true") return;
      clearPress();
      pressed.current = event.currentTarget;
      pressed.current.setAttribute("data-combat-pressed", "");
      if (shouldReduceMotion()) return;
      // Wskaźnik dotyku działa niezależnie od przeliczenia obrażeń i zapisu gry.
      const pulse = event.currentTarget.closest(".arena-diorama, .battle-card")
        ?.querySelector(".target-pulse");
      animation.current?.cancel();
      animation.current = pulse?.animate([
        { opacity: 1, transform: "scale(.68)" },
        { opacity: 0, transform: "scale(1.34)" },
      ], { duration: 245, easing: "ease-out" }) ?? null;
    },
    onPointerMove(event: React.PointerEvent<HTMLButtonElement>) {
      if (event.isPrimary && gesture.onPointerMove(event)) clearPress();
    },
    onPointerCancel(event: React.PointerEvent<HTMLButtonElement>) {
      if (!event.isPrimary) return;
      gesture.onPointerCancel();
      clearPress();
      animation.current?.cancel();
      animation.current = null;
    },
    onPointerUp(event: React.PointerEvent<HTMLButtonElement>) {
      if (!event.isPrimary) return;
      clearPress();
      const tapped = gesture.onPointerUp(event);
      // Rozlicz dotyk od razu i pomiń późniejszy click przeglądarki.
      if (tapped && event.pointerType === "touch" && gesture.acceptClick(1, event.currentTarget)) attack();
    },
    onClick(event: React.MouseEvent<HTMLButtonElement>) {
      if (gesture.acceptClick(event.detail, event.currentTarget)) attack();
    },
  };
}

export function useDamageBurst(zone: number, kills: number) {
  const [burst, setBurst] = useState<{ value: number; crit: boolean; counter: boolean; time: number; count: number; targetKills: number }>();
  useEffect(() => setBurst(undefined), [zone]);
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

  function showDamage(value: number, crit: boolean, counter: boolean) {
    const time = performance.now();
    setBurst(previous => {
      if (!previous || previous.targetKills !== kills || time - previous.time > 280) {
        return { value, crit, counter, time, count: 1, targetKills: kills };
      }
      return { value: previous.value + value, crit: previous.crit || crit, counter,
        time, count: previous.count + 1, targetKills: kills };
    });
  }
  return { burst, showDamage };
}
