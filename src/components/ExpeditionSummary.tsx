import { EXPEDITION_MILESTONES, type ExpeditionState } from "@/game/expedition";

export function ExpeditionSummary({ expedition, roundsWon }: { expedition: ExpeditionState; roundsWon: number }) {
  const progress = roundsWon - expedition.startRounds;
  const next = EXPEDITION_MILESTONES.find(goal => progress < goal.rounds);

  return (
    <>
      <span className="font-semibold">🧭 Wyprawa tygodniowa</span>
      <span className="tabular-nums text-gold">
        {next ? `${progress}/${next.rounds} rund · +${next.gold} złota` : "Ukończona"}
      </span>
    </>
  );
}
