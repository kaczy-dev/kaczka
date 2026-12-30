import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Box } from "lucide-react";
import { Button } from "@/components/ui/button";
import poster from "@/assets/boss-dzwigozaur.webp";
import { readQuality } from "@/graphics/scenes";
import { initialCraneAngle, type CraneView } from "@/graphics/craneView";
import { shouldReduceMotion } from "@/lib/reducedMotion";

type Engine = "pixi" | "three";

export function CranePilot() {
  const [open, setOpen] = useState(false);
  const [engine, setEngine] = useState<Engine>("pixi");
  const [status, setStatus] = useState<"loading" | "ready" | "fallback">("loading");
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<CraneView>(null);
  const angle = useRef(initialCraneAngle);

  useEffect(() => {
    const target = host.current;
    if (!open || !target) return;
    const controller = new AbortController();
    const { signal } = controller;
    const reduce = () => {
      if (shouldReduceMotion() || document.documentElement.classList.contains("high-contrast") || readQuality() === "low") {
        controller.abort();
        view.current?.destroy();
        view.current = null;
        setStatus("fallback");
      }
    };
    reduce();
    if (signal.aborted) return;

    angle.current = initialCraneAngle;
    setStatus("loading");
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    media.addEventListener("change", reduce);
    const attributes = new MutationObserver(reduce);
    attributes.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    const module = engine === "pixi" ? import("@/graphics/cranePixi") : import("@/graphics/craneThree");
    void module.then(async ({ createCraneView }) => {
      if (signal.aborted) return;
      const instance = await createCraneView(target, signal);
      if (signal.aborted) {
        instance.destroy();
        return;
      }
      view.current = instance;
      setStatus("ready");
    }).catch(() => {
      if (!signal.aborted) setStatus("fallback");
    });

    return () => {
      controller.abort();
      media.removeEventListener("change", reduce);
      attributes.disconnect();
      view.current?.destroy();
      view.current = null;
    };
  }, [engine, open]);

  function rotate(step: number) {
    angle.current += step;
    view.current?.rotate(angle.current);
  }

  return (
    <div className="space-y-2 px-2 py-1">
      <Button type="button" variant="outline" aria-expanded={open} className="min-h-11 w-full"
        onClick={() => { setStatus("loading"); setOpen(value => !value); }}>
        <Box size={16} aria-hidden />
        {open ? "Zamknij podgląd 3D" : "Obejrzyj Dźwigozaura w 3D"}
      </Button>
      {open && (
        <section aria-label="Podgląd Dźwigozaura 3D" className="space-y-2">
          <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-[#171f32]">
            {status !== "ready" && (
              <img src={poster} alt="Ilustracja Dźwigozaura" className="h-full w-full object-contain p-2" />
            )}
            <div ref={host} className="absolute inset-0 [&>canvas]:block" />
          </div>
          <span role="status" className="block text-xs text-muted-foreground">
            {status === "loading" ? "Ładowanie modelu 3D…" : status === "fallback" ? "Podgląd statyczny Dźwigozaura." : "Obróć model, aby obejrzeć go z drugiej strony."}
          </span>
          <div className="flex flex-wrap gap-1">
            <Button type="button" variant="outline" aria-label="Obróć w lewo"
              disabled={status !== "ready"} className="min-h-11 min-w-11" onClick={() => rotate(-0.45)}>
              <ArrowLeft size={16} aria-hidden />
            </Button>
            <Button type="button" variant="outline" aria-label="Obróć w prawo"
              disabled={status !== "ready"} className="min-h-11 min-w-11" onClick={() => rotate(0.45)}>
              <ArrowRight size={16} aria-hidden />
            </Button>
            <Button type="button" variant={engine === "pixi" ? "secondary" : "outline"}
              aria-pressed={engine === "pixi"} aria-disabled={status === "loading"} className="min-h-11"
              onClick={() => { if (status !== "loading") setEngine("pixi"); }}>PixiJS 3D</Button>
            <Button type="button" variant={engine === "three" ? "secondary" : "outline"}
              aria-pressed={engine === "three"} aria-disabled={status === "loading"} className="min-h-11"
              onClick={() => { if (status !== "loading") setEngine("three"); }}>Three.js</Button>
          </div>
        </section>
      )}
    </div>
  );
}
