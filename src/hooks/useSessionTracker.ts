import { useEffect, useRef } from "react";
import { trackEvent } from "@/game/events";

const FLUSH_EVERY_MS = 60_000;
const MIN_CHUNK_S = 5;

/**
 * Mierzy czas aktywnej sesji (bez czasu w tle) i zapisuje zdarzenia `session_length`
 * co minutę oraz przy ukryciu karty / zamknięciu strony.
 */
export function useSessionTracker() {
  const startRef = useRef<number>(Date.now());

  useEffect(() => {
    startRef.current = Date.now();

    const flush = () => {
      const seconds = (Date.now() - startRef.current) / 1000;
      startRef.current = Date.now();
      if (seconds >= MIN_CHUNK_S) trackEvent("session_length", seconds);
    };

    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
      else startRef.current = Date.now();
    };

    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") flush();
    }, FLUSH_EVERY_MS);

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", flush);

    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, []);
}
