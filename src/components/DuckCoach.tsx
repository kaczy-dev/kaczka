import { useState } from "react";
import { Card } from "@/components/ui/card";
import { coachAdvice, type PlayStyle } from "@/game/advisor";
import type { GameState } from "@/game/useGameState";

export function DuckCoach({ state }: { state: GameState }) {
  const [style, setStyle] = useState<PlayStyle>("mixed");

  return (
    <Card className="space-y-2 border-primary/30 p-3">
      <h3 className="font-display text-base">Trener gangu</h3>
      <label className="flex items-center gap-2 text-sm">
        Styl walki
        <select value={style} onChange={(event) => setStyle(event.target.value as PlayStyle)}
          className="min-h-11 rounded-md border bg-background px-2">
          <option value="mixed">Mieszany</option>
          <option value="active">Aktywna walka</option>
          <option value="idle">Automatyczna walka</option>
        </select>
      </label>
      <ul className="list-disc space-y-1 rounded-md border bg-secondary/40 py-2 pl-6 pr-2 text-sm">
        {coachAdvice(state, style).map(advice => <li key={advice}>{advice}</li>)}
      </ul>
    </Card>
  );
}
