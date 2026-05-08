import { useEffect, useRef } from "react";
import { useA11ySettings } from "./useA11ySettings";
import { pushCaption } from "@/lib/narratorCaptions";

/**
 * Czyta nowe wpisy w logu walki przez SpeechSynthesis.
 * - "off": cisza
 * - "drops": tylko zdarzenia z ✓, 💀, 🎁, ⬆️, 🗺️ (nagrody i progresja)
 * - "full": wszystkie nowe wpisy
 */
export function useNarrator(log: string[]) {
  const { settings } = useA11ySettings();
  const lastLenRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (settings.narrator === "off") {
      window.speechSynthesis.cancel();
      lastLenRef.current = log.length;
      return;
    }

    if (lastLenRef.current === null) {
      lastLenRef.current = log.length;
      return;
    }

    const newCount = log.length - lastLenRef.current;
    if (newCount <= 0) {
      lastLenRef.current = log.length;
      return;
    }

    // log[0] to najnowszy wpis (assumed); weź newCount od początku.
    const fresh = log.slice(0, newCount);
    const filter = (line: string) =>
      settings.narrator === "full" || /^[✓💀🎁⬆️🗺️🛒🔨💰]/.test(line);

    for (const line of fresh.filter(filter).reverse()) {
      const clean = line
        .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "")
        .replace(/\s+/g, " ")
        .trim();
      if (!clean) continue;
      pushCaption(clean);
      const u = new SpeechSynthesisUtterance(clean);
      u.lang = "pl-PL";
      u.rate = settings.narratorRate;
      u.pitch = 1;
      window.speechSynthesis.speak(u);
    }
    lastLenRef.current = log.length;
  }, [log, settings.narrator, settings.narratorRate]);

  useEffect(() => () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, []);
}
