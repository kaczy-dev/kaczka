import { useEffect, useRef, useState } from "react";
import { qualityKey, readQuality } from "@/graphics/scenes";
import type { AnimatedCraneView } from "@/graphics/craneView";
import { warningWindow } from "@/game/bossReaction";
import { shouldReduceMotion } from "@/lib/reducedMotion";

const combatFrameInterval = 1000 / 30;

export function CraneCombatPilot({ warningEndsAt, preview = false }: { warningEndsAt: number | null; preview?: boolean }) {
  const [enabled, setEnabled] = useState(false);
  const [ready, setReady] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<AnimatedCraneView>(null);

  useEffect(() => {
    if (!preview && new URLSearchParams(location.search).get("crane") !== "3d") return;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setEnabled(readQuality() === "ultra" && !shouldReduceMotion() &&
      !document.documentElement.classList.contains("high-contrast"));
    const attributes = new MutationObserver(update);
    attributes.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    media.addEventListener("change", update);
    window.addEventListener(qualityKey, update);
    window.addEventListener("storage", update);
    update();
    return () => {
      attributes.disconnect();
      media.removeEventListener("change", update);
      window.removeEventListener(qualityKey, update);
      window.removeEventListener("storage", update);
    };
  }, [preview]);

  useEffect(() => {
    const target = host.current;
    if (!enabled || !target) return;
    const controller = new AbortController();
    const { signal } = controller;
    const lostContext = () => setEnabled(false);
    target.addEventListener("webglcontextlost", lostContext, true);
    void import("@/graphics/craneThree").then(async ({ createCraneView }) => {
      if (signal.aborted) return;
      const instance = await createCraneView(target, signal, "combat");
      if (signal.aborted) {
        instance.destroy();
        return;
      }
      view.current = instance;
      setReady(true);
    }).catch(() => { if (!signal.aborted) setEnabled(false); });
    return () => {
      controller.abort();
      target.removeEventListener("webglcontextlost", lostContext, true);
      view.current?.destroy();
      view.current = null;
      setReady(false);
    };
  }, [enabled]);

  useEffect(() => {
    const instance = view.current;
    if (!ready || !instance) return;
    if (warningEndsAt === null) {
      instance.lowerHook(0);
      return;
    }
    let frame = 0;
    let lastDraw = -Infinity;
    const draw = (now: number) => {
      if (document.hidden) return;
      const progress = 1 - Math.min(1, Math.max(0, (warningEndsAt - now) / warningWindow));
      if (progress === 1 || now - lastDraw >= combatFrameInterval - 1) {
        lastDraw = now;
        instance.lowerHook(progress);
      }
      if (progress < 1) frame = requestAnimationFrame(draw);
    };
    const syncVisibility = () => {
      cancelAnimationFrame(frame);
      if (!document.hidden) frame = requestAnimationFrame(draw);
    };
    syncVisibility();
    document.addEventListener("visibilitychange", syncVisibility);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", syncVisibility);
    };
  }, [ready, warningEndsAt]);

  return enabled ? <div ref={host} aria-hidden="true" className="crane-combat-pilot" /> : null;
}
