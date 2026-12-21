import { useEffect, useRef } from "react";
import { shouldReduceMotion } from "@/lib/reducedMotion";
import {
  qualityKey,
  readQuality,
  type GraphicsQuality,
  type GraphicsRenderer,
  type CombatVisualEvent,
} from "./scenes";
import "./graphics.css";

async function afterPanorama(host: HTMLElement) {
  // Give the browser a paint opportunity before compiling shaders on the main thread.
  await host
    .querySelector<HTMLImageElement>("picture img")
    ?.decode()
    .catch(() => undefined);
  await new Promise<void>((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
  );
}

export function useGraphics() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = ref.current;
    if (!host) return;
    let engine: GraphicsRenderer | undefined, controller: AbortController | undefined;
    let quality = readQuality(),
      mode = "";
    const stop = () => {
      controller?.abort();
      engine?.destroy();
      engine = undefined;
    };
    const refresh = () => {
      const next =
        shouldReduceMotion() || document.documentElement.classList.contains("high-contrast")
          ? "low"
          : quality;
      if (next === mode) return;
      stop();
      mode = next;
      host.dataset.quality = next;
      if (next === "low") return;
      controller = new AbortController();
      const { signal } = controller;
      void afterPanorama(host)
        .then(async () => {
          if (signal.aborted) return;
          const module = await import("./renderer");
          if (signal.aborted) return;
          const instance = await module.createRenderer(host, next, signal);
          if (signal.aborted) instance?.destroy();
          else engine = instance;
        })
        .catch(() => {
          if (!signal.aborted) host.dataset.quality = "low";
        });
    };
    const change = (e: Event) => {
      if (e instanceof StorageEvent && e.key !== null && e.key !== qualityKey) return;
      quality = e instanceof CustomEvent ? e.detail : readQuality();
      refresh();
    };
    const fx = (e: Event) => {
      if (e.target === window || e.target === host) engine?.emit((e as CustomEvent<CombatVisualEvent>).detail);
    };
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const observer = new MutationObserver(refresh);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    media.addEventListener("change", refresh);
    window.addEventListener(qualityKey, change);
    window.addEventListener("storage", change);
    window.addEventListener("city-fx", fx);
    refresh();
    return () => {
      stop();
      observer.disconnect();
      media.removeEventListener("change", refresh);
      window.removeEventListener(qualityKey, change);
      window.removeEventListener("storage", change);
      window.removeEventListener("city-fx", fx);
    };
  }, []);
  return ref;
}
export function sceneForArenaControl(control: Element | null) {
  return control?.closest(".arena-stage, .battle-target-stage, .battle-card")?.querySelector(".szczecin-scene");
}

export function emitVisual(detail: CombatVisualEvent, scene?: Element | null) {
  (scene ?? window).dispatchEvent(new CustomEvent("city-fx", { detail, bubbles: true }));
}
