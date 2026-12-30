import { ChevronRight, Compass, Trophy } from "lucide-react";
import { expeditionRoundsLabel, nextExpeditionMilestone, type ExpeditionState } from "@/game/expedition";

export function ExpeditionSummary({ expedition, roundsWon }: { expedition: ExpeditionState; roundsWon: number }) {
  const next = nextExpeditionMilestone(expedition, roundsWon);
  const Icon = next ? Compass : Trophy;

  return (
    <span className="expedition-summary" data-complete={!next || undefined}>
      <Icon className="expedition-summary-icon" size={22} aria-hidden />
      <span className="expedition-summary-copy">
        <strong>Wyprawa tygodniowa</strong>
        <span>{next ? `Jeszcze ${expeditionRoundsLabel(next.remaining)}` : "Ukończona · zobacz album"}</span>
        {next && <span className="expedition-summary-track" aria-hidden="true">
          <span style={{ width: `${next.progress / next.goal.rounds * 100}%` }} />
        </span>}
      </span>
      {next && <b className="expedition-summary-gold">+{next.goal.gold} złota</b>}
      <ChevronRight className="expedition-summary-arrow" size={16} aria-hidden />
    </span>
  );
}
