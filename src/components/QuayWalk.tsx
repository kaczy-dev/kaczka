import { useEffect, useRef, useState } from "react";
import panorama from "@/assets/lasztownia-640.webp";
import { Button } from "@/components/ui/button";
import type { QuayView } from "@/graphics/craneView";

const edge = 2.2;

export function QuayWalk({ position, onMove, onFight }: {
  position: number;
  onMove: (position: number) => void;
  onFight: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<QuayView>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "fallback">("loading");

  useEffect(() => {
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
    if (status === "ready") view.current?.moveAlongQuay(position);
  }, [position, status]);

  const move = (step: number) => onMove(Math.max(-edge, Math.min(edge, position + step)));

  return (
    <section aria-label="Spacer po Łasztowni" className="space-y-2 rounded-lg border border-border bg-card p-3">
      <h2 className="font-display text-lg">Spacer po Łasztowni</h2>
      <div className="relative aspect-video overflow-hidden rounded-md bg-[#171f32]">
        {status !== "ready" && <img src={panorama} alt="Panorama Łasztowni" className="h-full w-full object-cover" />}
        <div ref={host} className="absolute inset-0 [&>canvas]:block" />
      </div>
      {status !== "ready" && <p role="status" className="text-sm text-muted-foreground">
        {status === "loading" ? "Ładowanie nabrzeża…" : "Spacer 3D jest niedostępny. Pojedynek działa dalej."}
      </p>}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" className="min-h-11" disabled={status !== "ready" || position <= -edge}
          onClick={() => move(-0.55)}>Idź w lewo</Button>
        <Button type="button" variant="outline" className="min-h-11" disabled={status !== "ready" || position >= edge}
          onClick={() => move(0.55)}>Idź w prawo</Button>
        <Button type="button" className="min-h-11" onClick={onFight}>Stań do walki</Button>
      </div>
    </section>
  );
}
