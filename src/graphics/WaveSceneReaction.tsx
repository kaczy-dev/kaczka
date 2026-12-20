import { useEffect, useRef, useState } from "react";
import { shouldReduceMotion } from "@/lib/reducedMotion";
import type { CombatVisualEvent } from "./scenes";

export function WaveSceneReaction({ place }: { place: "manhattan" | "park-kasprowicza" }) {
  const host = useRef<HTMLDivElement>(null);
  const [gust, setGust] = useState(0);

  useEffect(() => {
    let timer: number | undefined;
    function reactToWave(event: Event) {
      if ((event as CustomEvent<CombatVisualEvent>).detail !== "fala" || shouldReduceMotion()) return;
      const scene = host.current?.closest(".szczecin-scene");
      if (document.hidden || scene?.matches('[data-rendering="paused"], [data-quality="low"]')) return;
      setGust(value => value + 1);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setGust(0), 950);
    }

    window.addEventListener("city-fx", reactToWave);
    return () => {
      window.removeEventListener("city-fx", reactToWave);
      window.clearTimeout(timer);
    };
  }, []);

  return <div ref={host} aria-hidden="true">
    {place === "park-kasprowicza" ? (
      <div key={gust} className="rusalka-wave-leaves" data-wave={gust > 0 || undefined}>
        <span /><span /><span /><span />
      </div>
    ) : gust > 0 && <div key={gust} className="market-gust">
      <span className="market-awning-flap" />
      <span className="market-paper-bag" />
    </div>}
  </div>;
}
