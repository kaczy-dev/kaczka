import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { strategySteps, type StrategyGoal } from "@/game/advisor";
import { saveStrategy } from "@/game/strategyStore";
import type { GameState } from "@/game/useGameState";

const GOALS = {
  boss: "Bossowie i rundy",
  level: "Szybki poziom",
  gold: "Złoto i ekwipunek",
  legendary: "Legendarne przedmioty",
  prestige: "Odrodzenie",
  rank: "Ranking",
  idle: "Gra offline",
} satisfies Record<StrategyGoal, string>;

export function GoalStrategist({ state }: { state: GameState }) {
  const [goal, setGoal] = useState<StrategyGoal>("boss");
  const [steps, setSteps] = useState<string[]>([]);
  const [error, setError] = useState(false);

  function preparePlan() {
    const next = strategySteps(state, goal);
    setSteps(next);
    try {
      saveStrategy({ goal: GOALS[goal], plan: next.join("\n"), ts: Date.now(), done: [] });
      setError(false);
    } catch {
      setError(true);
    }
  }

  return (
    <Card className="space-y-2 border-primary/30 p-3">
      <h3 className="font-display text-base">Strateg gangu</h3>
      <label className="flex flex-wrap items-center gap-2 text-sm">
        Cel rozgrywki
        <select value={goal} onChange={(event) => {
          setGoal(event.target.value as StrategyGoal);
          setSteps([]);
          setError(false);
        }} className="min-h-11 rounded-md border bg-background px-2">
          {Object.entries(GOALS).map(([id, label]) => <option value={id} key={id}>{label}</option>)}
        </select>
      </label>
      <Button className="min-h-11 w-full font-display" onClick={preparePlan}>Przygotuj strategię</Button>
      {steps.length > 0 && (
        <div className="rounded-md border bg-secondary/40 p-2 text-sm" aria-live="polite">
          <ol className="list-decimal space-y-1 pl-5">{steps.map(step => <li key={step}>{step}</li>)}</ol>
          {error ? <p className="mt-2 text-destructive" role="alert">Brak miejsca na zapisanie planu w przeglądarce.</p>
            : <p className="mt-2 text-muted-foreground">Plan jest widoczny na ekranie walki.</p>}
        </div>
      )}
    </Card>
  );
}
