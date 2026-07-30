import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PRESTIGE_MIN_LEVEL, prestigePointsFor, prestigeMultiplier, canPrestige } from "@/game/prestige";
import type { GameState } from "@/game/useGameState";

interface Props {
  state: GameState;
  dispatch: (a: any) => void;
}

/** Panel Odrodzenia (prestiż) — reset postępu za trwałe mnożniki. */
export function PrestigePanel({ state, dispatch }: Props) {
  const [confirm, setConfirm] = useState(false);
  const ready = canPrestige(state.level);
  const gain = prestigePointsFor(state.level);
  const mult = prestigeMultiplier(state.prestige);
  const nextMult = 1 + (state.prestige.points + gain) * 0.1;
  const pct = Math.min(100, (state.level / PRESTIGE_MIN_LEVEL) * 100);

  return (
    <Card className="p-3 border-gold/40 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-display text-lg tracking-wide">🥚 Odrodzenie</h3>
        <span className="gold-chip text-xs" aria-label={`Punkty prestiżu: ${state.prestige.points}`}>
          <span aria-hidden>✨</span>
          <span className="tabular-nums">{state.prestige.points} pkt</span>
        </span>
      </div>

      <p className="text-xs text-muted-foreground">
        Zresetuj poziom, złoto i ekwipunek, aby zdobyć punkty prestiżu. Każdy punkt daje
        <strong className="text-gold"> +10%</strong> do obrażeń z kliku, auto-DPS i złota. Osiągnięcia i statystyki życiowe zostają.
      </p>

      <div className="grid grid-cols-3 gap-2 text-center text-xs">
        <div className="rounded-md border border-border/60 p-2">
          <div className="text-muted-foreground">Mnożnik</div>
          <div className="font-display text-base text-gold tabular-nums">×{mult.toFixed(1)}</div>
        </div>
        <div className="rounded-md border border-border/60 p-2">
          <div className="text-muted-foreground">Odrodzeń</div>
          <div className="font-display text-base tabular-nums">{state.prestige.resets}</div>
        </div>
        <div className="rounded-md border border-border/60 p-2">
          <div className="text-muted-foreground">Zysk teraz</div>
          <div className="font-display text-base text-primary tabular-nums">+{gain}</div>
        </div>
      </div>

      {!ready && (
        <div className="space-y-1">
          <div className="h-2 rounded-full bg-secondary overflow-hidden" role="progressbar" aria-valuenow={state.level} aria-valuemin={0} aria-valuemax={PRESTIGE_MIN_LEVEL}>
            <div className="h-full bg-gradient-to-r from-moss to-gold" style={{ width: `${pct}%` }} />
          </div>
          <p className="text-[11px] text-muted-foreground">
            Odrodzenie dostępne od poziomu {PRESTIGE_MIN_LEVEL} (jesteś na {state.level}).
          </p>
        </div>
      )}

      {ready && !confirm && (
        <Button className="w-full font-display tracking-wider" onClick={() => setConfirm(true)}>
          🥚 Odrodź się (+{gain} pkt → ×{nextMult.toFixed(1)})
        </Button>
      )}

      {ready && confirm && (
        <div className="space-y-2" role="alertdialog" aria-label="Potwierdź odrodzenie">
          <p className="text-xs text-destructive font-medium">
            Stracisz poziom {state.level}, {state.gold}🪙, cały ekwipunek i punkty statystyk. Na pewno?
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="destructive" className="font-display" onClick={() => { dispatch({ type: "prestige" }); setConfirm(false); }}>
              Tak, odradzam
            </Button>
            <Button variant="outline" onClick={() => setConfirm(false)}>Anuluj</Button>
          </div>
        </div>
      )}
    </Card>
  );
}
