import { ArrowRight, BookOpen, Check, Compass, LockKeyhole } from "lucide-react";
import type { ReactNode } from "react";
import { szczecinScenes } from "@/components/SzczecinScene";
import { Button } from "@/components/ui/button";
import { cityDiscoveryTotal, cityPostcards, nextCityDiscovery, useHiddenDucks, useCityDiscoveries } from "@/game/cityDiscoveries";
import { cityTrailProgress, cityTrails } from "@/game/cityTrails";
import { ZONES, zoneTier } from "@/game/data";

export function CityAlbum({ currentZoneId, unlockedZone, onTravel, children }: {
  children?: ReactNode;
  currentZoneId: number;
  unlockedZone: number;
  onTravel: (zoneId: number) => void;
}) {
  const ducks = useHiddenDucks();
  const collected = useCityDiscoveries();
  const next = nextCityDiscovery(collected, currentZoneId, unlockedZone);
  const current = next?.id === currentZoneId;
  const available = !!next && zoneTier(next) <= unlockedZone;

  return (
    <div className="min-h-0 space-y-3 overflow-y-auto overscroll-contain px-1 pb-1">
      {children}
      <section className="space-y-2 rounded-xl border border-primary/30 bg-primary/10 p-3">
        <div className="flex items-center justify-between gap-2 text-sm">
          <strong>{next ? "Karty w albumie" : "Szczeciński szlak ukończony"}</strong>
          <span className="tabular-nums">{collected.length}/{cityDiscoveryTotal}</span>
        </div>
        <progress value={collected.length} max={cityDiscoveryTotal} aria-label="Zebrane karty"
          className="block h-2 w-full accent-primary" />
        <p className="text-xs text-amber-200">Ukryte kaczki · {ducks.length}/{cityDiscoveryTotal}</p>
        {next && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2">
            <div className="min-w-0 text-sm">
              <p className="font-semibold">{next.name}</p>
              <p className="text-muted-foreground">{current ? "Otwórz kompas na planszy." : available
                ? "Po przejściu otwórz kompas na planszy."
                : `Następna karta od poziomu ${next.unlockLevel}.`}</p>
            </div>
            {available && (
              <Button type="button" className="min-h-11" onClick={() => onTravel(next.id)}>
                {current ? "Wróć na planszę" : "Przejdź do strefy"} <ArrowRight size={16} aria-hidden />
              </Button>
            )}
          </div>
        )}
      </section>
      {cityTrails.map(trail => {
        const progress = cityTrailProgress(trail, collected);
        return (
          <section key={trail.id} aria-label={trail.title} className="space-y-2 border-t border-border pt-3">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-display text-sm">{trail.title}</h3>
              <span className="shrink-0 text-sm tabular-nums text-muted-foreground">
                {progress.collected}/{trail.landmarks.length}
              </span>
            </div>
            <ul aria-label={`Karty szlaku ${trail.title}`} className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {trail.landmarks.map(landmark => {
                const zone = ZONES.find(item => item.landmark === landmark);
                if (!zone) return null;
                const discovered = collected.includes(landmark);
                const locked = !discovered && zoneTier(zone) > unlockedZone;
                const Icon = discovered ? Check : locked ? LockKeyhole : Compass;
                return (
                  <li key={landmark} className="min-w-0 overflow-hidden rounded-lg border border-border bg-card">
                    {discovered ? (
                      <img src={szczecinScenes[landmark].thumb} alt="" width={320} height={213} loading="lazy"
                        className="aspect-[3/2] w-full object-cover" />
                    ) : (
                      <div className="grid aspect-[3/2] place-items-center bg-muted text-muted-foreground" aria-hidden>
                        <BookOpen size={25} />
                      </div>
                    )}
                    <div className="space-y-1 p-2 text-xs">
                      <h4 className="break-words text-sm font-semibold">{zone.name}{ducks.includes(landmark) && <span aria-label="Kaczka znaleziona"> 🐥</span>}</h4>
                      <p className="flex items-start gap-1.5 break-words text-muted-foreground">
                        <Icon size={14} className="mt-0.5 shrink-0" aria-hidden />
                        <span>{discovered ? cityPostcards[landmark].name : locked ? `Od poziomu ${zone.unlockLevel}` : "Do odkrycia"}</span>
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
            {progress.complete && (
              <details className="rounded-lg border border-primary/40 bg-primary/10 px-3 text-sm">
                <summary className="min-h-11 cursor-pointer py-3 font-semibold">{trail.keepsake}</summary>
                <p className="pb-3">{trail.finale}</p>
              </details>
            )}
          </section>
        );
      })}
    </div>
  );
}
