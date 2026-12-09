import { useEffect, useMemo } from "react";

/**
 * Ambient background: drifting fireflies + soft swamp fog.
 * Fixed, behind all content, pointer-events: none, respects reduced-motion via CSS.
 */
export function SwampAtmosphere() {
  useEffect(() => {
    const root = document.documentElement;
    const updateVisibility = () => root.toggleAttribute("data-page-hidden", document.hidden);
    updateVisibility();
    document.addEventListener("visibilitychange", updateVisibility);
    return () => {
      document.removeEventListener("visibilitychange", updateVisibility);
      root.removeAttribute("data-page-hidden");
    };
  }, []);

  const fireflies = useMemo(() => {
    // Seeded values keep server and browser markup identical during hydration.
    let seed = 0x6b61637a;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const rand = (min: number, max: number) => random() * (max - min) + min;
    return Array.from({ length: 22 }, (_, i) => ({
      id: i,
      left: rand(0, 100),
      top: rand(0, 100),
      size: rand(2, 4.5),
      delay: rand(0, 8),
      duration: rand(7, 14),
      drift: rand(20, 60) * (random() > 0.5 ? 1 : -1),
      hue: random() > 0.8 ? "duck" : "primary",
    }));
  }, []);

  return (
    <div className="ambient-layer" aria-hidden="true">
      <div className="swamp-fog swamp-fog-a" />
      <div className="swamp-fog swamp-fog-b" />
      <div className="swamp-vignette" />
      {fireflies.map(f => (
        <span
          key={f.id}
          className={`firefly firefly-${f.hue}`}
          style={{
            left: `${f.left}%`,
            top: `${f.top}%`,
            width: `${f.size}px`,
            height: `${f.size}px`,
            // @ts-expect-error - custom CSS props
            "--delay": `${f.delay}s`,
            "--duration": `${f.duration}s`,
            "--drift": `${f.drift}px`,
          }}
        />
      ))}
    </div>
  );
}
