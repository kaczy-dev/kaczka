import { useEffect, useRef } from "react";
import { useA11ySettings } from "./useA11ySettings";
import { pushCaption } from "@/lib/narratorCaptions";
import { enqueueSpeech, flushQueue } from "@/lib/narratorQueue";

/**
 * Czyta nowe wpisy w logu walki przez kolejkę TTS.
 * - "off": kolejka czyszczona, mowa anulowana
 * - "drops": tylko zdarzenia z ✓, 💀, 🎁, ⬆️, 🗺️, 🛒, 🔨, 💰
 * - "full": wszystkie nowe wpisy
 *
 * Każda nowa partia wpisów wywłaszcza poprzednie wypowiedzi (interrupt: true)
 * dla pierwszego nowego wpisu, kolejne dokładane są na koniec kolejki.
 * Dzięki temu przy szybkich akcjach nie nawarstwiają się stare komunikaty.
 */
export function useNarrator(log: string[]) {
  const { settings } = useA11ySettings();
  const lastLenRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (settings.narrator === "off") {
      flushQueue();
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

    const fresh = log.slice(0, newCount);
    const filter = (line: string) =>
      settings.narrator === "full" || /^[✓💀🎁⬆️🗺️🛒🔨💰]/.test(line);

    const lines = fresh
      .filter(filter)
      .reverse()
      .map((line) =>
        line
          .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "")
          .replace(/\s+/g, " ")
          .trim(),
      )
      .filter(Boolean);

    lines.forEach((clean, idx) => {
      enqueueSpeech(clean, {
        rate: settings.narratorRate,
        lang: "pl-PL",
        // Pierwsza linia z nowej partii wywłaszcza starą kolejkę,
        // kolejne dokładamy na koniec, by nie zgubić kontekstu.
        interrupt: idx === 0,
        onStart: (t) => pushCaption(t),
      });
    });
    lastLenRef.current = log.length;
  }, [log, settings.narrator, settings.narratorRate]);

  // Sprzątanie przy unmount
  useEffect(() => () => { flushQueue(); }, []);
}
