import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { nextPassportZone, PASSPORT_REWARD, PASSPORT_ZONES } from "@/game/cityPassport";
import { zoneTier } from "@/game/data";
import type { GameState } from "@/game/useGameState";

export function CityPassport({ state, onTravel }: { state: GameState; onTravel: (zoneId: number) => void }) {
  const next = nextPassportZone(state.cityStamps);
  const nextUnlocked = next && zoneTier(next) <= state.unlockedZone;

  return (
    <Card className="space-y-3 p-3 sm:p-4">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-display text-lg">Paszport Szczecina</h3>
        <span className="text-sm tabular-nums text-gold">{state.cityStamps.length}/{PASSPORT_ZONES.length} pieczątek</span>
      </header>
      <p className="text-sm text-muted-foreground">
        {next ? `Pokonaj bossa w każdej strefie, aby zdobyć ${PASSPORT_REWARD} złota.` : `Komplet zdobyty. Otrzymano ${PASSPORT_REWARD} złota.`}
      </p>
      {next && !nextUnlocked && (
        <p className="text-sm text-muted-foreground">Następna pieczątka od poziomu {next.unlockLevel} · {next.name}</p>
      )}
      <ul className="grid gap-1">
        {PASSPORT_ZONES.map(zone => {
          const earned = state.cityStamps.includes(zone.landmark);
          const unlocked = zoneTier(zone) <= state.unlockedZone;
          const recommended = nextUnlocked && next.id === zone.id;
          return (
            <li key={zone.id} className={`flex min-h-11 items-center justify-between gap-2 rounded-md border px-2 text-sm ${recommended ? "border-primary/60 bg-primary/10" : ""}`}>
              <span className="min-w-0 break-words py-1">
                {recommended && <span className="block text-xs font-semibold text-primary">Następna pieczątka</span>}
                {zone.name}
              </span>
              {earned ? <span className="shrink-0 text-gold">✓ Zdobyta</span>
                : unlocked ? <Button variant="ghost" className="min-h-11 shrink-0" onClick={() => onTravel(zone.id)} aria-label={`Walcz w strefie ${zone.name}`}>Walcz</Button>
                  : <span className="shrink-0 text-muted-foreground">Poziom {zone.unlockLevel}</span>}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
