import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  bossReaction, counterWindow, crossedReactionThreshold, dodgeRecovery, warningWindow,
} from "@/game/bossReaction";
import type { GameState } from "@/game/useGameState";

type Phase = "idle" | "warning" | "dodged" | "counter" | "missed";
type Runtime = { phase: Phase; until: number; buffered?: boolean };
const idle: Runtime = { phase: "idle", until: 0 };

type ReactionState = Pick<GameState, "zoneId" | "mobIndex" | "mobMaxHp" | "mobHp" | "lastSavedTs">
  & { totals: Pick<GameState["totals"], "kills"> };

export function useBossReaction(state: ReactionState, perform: (counter: boolean) => void, training = false) {
  function isInterrupted() {
    const dialogs = training ? '[role="dialog"][data-state="open"]:not([data-dodge-training])'
      : '[role="dialog"][data-state="open"], .drop-overlay';
    return document.hidden || Boolean(document.querySelector(dialogs));
  }
  const config = bossReaction(state.zoneId, state.mobIndex);
  const encounter = `${state.zoneId}:${state.mobIndex}:${state.totals.kills}:${state.lastSavedTs}`;
  const health = state.mobMaxHp > 0 ? state.mobHp / state.mobMaxHp : 0;
  const previous = useRef({ encounter, health });
  const runtime = useRef(idle);
  const timer = useRef<number | undefined>(undefined);
  const [phase, setPhase] = useState<Phase>("idle");
  const attackRef = useRef(perform);
  useLayoutEffect(() => { attackRef.current = perform; }, [perform]);

  function change(next: Runtime) {
    window.clearTimeout(timer.current);
    runtime.current = next;
    setPhase(next.phase);
  }

  useEffect(() => {
    const before = previous.current;
    previous.current = { encounter, health };
    if (before.encounter !== encounter || health <= 0) {
      change(idle);
      return;
    }
    if (!config || isInterrupted() || !crossedReactionThreshold(before.health, health, config.threshold)) return;
    change({ phase: "warning", until: performance.now() + warningWindow });
    timer.current = window.setTimeout(() => {
      if (isInterrupted()) {
        change(idle);
        return;
      }
      change({ phase: "missed", until: 0 });
      timer.current = window.setTimeout(() => change(idle), 550);
    }, warningWindow);
  }, [config, encounter, health]);

  useEffect(() => {
    const cancel = () => change(idle);
    const orientation = matchMedia("(orientation: portrait)");
    orientation.addEventListener("change", cancel);
    document.addEventListener("visibilitychange", cancel);
    window.addEventListener("pagehide", cancel);
    return () => {
      window.clearTimeout(timer.current);
      orientation.removeEventListener("change", cancel);
      document.removeEventListener("visibilitychange", cancel);
      window.removeEventListener("pagehide", cancel);
    };
  }, []);

  function dodge() {
    const now = performance.now();
    if (runtime.current.phase !== "warning" || now >= runtime.current.until || isInterrupted()) return;
    change({ phase: "dodged", until: now + counterWindow });
    timer.current = window.setTimeout(() => {
      if (isInterrupted()) {
        change(idle);
        return;
      }
      const { buffered, until } = runtime.current;
      if (buffered) {
        change(idle);
        attackRef.current(performance.now() < until);
        return;
      }
      change({ phase: "counter", until });
      timer.current = window.setTimeout(() => change(idle), Math.max(0, until - performance.now()));
    }, dodgeRecovery);
  }

  function attack() {
    const current = runtime.current;
    if (current.phase === "dodged" && config && !isInterrupted()) {
      current.buffered = true;
      return;
    }
    const counter = Boolean(config && current.phase === "counter" && performance.now() < current.until && !isInterrupted());
    if (current.phase === "counter") change(idle);
    attackRef.current(counter);
  }

  return { config, phase, dodge, attack };
}
