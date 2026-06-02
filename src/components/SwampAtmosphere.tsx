import { useMemo } from "react";

/**
 * Ambient background: drifting fireflies + soft swamp fog.
 * Fixed, behind all content, pointer-events: none, respects reduced-motion via CSS.
 */
export function SwampAtmosphere() {
  const fireflies = useMemo(() => {
    const rand = (min: number, max: number) => Math.random() * (max - min) + min;
    return Array.from({ length: 22 }, (_, i) => ({
      id: i,
      left: rand(0, 100),
      top: rand(0, 100),
      size: rand(2, 4.5),
      delay: rand(0, 8),
      duration: rand(7, 14),
      drift: rand(20, 60) * (Math.random() > 0.5 ? 1 : -1),
      hue: Math.random() > 0.8 ? "duck" : "primary",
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
