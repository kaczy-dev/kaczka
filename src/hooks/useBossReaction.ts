import { playCounter } from "@/game/audio";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  exposureWindow, resolveDodge, type Counter, bossReaction, counterWindow, masteryMoves, crossedReactionThreshold, dodgeRecovery, warningWindow, type ReactionMove,
  campaignMoves, campaignDodgeTarget, type DodgeInput, type DodgeSide,
} from "@/game/bossReaction";
import type { GameState } from "@/game/useGameState";

type Phase = "idle" | "warning" | "dodged" | "counter" | "missed" | "exposed";
type Runtime = {
  phase: Phase; until: number; buffered?: boolean; grade?: Counter;
  target?: DodgeSide; direction?: DodgeInput; directionBonus?: boolean;
};
const idle: Runtime = { phase: "idle", until: 0 };
const openDialog = '[role="dialog"]:is([data-state="open"], [aria-modal="true"]:not([data-state="closed"]))';

type ReactionState = Pick<GameState, "zoneId" | "mobIndex" | "mobMaxHp" | "mobHp" | "lastSavedTs" | "bossParries">
  & { totals: Pick<GameState["totals"], "kills"> };

export function useBossReaction(state: ReactionState, perform: (counter: Counter, directionBonus?: boolean) => void,
  mode: boolean | "campaign" = false) {
  const training = mode === true;
  const campaign = mode === "campaign";
  const isInterrupted = useCallback(() => document.hidden ||
    Boolean(document.querySelector(training ? `${openDialog}:not([data-dodge-training])` : openDialog)), [training]);
  const config = bossReaction(state.zoneId, state.mobIndex);
  const encounter = `${state.zoneId}:${state.mobIndex}:${state.totals.kills}:${state.lastSavedTs}`;
  const health = state.mobMaxHp > 0 ? state.mobHp / state.mobMaxHp : 0;
  const previous = useRef({ encounter, health });
  const runtime = useRef(idle);
  const pending = useRef<ReactionMove[]>([]);
  const timer = useRef<number | undefined>(undefined);
  const [reaction, setReaction] = useState<Runtime>(idle);
  const { phase, until } = reaction;
  const [counters, setCounters] = useState(0);
  const counterCount = useRef(0);
  const [move, setMove] = useState<ReactionMove>();
  const attackRef = useRef(perform);
  useLayoutEffect(() => { attackRef.current = perform; }, [perform]);

  const change = useCallback((next: Runtime) => {
    window.clearTimeout(timer.current);
    runtime.current = next;
    setReaction(next);
  }, []);

  const cancel = useCallback(() => {
    pending.current = [];
    change(idle);
  }, [change]);

  useEffect(() => {
    const before = previous.current;
    previous.current = { encounter, health };
    if (before.encounter !== encounter || health <= 0) {
      counterCount.current = 0;
      setCounters(0);
      cancel();
      return;
    }
    if (!config || isInterrupted()) {
      pending.current = [];
      return;
    }
    const moves = training ? [config] : campaign ? campaignMoves(config) : masteryMoves(config);
    if (health < before.health) {
      pending.current.push(...moves.filter(move => crossedReactionThreshold(before.health, health, move.threshold)));
    }
    if (runtime.current.phase !== "idle" || pending.current.length === 0) return;
    const next = pending.current.shift()!;
    setMove(next);
    const target = campaign ? campaignDodgeTarget(config, next) : undefined;
    change({ phase: "warning", until: performance.now() + warningWindow, target });
    timer.current = window.setTimeout(() => {
      if (isInterrupted()) {
        cancel();
        return;
      }
      change({ phase: "missed", until: 0 });
      timer.current = window.setTimeout(() => change(idle), 550);
    }, warningWindow);
  }, [cancel, change, config, encounter, health, isInterrupted, phase, training, campaign]);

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

  function strikeCounter(grade: Counter, directionBonus = false) {
    if (grade) playCounter(grade === "perfect");
    if (grade && !training) {
      counterCount.current = (campaign ? state.bossParries ?? 0 : counterCount.current) + 1;
      setCounters(counterCount.current);
      if (counterCount.current === 3) {
        change({ phase: "exposed", until: performance.now() + exposureWindow });
        timer.current = window.setTimeout(() => change(idle), exposureWindow);
      }
    }
    attackRef.current(grade, directionBonus);
  }

  function consumeCounter(current: Runtime) {
    // Drop the offer synchronously before dispatch, including on buffered attacks.
    change(idle);
    const active = performance.now() < current.until;
    strikeCounter(active && (current.grade ?? false), active && current.directionBonus);
  }

  function dodge(direction: DodgeInput) {
    const now = performance.now();
    if (runtime.current.phase !== "warning" || now >= runtime.current.until || isInterrupted()) return;
    const { target, until } = runtime.current;
    const response = { ...resolveDodge(until - now, target, direction), until: now + counterWindow };
    change({ phase: "dodged", ...response });
    timer.current = window.setTimeout(() => {
      if (isInterrupted()) {
        cancel();
        return;
      }
      if (runtime.current.buffered) {
        consumeCounter(runtime.current);
        return;
      }
      change({ phase: "counter", ...response });
      timer.current = window.setTimeout(() => change(idle), Math.max(0, response.until - performance.now()));
    }, dodgeRecovery);
  }

  function attack() {
    if (isInterrupted()) {
      cancel();
      return;
    }
    const current = runtime.current;
    if (current.phase === "dodged" && config) {
      runtime.current = { ...current, buffered: true };
      return;
    }
    if (current.phase === "counter" && config) {
      consumeCounter(current);
      return;
    }
    if (current.phase === "exposed" && performance.now() < current.until) {
      attackRef.current("exposed");
      return;
    }
    strikeCounter(false);
  }

  return { config, move: phase === "idle" ? config : move ?? config,
    isSecondMove: phase !== "idle" && !!config?.second && move?.threshold === config.second.threshold,
    phase, warningEndsAt: phase === "warning" ? until : null,
    counterEndsAt: phase === "counter" ? until : null,
    dodge: () => dodge("tap"), dodgeWithDirection: dodge, attack, encounter,
    directional: campaign && !!config?.directions,
    dodgeTarget: reaction.target, dodgeDirection: reaction.direction,
    directionBonus: !!reaction.directionBonus,
    counters: counters < 3 || reaction.phase === "exposed" ? counters : 0,
    perfect: reaction.grade === "perfect" };
}
