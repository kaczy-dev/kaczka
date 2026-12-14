import { EXPEDITION_MILESTONES, type ExpeditionState } from "@/game/expedition";

export function ExpeditionSummary({ expedition, roundsWon }: { expedition: ExpeditionState; roundsWon: number }) {
  const progress = roundsWon - expedition.startRounds;
  const next = EXPEDITION_MILESTONES.find(goal => progress < goal.rounds);
  const remaining = next ? next.rounds - progress : 0;
  const roundsLabel = remaining === 1 ? "runda" : remaining < 5 ? "rundy" : "rund";

  return (
    <>
      <span className="font-semibold">🧭 Wyprawa tygodniowa</span>
      <span className="tabular-nums text-gold">
        {next ? `Jeszcze ${remaining} ${roundsLabel} · +${next.gold} złota` : "Ukończona"}
      </span>
    </>
  );
}
