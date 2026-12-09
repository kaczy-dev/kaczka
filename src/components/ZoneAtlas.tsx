import { LockKeyhole, Map, MapPin } from "lucide-react";
import { szczecinScenes } from "@/components/SzczecinScene";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ZONES_BY_LEVEL, zoneTier } from "@/game/data";

export function ZoneAtlas({
  currentZoneId,
  unlockedZone,
  onSelect,
}: {
  currentZoneId: number;
  unlockedZone: number;
  onSelect: (zoneId: number) => void;
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" size="icon" variant="outline" aria-label="Atlas stref" title="Atlas stref" className="size-11 shrink-0">
          <Map size={19} aria-hidden />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-xl overflow-y-auto overscroll-contain rounded-xl p-3 sm:p-5">
        <header className="pr-10">
          <DialogTitle className="font-display text-xl">Atlas stref</DialogTitle>
          <DialogDescription>Wybierz odblokowaną strefę, aby rozpocząć w niej walkę.</DialogDescription>
        </header>
        <ul className="grid gap-2 sm:grid-cols-2">
          {ZONES_BY_LEVEL.map(zone => {
            const current = zone.id === currentZoneId;
            const locked = zoneTier(zone) > unlockedZone;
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
                      <span>{current ? "Aktualna strefa" : `Poziom ${zone.unlockLevel}`}</span>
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
