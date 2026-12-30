import { useEffect, useRef, useState } from "react";
import { shouldReduceMotion } from "@/lib/reducedMotion";
import { scenes, type CombatVisualEvent } from "./scenes";

export function WaveSceneReaction({ place }: { place: "manhattan" | "park-kasprowicza" | "lucznicza" | "zamek" | "szmaragdowe" | "quistorp" | "dworzec-niebuszewo" | "lasztownia" | "pub-klatka-43" | "waly-chrobrego" }) {
  const host = useRef<HTMLDivElement>(null);
  const [gust, setGust] = useState(0);
  const [victory, setVictory] = useState(false);

  useEffect(() => {
    let timer: number | undefined;
    const scene = host.current?.closest(".szczecin-scene");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const blocked = () => document.hidden || shouldReduceMotion() ||
      scene?.matches('[data-rendering="paused"], [data-quality="low"], [data-offscreen]');
    function clearIfBlocked() {
      if (!blocked()) return;
      window.clearTimeout(timer);
      setGust(0);
    }
    const observer = new MutationObserver(clearIfBlocked);
    if (scene) observer.observe(scene, { attributes: true, attributeFilter: ["data-rendering", "data-quality", "data-offscreen"] });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    document.addEventListener("visibilitychange", clearIfBlocked);
    reducedMotion.addEventListener("change", clearIfBlocked);

    function reactToScene(event: Event) {
      if (event.target !== scene && event.target !== window) return;
      const effect = (event as CustomEvent<CombatVisualEvent>).detail;
      if (blocked()) return;
      if (effect !== "fala") {
        if (effect !== "counter" && effect !== "victory") return;
        if (event.target !== scene || !scene?.closest(".home-combat")) return;
      }
      setVictory(effect === "victory");
      setGust(value => value + 1);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setGust(0), 950);
    }

    window.addEventListener("city-fx", reactToScene);
    return () => {
      window.removeEventListener("city-fx", reactToScene);
      document.removeEventListener("visibilitychange", clearIfBlocked);
      reducedMotion.removeEventListener("change", clearIfBlocked);
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [place]);

  return (
    <div ref={host} aria-hidden="true">
      {gust > 0 && victory && (
        <span key={`light-${gust}`} className="campaign-victory-light" style={{
          left: `${scenes[place].source[0] * 100}%`,
          top: `${scenes[place].source[1] * 100}%`,
          color: `#${scenes[place].light.toString(16).padStart(6, "0")}`,
        }} />
      )}
      {place === "park-kasprowicza" && (
        <div key={gust} className="rusalka-wave-leaves" data-wave={gust > 0 || undefined}>
          <span /><span /><span /><span />
        </div>
      )}
      {gust > 0 && place === "manhattan" && (
        <div key={gust} className="market-gust">
          <span className="market-awning-flap" />
          <span className="market-paper-bag" />
        </div>
      )}
      {gust > 0 && place === "lucznicza" && (
        <div key={gust} className="street-wave-ripples"><span /><span /><span /></div>
      )}
      {gust > 0 && place === "szmaragdowe" && (
        <div key={gust} className="emerald-wave-ripples"><span /><span /></div>
      )}
      {gust > 0 && place === "quistorp" && (
        <div key={gust} className="quistorp-wave-leaves"><span /><span /><span /></div>
      )}
      {gust > 0 && place === "dworzec-niebuszewo" && (
        <div key={gust} className="station-wave-tickets"><span /><span /></div>
      )}
      {gust > 0 && place === "lasztownia" && (
        <div key={gust} className="lasztownia-wave-splash" data-victory={victory || undefined}>
          <span /><span /><span />
        </div>
      )}
      {gust > 0 && place === "pub-klatka-43" && (
        <div key={gust} className="pub-wave-coasters"><span /><span /></div>
      )}
      {gust > 0 && place === "waly-chrobrego" && (
        <div key={gust} className="waly-wave-reflections"><span /><span /></div>
      )}
      {gust > 0 && place === "zamek" && <span key={gust} className="castle-wave-dust" />}
    </div>
  );
}
