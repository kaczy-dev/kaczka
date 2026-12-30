import { useEffect, useRef, useState, type CSSProperties } from "react";
import walker from "@/assets/mob-mallard.webp";
import pigeon from "@/assets/mob-pigeon.webp";
import type { Zone } from "@/game/data";
import { Button } from "@/components/ui/button";
import { SzczecinBackdrop } from "@/components/SzczecinScene";
import { streetStops, type StreetProgress } from "@/game/streetWalk";
import "./street-walk.css";

export function StreetWalk({ zone, progress, onMove, onDiscover, onFight }: {
  zone: Zone;
  progress: StreetProgress;
  onMove: (step: number) => void;
  onDiscover: () => void;
  onFight: () => void;
}) {
  const section = useRef<HTMLElement>(null);
  const [effect, setEffect] = useState<{ address: number; sequence: number } | null>(null);
  const sequence = useRef(0);
  const stop = streetStops.findIndex(stop => stop.address === progress.address);
  const current = streetStops[stop];
  const seen = progress.found.includes(current.address);
  const finished = progress.found.length === streetStops.length;
  const marker = { "--street-progress": (stop * 100 + 50) / streetStops.length + "%" } as CSSProperties;

  useEffect(() => section.current?.focus({ preventScroll: true }), []);
  useEffect(() => {
    if (!effect) return;
    const timer = window.setTimeout(() => setEffect(null), 1400);
    return () => window.clearTimeout(timer);
  }, [effect]);

  function discover() {
    onDiscover();
    setEffect({ address: current.address, sequence: ++sequence.current });
  }

  return (
    <section ref={section} tabIndex={-1} aria-label="Spacer po Łuczniczej" className="space-y-3 rounded-xl border border-border bg-card p-2"
      onKeyDown={event => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        onMove(event.key === "ArrowLeft" ? -1 : 1);
      }}>
      <div className="street-walk-scene" data-discovery={effect?.address === current.address ? current.address : undefined}
        style={{ "--street-camera": current.camera } as CSSProperties}>
        <SzczecinBackdrop zone={zone} isBoss={false} />
        <div className="street-walk-sidewalk" aria-hidden="true">
          <div className="street-walk-patrol">
            <img className="street-walk-pigeon" src={pigeon} alt="" width={32} height={32} />
          </div>
          <div className="street-walk-doors">
            {streetStops.map(({ address }, index) => (
              <span key={address} data-current={index === stop}>{address}</span>
            ))}
          </div>
          <img className="street-walk-player" src={walker} alt="" width={56} height={56}
            style={marker} />
          {effect?.address === current.address && (
            <span key={effect.sequence} className="street-walk-prop" data-address={current.address}
              style={marker}>
              {current.prop}
            </span>
          )}
        </div>
        <button type="button" className="street-walk-hotspot" style={marker}
          aria-label={`Łucznicza ${current.address} · ${seen ? "Powtórz scenkę" : current.action}`} onClick={discover}>
          <span aria-hidden="true">{current.prop}</span>
        </button>
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-lg" aria-live="polite">Łucznicza {current.address}</h2>
        <span className="text-sm text-muted-foreground" aria-live="polite">Odkrycia {progress.found.length}/{streetStops.length}</span>
      </div>
      <div className="grid grid-cols-2 gap-2" aria-label="Kierunek spaceru">
        <Button type="button" className="min-h-[44px]" variant="outline" disabled={stop === 0} onClick={() => onMove(-1)}>← W lewo</Button>
        <Button type="button" className="min-h-[44px]" variant="outline" disabled={stop === streetStops.length - 1} onClick={() => onMove(1)}>W prawo →</Button>
      </div>
      <Button type="button" className="min-h-[44px] w-full whitespace-normal" variant={seen ? "outline" : "default"} onClick={discover}>
        {seen ? "Powtórz scenkę" : current.action}
      </Button>
      {seen && <p role="status" className="rounded-md bg-muted p-2 text-sm">{current.gag}</p>}
      {finished && <p className="text-sm font-semibold">Patrol ukończony. Tutejszy gołąb już rozpowiada, że to była wycieczka z przewodnikiem.</p>}
      {finished && current.address === 39 && (
        <Button type="button" className="min-h-[44px] w-full" onClick={onFight}>Stań do walki z Łucznikiem</Button>
      )}
    </section>
  );
}
