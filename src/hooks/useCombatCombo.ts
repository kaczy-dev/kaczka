import { useLayoutEffect, useRef, useState } from "react";
import { COMBO_WINDOW_MS } from "@/game/useGameState";

export function useCombatCombo(encounter: string, windowMs = COMBO_WINDOW_MS) {
  const [combo, setCombo] = useState(0);
  const hits = useRef(0);
  const lastHit = useRef(-Infinity);
  const timer = useRef<number | undefined>(undefined);

  useLayoutEffect(() => {
    hits.current = 0;
    lastHit.current = -Infinity;
    setCombo(0);
    return () => window.clearTimeout(timer.current);
  }, [encounter, windowMs]);

  function registerHit() {
    const now = performance.now();
    hits.current = now - lastHit.current < windowMs ? hits.current + 1 : 1;
    lastHit.current = now;
    setCombo(hits.current);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCombo(0), windowMs);
    return hits.current;
  }

  return { combo, registerHit };
}
