import { LockKeyhole, Map, MapPin } from "lucide-react";
import { szczecinScenes } from "@/components/SzczecinScene";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ZONES, ZONES_BY_LEVEL, zoneTier } from "@/game/data";
import { PASSPORT_ZONES } from "@/game/cityPassport";
import type { GameState } from "@/game/useGameState";

export function ZoneAtlas({
  currentZoneId,
  unlockedZone,
  cityStamps,
  onSelect,
}: {
  currentZoneId: number;
  unlockedZone: number;
  cityStamps: GameState["cityStamps"];
  onSelect: (zoneId: number) => void;
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" aria-label={`Atlas stref · ${ZONES[currentZoneId].name}`} className="zone-atlas-trigger min-h-11 max-w-full gap-2 px-2">
          <Map size={19} aria-hidden />
          <span>{ZONES[currentZoneId].name}</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-xl grid-rows-[auto_minmax(0,1fr)] rounded-xl p-3 sm:p-5 [&>button]:right-1 [&>button]:top-1 [&>button]:grid [&>button]:size-[44px] [&>button]:place-items-center">
        <header className="pr-10">
          <DialogTitle className="font-display text-xl">Atlas stref</DialogTitle>
          <DialogDescription>Pieczątki {cityStamps.length}/{PASSPORT_ZONES.length} · Pokonaj bossa w każdej strefie.</DialogDescription>
        </header>
        <ul aria-label="Strefy Szczecina" tabIndex={0} className="grid min-h-0 gap-2 overflow-y-auto overscroll-contain p-1 sm:grid-cols-2">
          {ZONES_BY_LEVEL.map(zone => {
            const current = zone.id === currentZoneId;
            const locked = zoneTier(zone) > unlockedZone;
            const stamped = zone.landmark && cityStamps.includes(zone.landmark);
            const scene = zone.landmark ? szczecinScenes[zone.landmark] : null;

            return (
              <li key={zone.id} className="min-w-0">
                <DialogClose asChild>
                  <button
                    type="button"
                    className="atlas-zone"
                    disabled={locked || current}
                    aria-current={current ? "location" : undefined}
                    onClick={() => onSelect(zone.id)}
                  >
                    {scene ? <img src={scene.thumb} alt="" width={320} height={213} loading="lazy" /> : (
                      <span className="atlas-placeholder" aria-hidden><MapPin size={20} /></span>
                    )}
                    <span className="atlas-zone-copy">
                      <strong>{zone.name}</strong>
                      <span>{current ? "Aktualna strefa" : locked ? `Od poziomu ${zone.unlockLevel}` : "Przejdź do strefy"}</span>
                      {zone.landmark && (stamped || !locked) && (
                        <span className={stamped ? "atlas-stamped" : undefined}>{stamped ? "✓ Pieczątka zdobyta" : "Pieczątka do zdobycia"}</span>
                      )}
                    </span>
                    {locked && <LockKeyhole className="atlas-lock" size={15} aria-label="Zablokowana" />}
                  </button>
                </DialogClose>
              </li>
            );
          })}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
