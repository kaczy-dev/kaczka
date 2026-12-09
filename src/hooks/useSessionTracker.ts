import { useEffect } from "react";
import { trackEvent } from "@/game/events";

const FLUSH_EVERY_MS = 60_000;
const MIN_CHUNK_S = 5;

/**
 * Mierzy czas aktywnej sesji (bez czasu w tle) i zapisuje zdarzenia `session_length`
 * co minutę oraz przy ukryciu karty / zamknięciu strony.
 */
export function useSessionTracker(isPlaying: boolean) {
  useEffect(() => {
    if (!isPlaying) return;

    let startedAt: number | null = null;
    const resume = () => {
      if (document.visibilityState === "visible") startedAt ??= performance.now();
    };
    const flush = () => {
      if (startedAt === null) return;
      const seconds = (performance.now() - startedAt) / 1000;
      startedAt = null;
      if (seconds >= MIN_CHUNK_S) trackEvent("session_length", seconds);
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") resume();
      else flush();
    };
    const id = window.setInterval(() => {
      flush();
      resume();
    }, FLUSH_EVERY_MS);

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", flush);
    window.addEventListener("pageshow", resume);
    resume();

    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", flush);
      window.removeEventListener("pageshow", resume);
      flush();
    };
  }, [isPlaying]);
}
