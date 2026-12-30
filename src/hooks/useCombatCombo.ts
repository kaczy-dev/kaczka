import { useLayoutEffect, useRef, useState } from "react";
import { COMBO_WINDOW_MS } from "@/game/useGameState";
import { savesStreetCombo } from "@/game/streetSet";

export function useCombatCombo(encounter: string, windowMs = COMBO_WINDOW_MS, graceMs = 0) {
  const [combo, setCombo] = useState(0);
  const hits = useRef(0);
  const lastHit = useRef(-Infinity);
  const timer = useRef<number | undefined>(undefined);
  const graceUsed = useRef(false);
  const [savedCombo, setSavedCombo] = useState(false);

  useLayoutEffect(() => {
    graceUsed.current = false;
  }, [encounter]);

  useLayoutEffect(() => {
    hits.current = 0;
    lastHit.current = -Infinity;
    setCombo(0);
    setSavedCombo(false);
    return () => window.clearTimeout(timer.current);
  }, [encounter, windowMs, graceMs]);

  function registerHit() {
    const now = performance.now();
    const elapsed = now - lastHit.current;
    const rescued = !graceUsed.current && savesStreetCombo(elapsed, windowMs, graceMs);
    if (rescued) graceUsed.current = true;
    setSavedCombo(rescued);
    hits.current = elapsed < windowMs || rescued ? hits.current + 1 : 1;
    lastHit.current = now;
    setCombo(hits.current);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setCombo(0);
      setSavedCombo(false);
    }, windowMs + (graceUsed.current ? 0 : graceMs));
    return hits.current;
  }

  return { combo, registerHit, savedCombo, displayWindowMs: windowMs + (graceUsed.current ? 0 : graceMs) };
}
