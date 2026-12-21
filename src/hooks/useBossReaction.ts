import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  gradeDodge, type Counter, bossReaction, counterWindow, crossedBossMove, dodgeRecovery, warningWindow, type ReactionMove,
} from "@/game/bossReaction";
import type { GameState } from "@/game/useGameState";

type Phase = "idle" | "warning" | "dodged" | "counter" | "missed";
type Runtime = { phase: Phase; until: number; buffered?: boolean; grade?: Counter };
const idle: Runtime = { phase: "idle", until: 0 };
const openDialog = '[role="dialog"]:is([data-state="open"], [aria-modal="true"]:not([data-state="closed"]))';

type ReactionState = Pick<GameState, "zoneId" | "mobIndex" | "mobMaxHp" | "mobHp" | "lastSavedTs">
  & { totals: Pick<GameState["totals"], "kills"> };

export function useBossReaction(state: ReactionState, perform: (counter: Counter) => void, training = false) {
  const isInterrupted = useCallback(() => document.hidden ||
    Boolean(document.querySelector(training ? `${openDialog}:not([data-dodge-training])` : openDialog)), [training]);
  const config = bossReaction(state.zoneId, state.mobIndex);
  const encounter = `${state.zoneId}:${state.mobIndex}:${state.totals.kills}:${state.lastSavedTs}`;
  const health = state.mobMaxHp > 0 ? state.mobHp / state.mobMaxHp : 0;
  const previous = useRef({ encounter, health });
  const runtime = useRef(idle);
  const pending = useRef<ReactionMove | undefined>(undefined);
  const timer = useRef<number | undefined>(undefined);
  const [phase, setPhase] = useState<Phase>("idle");
  const [move, setMove] = useState<ReactionMove>();
  const attackRef = useRef(perform);
  useLayoutEffect(() => { attackRef.current = perform; }, [perform]);

  const change = useCallback((next: Runtime) => {
    window.clearTimeout(timer.current);
    runtime.current = next;
    setPhase(next.phase);
  }, []);

  const cancel = useCallback(() => {
    pending.current = undefined;
    change(idle);
  }, [change]);

  useEffect(() => {
    const before = previous.current;
    previous.current = { encounter, health };
    if (before.encounter !== encounter || health <= 0) {
      cancel();
      return;
    }
    if (!config || isInterrupted()) {
      pending.current = undefined;
      return;
    }
    const crossed = crossedBossMove(config, before.health, health);
    if (crossed) pending.current = crossed;
    if (runtime.current.phase !== "idle" || !pending.current) return;
    setMove(pending.current);
    pending.current = undefined;
    change({ phase: "warning", until: performance.now() + warningWindow });
    timer.current = window.setTimeout(() => {
      if (isInterrupted()) {
        cancel();
        return;
      }
      change({ phase: "missed", until: 0 });
      timer.current = window.setTimeout(() => change(idle), 550);
    }, warningWindow);
  }, [cancel, change, config, encounter, health, isInterrupted, phase]);

  useEffect(() => {
    if (phase === "idle") return;
    const overlaid = () => {
      if (isInterrupted()) cancel();
    };
    overlaid();
    // Radix portals and loot dialogs can appear without changing combat state.
    // Observe only while a reaction can be interrupted.
    const observer = new MutationObserver(overlaid);
    observer.observe(document.body, {
      childList: true, subtree: true, attributes: true, attributeFilter: ["data-state", "aria-modal"],
    });
    return () => observer.disconnect();
  }, [cancel, isInterrupted, phase]);

  useEffect(() => {
    const orientation = matchMedia("(orientation: portrait)");
    orientation.addEventListener("change", cancel);
    document.addEventListener("visibilitychange", cancel);
    window.addEventListener("pagehide", cancel);
    window.addEventListener("blur", cancel);
    return () => {
      window.clearTimeout(timer.current);
      orientation.removeEventListener("change", cancel);
      document.removeEventListener("visibilitychange", cancel);
      window.removeEventListener("pagehide", cancel);
      window.removeEventListener("blur", cancel);
    };
  }, [cancel]);

  function dodge() {
    const now = performance.now();
    if (runtime.current.phase !== "warning" || now >= runtime.current.until || isInterrupted()) return;
    const grade = gradeDodge(runtime.current.until - now);
    change({ phase: "dodged", until: now + counterWindow, grade });
    timer.current = window.setTimeout(() => {
      if (isInterrupted()) {
        cancel();
        return;
      }
      const { buffered, until } = runtime.current;
      if (buffered) {
        change(idle);
        attackRef.current(performance.now() < until && grade);
        return;
      }
      change({ phase: "counter", until, grade });
      timer.current = window.setTimeout(() => change(idle), Math.max(0, until - performance.now()));
    }, dodgeRecovery);
  }

  function attack() {
    if (isInterrupted()) {
      cancel();
      return;
    }
    const current = runtime.current;
    if (current.phase === "dodged" && config) {
      current.buffered = true;
      return;
    }
    const counter = Boolean(config && current.phase === "counter" && performance.now() < current.until);
    if (current.phase === "counter") change(idle);
    attackRef.current(counter && (current.grade ?? true));
  }

  return { config, move: phase === "idle" ? config : move ?? config,
    isSecondMove: phase !== "idle" && !!config?.second && move === config.second,
    phase, dodge, attack, encounter, perfect: runtime.current.grade === "perfect" };
}
