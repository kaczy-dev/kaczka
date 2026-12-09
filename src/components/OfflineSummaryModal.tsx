import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDuration } from "@/game/events";
import { EXPEDITION_MILESTONES } from "@/game/expedition";
import { questProgress } from "@/game/quests";
import type { GameState } from "@/game/useGameState";

export function OfflineSummaryModal({
  state,
  onClose,
  onOpenQuests,
}: {
  state: GameState;
  onClose: () => void;
  onOpenQuests: () => void;
}) {
  const summary = state.offlineSummary;
  if (!summary) return null;

  const readyQuest = state.daily.quests.some(
    (quest) =>
      !quest.claimed && questProgress(quest, { ...state.totals }, state.daily.baseline) >= quest.target,
  );
  const weeklyRounds = state.totals.roundsWon - state.expedition.startRounds;
  const milestone = EXPEDITION_MILESTONES.find((goal) => goal.rounds > weeklyRounds);
  const remaining = milestone ? milestone.rounds - weeklyRounds : 0;
  const roundsLabel = remaining === 1 ? "jedną rundę" : `${remaining} ${remaining < 5 ? "rundy" : "rund"}`;
  const nextGoal = readyQuest
    ? "Odbierz gotową nagrodę w zakładce Misje."
    : milestone
      ? `Wygraj jeszcze ${roundsLabel}, aby zdobyć ${milestone.gold} złota w wyprawie.`
      : "Pokonaj następnego bossa, aby zdobyć kolejny przedmiot.";

  const results = [
    { label: "Pokonane moby", value: summary.kills },
    { label: "Wygrane rundy", value: summary.bossKills },
    { label: "Złoto", value: `+${summary.gold} 🪙` },
    { label: "Doświadczenie", value: `+${summary.xp} XP` },
  ];

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="z-[60] w-[calc(100%-2rem)] max-w-sm max-h-[85dvh] overflow-y-auto rounded-lg text-center">
        <DialogTitle className="font-display text-xl text-primary">Postęp offline</DialogTitle>
        <DialogDescription>
          Twoja kaczka walczyła podczas nieobecności przez {formatDuration(summary.seconds)}.
        </DialogDescription>
        <dl className="grid grid-cols-2 gap-2 text-sm">
          {results.map(({ label, value }) => (
            <div key={label} className="rounded-md border bg-secondary/30 p-2">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        {summary.expeditionGold > 0 && (
          <p className="text-sm text-gold">
            W tym {summary.expeditionGold} złota z wyprawy tygodniowej.
          </p>
        )}
        <p className="rounded-md border bg-secondary/30 p-2 text-sm">
          <strong className="block">Następny cel</strong>
          {nextGoal}
        </p>
        <DialogClose asChild>
          <Button
            className="min-h-[44px] w-full font-display"
            onClick={readyQuest ? onOpenQuests : undefined}
          >
            {readyQuest ? "Przejdź do misji" : "Wróć do gry"}
          </Button>
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}
