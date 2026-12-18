import { useEffect } from "react";
import { loadVolumes, playNotify, startMusic, stopMusic, VOLUMES_EVENT } from "@/game/audio";

/**
 * Uruchamia muzykę po pierwszym kliknięciu (przeglądarki blokują dźwięk wcześniej)
 * i gra dzwonek przy każdym nowym powiadomieniu na ekranie.
 */
export function SoundManager() {
  useEffect(() => {
    let activated = false;
    const syncMusic = () => {
      if (!activated) return;
      if (loadVolumes().music > 0) startMusic();
      else stopMusic();
    };
    const removeActivationListeners = () => {
      window.removeEventListener("pointerdown", activateOnMouse, true);
      window.removeEventListener("pointerup", activateOnTouch, true);
      window.removeEventListener("keydown", unlock, true);
    };
    const unlock = () => {
      activated = true;
      removeActivationListeners();
      syncMusic();
    };
    const activateOnMouse = (event: PointerEvent) => {
      if (event.isPrimary && event.pointerType === "mouse") unlock();
    };
    const activateOnTouch = (event: PointerEvent) => {
      if (event.isPrimary && event.pointerType !== "mouse") unlock();
    };
    // Odbierz gest również wtedy, gdy kontrolka zatrzyma propagację zdarzenia.
    window.addEventListener("pointerdown", activateOnMouse, true);
    window.addEventListener("pointerup", activateOnTouch, true);
    window.addEventListener("keydown", unlock, true);
    window.addEventListener(VOLUMES_EVENT, syncMusic);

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
      removeActivationListeners();
      window.removeEventListener(VOLUMES_EVENT, syncMusic);
      observer.disconnect();
      stopMusic();
    };
  }, []);
  return null;
}
