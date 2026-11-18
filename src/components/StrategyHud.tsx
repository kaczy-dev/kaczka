import { useEffect, useState } from "react";
import { loadStrategy, planSteps, saveStrategy, STRATEGY_EVENT, type SavedStrategy } from "@/game/strategyStore";

/** Strategia gangu widoczna na ekranie walki — kroki do odhaczania w trakcie sesji. */
export function StrategyHud({ onOpenStats }: { onOpenStats?: () => void }) {
  const [s, setS] = useState<SavedStrategy | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const sync = () => setS(loadStrategy());
    sync();
    window.addEventListener(STRATEGY_EVENT, sync);
    return () => window.removeEventListener(STRATEGY_EVENT, sync);
  }, []);

  if (!s) {
    return (
      <div className="strategy-hud text-xs text-muted-foreground">
        🗺️ Brak strategii.{" "}
        {onOpenStats ? <button type="button" className="underline text-primary" onClick={onOpenStats}>Przygotuj ją w Staty</button> : "Przygotuj ją w Staty."}
      </div>
    );
  }
  const steps = planSteps(s.plan);
  const nextIdx = steps.findIndex((_, i) => !s.done.includes(i));
  const toggle = (i: number) => saveStrategy({ ...s, done: s.done.includes(i) ? s.done.filter((x) => x !== i) : [...s.done, i] });

  return (
    <div className="strategy-hud rounded-lg border border-primary/40 bg-card/80 p-2 text-left text-xs backdrop-blur" aria-label="Strategia gangu">
      <div className="flex items-center gap-2">
        <span className="font-display text-sm">🗺️ {s.goal}</span>
        <span className="ml-auto text-muted-foreground">{s.done.length}/{steps.length}</span>
        <button type="button" className="text-primary underline" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? "Zwiń" : "Cały plan"}
        </button>
      </div>
      {!open && (
        <p className="mt-1">{nextIdx >= 0 ? <>👉 {steps[nextIdx]}</> : "✅ Plan wykonany! Przygotuj nowy w Staty."}</p>
      )}
      {open && (
        <ul className="mt-1 max-h-48 space-y-1 overflow-y-auto">
          {steps.map((st, i) => (
            <li key={i}>
              <label className="flex cursor-pointer items-start gap-2">
                <input type="checkbox" className="mt-0.5" checked={s.done.includes(i)} onChange={() => toggle(i)} />
                <span className={s.done.includes(i) ? "line-through text-muted-foreground" : ""}>{st}</span>
              </label>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
