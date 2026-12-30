import small from "@/assets/stadion-krygiera-480.webp";
import large from "@/assets/stadion-krygiera-960.webp";
import { useEffect, useRef, useState } from "react";
import { Flag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { shouldReduceMotion } from "@/lib/reducedMotion";
import { readQuality } from "@/graphics/scenes";
import "./stadium-panorama.css";

export function StadiumPanorama({ hero = false }: { hero?: boolean }) {
  const photo = useRef<HTMLDivElement>(null);
  const celebration = useRef<AbortController | null>(null);
  const [cheered, setCheered] = useState(false);
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (hero) return;
    const stop = () => {
      if (!shouldReduceMotion() && !document.documentElement.classList.contains("high-contrast"))
        return;
      celebration.current?.abort();
      setActive(false);
    };
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const preferences = new MutationObserver(stop);
    motion.addEventListener("change", stop);
    preferences.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => {
      motion.removeEventListener("change", stop);
      preferences.disconnect();
      celebration.current?.abort();
    };
  }, [hero]);

  function cheer() {
    if (active) return;
    setCheered(true);
    const host = photo.current;
    if (
      !host ||
      shouldReduceMotion() ||
      readQuality() === "low" ||
      document.documentElement.classList.contains("high-contrast")
    )
      return;
    celebration.current?.abort();
    const controller = new AbortController();
    celebration.current = controller;
    const { signal } = controller;
    setActive(true);
    const complete = () => {
      if (!signal.aborted) setActive(false);
    };
    void import("@/graphics/stadiumCelebration")
      .then((module) => {
        if (!signal.aborted) return module.playStadiumCelebration(host, signal, complete);
      })
      .catch(complete);
  }

  return (
    <figure
      className={
        hero ? "relative isolate overflow-hidden rounded-xl border border-border" : "space-y-2"
      }
    >
      <div
        ref={photo}
        className={hero ? undefined : "stadium-atlas-photo"}
        data-cheered={(!hero && cheered) || undefined}
      >
        <img
          src={small}
          srcSet={`${small} 480w, ${large} 960w`}
          sizes={hero ? "(max-width: 640px) 100vw, 648px" : "(max-width: 576px) 90vw, 512px"}
          width={960}
          height={640}
          loading={hero ? "eager" : "lazy"}
          alt="Ilustracja oświetlonej trybuny z granatowo-bordowymi barwami Pogoni"
          className={
            hero
              ? "block aspect-[2/1] w-full object-cover object-[50%_42%]"
              : "block aspect-[3/2] w-full object-cover"
          }
        />
      </div>
      {hero && (
        <figcaption className="absolute inset-x-0 bottom-0 bg-linear-to-t from-[#101326] via-[#101326e8] to-transparent px-4 pb-4 pt-12 text-white">
          <h1 className="font-display text-xl sm:text-3xl">Arena rankingowa</h1>
          <p className="text-sm text-[#ffe0ec]">Stadion im. Floriana Krygiera</p>
        </figcaption>
      )}
      {!hero && (
        <figcaption className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            onClick={cheer}
            aria-disabled={active}
          >
            <Flag size={16} aria-hidden />{" "}
            {cheered && !active ? "Powtórz doping" : "Rozbudź trybuny"}
          </Button>
          <span role="status" className="text-xs text-muted-foreground">
            {cheered ? "Trybuny podjęły doping." : ""}
          </span>
        </figcaption>
      )}
    </figure>
  );
}
