import { useEffect, useRef, useState } from "react";
import { qualityKey, readQuality } from "@/graphics/scenes";
import type { AnimatedCraneView } from "@/graphics/craneView";
import { warningWindow } from "@/game/bossReaction";
import { shouldReduceMotion } from "@/lib/reducedMotion";

const combatFrameInterval = 1000 / 30;

export function CraneCombatPilot({ warningEndsAt, preview = false }: { warningEndsAt: number | null; preview?: boolean }) {
  const [enabled, setEnabled] = useState(false);
  const [ready, setReady] = useState(false);
  const host = useRef<HTMLSpanElement>(null);
  const view = useRef<AnimatedCraneView>(null);
  const hookPosition = useRef(0);

  useEffect(() => {
    if (!preview && new URLSearchParams(location.search).get("crane") !== "3d") {
      setEnabled(false);
      return;
    }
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
      hookPosition.current = 0;
      setReady(false);
    };
  }, [enabled]);

  useEffect(() => {
    const instance = view.current;
    const target = host.current;
    if (!ready || !instance || !target) return;
    const initial = hookPosition.current;
    if (warningEndsAt === null && initial === 0) return;
    const returnStart = performance.now();
    let frame = 0;
    let lastDraw = -Infinity;
    let inView = typeof IntersectionObserver === "undefined";
    const draw = (now: number) => {
      if (!inView || document.hidden) return;
      const elapsed = warningEndsAt === null
        ? (now - returnStart) / 420
        : 1 - (warningEndsAt - now) / warningWindow;
      const t = Math.min(1, Math.max(0, elapsed));
      if (t === 1 || now - lastDraw >= combatFrameInterval - 1) {
        lastDraw = now;
        hookPosition.current = warningEndsAt === null ? initial * (1 - t * t * (3 - 2 * t)) : t;
        instance.lowerHook(hookPosition.current);
      }
      if (t < 1) frame = requestAnimationFrame(draw);
    };
    const syncVisibility = () => {
      cancelAnimationFrame(frame);
      if (inView && !document.hidden) frame = requestAnimationFrame(draw);
    };
    const visibility = typeof IntersectionObserver === "undefined" ? undefined : new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncVisibility();
    });
    visibility?.observe(target);
    syncVisibility();
    document.addEventListener("visibilitychange", syncVisibility);
    return () => {
      cancelAnimationFrame(frame);
      visibility?.disconnect();
      document.removeEventListener("visibilitychange", syncVisibility);
    };
  }, [ready, warningEndsAt]);

  return enabled ? <span ref={host} aria-hidden="true" data-ready={ready} className="crane-combat-pilot" /> : null;
}
