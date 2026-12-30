import { useEffect, useRef, useState } from "react";
import panorama from "@/assets/lasztownia-640.webp";
import skyline from "@/assets/waly-chrobrego-640.webp";
import { Button } from "@/components/ui/button";
import type { QuayView } from "@/graphics/craneView";
import { bossQuayStop, firstQuayStop, quayStops } from "@/graphics/quayStops";

export function QuayWalk({ position, onMove, onFight }: {
  position: number;
  onMove: (stop: number) => void;
  onFight: (has3D: boolean) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const section = useRef<HTMLElement>(null);
  const view = useRef<QuayView>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "fallback">("loading");
  const [inspected, setInspected] = useState<ReadonlySet<number>>(() => new Set());
  const stop = quayStops[position] ?? quayStops[firstQuayStop];
  const inspectedHere = inspected.has(position);

  useEffect(() => {
    section.current?.focus({ preventScroll: true });
    const target = host.current;
    if (!target) return;
    const controller = new AbortController();
    const { signal } = controller;
    function fallback() {
      controller.abort();
      view.current?.destroy();
      view.current = null;
      setStatus("fallback");
    }
    target.addEventListener("webglcontextlost", fallback, true);
    void import("@/graphics/craneThree").then(async ({ createCraneView }) => {
      if (signal.aborted) return;
      const instance = await createCraneView(target, signal, "explore");
      if (signal.aborted) {
        instance.destroy();
        return;
      }
      view.current = instance;
      setStatus("ready");
    }).catch(() => { if (!signal.aborted) fallback(); });
    return () => {
      controller.abort();
      target.removeEventListener("webglcontextlost", fallback, true);
      view.current?.destroy();
      view.current = null;
    };
  }, []);

  useEffect(() => {
    if (status === "ready") view.current?.moveAlongQuay(stop.x);
  }, [stop.x, status]);
  useEffect(() => {
    if (status === "ready") view.current?.lowerHook(position === bossQuayStop && inspectedHere ? .55 : 0);
  }, [inspectedHere, position, status]);

  const move = (step: number) => onMove(Math.max(0, Math.min(bossQuayStop, position + step)));
  const canFight = position === bossQuayStop || status === "fallback";

  return (
    <section ref={section} aria-label="Spacer po Łasztowni" className="space-y-2 rounded-lg border border-border bg-card p-3"
      tabIndex={0} onKeyDown={(event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || status === "loading") return;
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        move(event.key === "ArrowLeft" ? -1 : 1);
      }}>
      <h2 className="font-display text-lg">Spacer po Łasztowni</h2>
      <div className="relative aspect-video overflow-hidden rounded-md bg-[#171f32]">
        {status === "ready"
          ? <img src={skyline} alt="" className="h-full w-full object-cover object-[center_45%] brightness-[.55] saturate-[.7]" />
          : <img src={panorama} alt="Panorama Łasztowni" className="h-full w-full object-cover" />}
        <div ref={host} className="absolute inset-0 [&>canvas]:block" />
      </div>
      {status !== "ready" && <p role="status" className="text-sm text-muted-foreground">
        {status === "loading" ? "Ładowanie nabrzeża…" : "Spacer 3D jest niedostępny. Pojedynek działa dalej."}
      </p>}
      <div aria-live="polite">
        <p className="font-semibold">{stop.name}</p>
        <p className="text-sm text-muted-foreground">{stop.detail}</p>
      </div>
      <Button type="button" variant="outline" className="min-h-[44px]" aria-pressed={inspectedHere}
        onClick={() => setInspected(previous => previous.has(position)
          ? new Set([...previous].filter(index => index !== position))
          : new Set(previous).add(position))}>
        {stop.object}
      </Button>
      <div role="status">{inspectedHere && <p className="text-sm">{stop.finding}</p>}</div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" className="min-h-11" disabled={status === "loading" || position === 0}
          onClick={() => move(-1)}>Idź w lewo</Button>
        <Button type="button" variant="outline" className="min-h-11" disabled={status === "loading" || position === bossQuayStop}
          onClick={() => move(1)}>Idź w prawo</Button>
        <Button type="button" className="min-h-11" disabled={status === "loading"}
          onClick={() => canFight ? onFight(status === "ready") : onMove(bossQuayStop)}>
          {canFight ? "Stań do walki" : "Podejdź do bossa"}
        </Button>
      </div>
    </section>
  );
}
