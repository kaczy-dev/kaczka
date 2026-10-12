import { useEffect } from "react";
import { playNotify, startMusic, stopMusic } from "@/game/audio";

/**
 * Uruchamia muzykę po pierwszym kliknięciu (przeglądarki blokują dźwięk wcześniej)
 * i gra dzwonek przy każdym nowym powiadomieniu na ekranie.
 */
export function SoundManager() {
  useEffect(() => {
    const unlock = () => {
      startMusic();
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);

    let last = 0;
    const observer = new MutationObserver((records) => {
      const added = records.some((r) =>
        Array.from(r.addedNodes).some((n) => n instanceof HTMLElement && n.matches?.("[data-sonner-toast]")),
      );
      const now = Date.now();
      if (added && now - last > 400) {
        last = now;
        playNotify();
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      observer.disconnect();
      stopMusic();
    };
  }, []);
  return null;
}
