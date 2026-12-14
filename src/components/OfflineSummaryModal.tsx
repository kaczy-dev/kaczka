import { useRef } from "react";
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
import { questProgress, todayKey } from "@/game/quests";
import { MOBS_PER_BOSS, ZONES } from "@/game/data";
import { firstVictoryDestination } from "@/game/cityPassport";
import type { GameState } from "@/game/useGameState";

export function OfflineSummaryModal({
  state,
  onClose,
  onOpenQuests,
  onReturnToCombat,
  onTravel,
}: {
  state: GameState;
  onClose: () => void;
  onOpenQuests: () => void;
  onReturnToCombat: () => void;
  onTravel: (zoneId: number) => void;
}) {
  const openedQuests = useRef(false);
  const summary = state.offlineSummary;
  if (!summary) return null;

  const readyQuest = state.daily.day === todayKey() && state.daily.quests.some(
    (quest) =>
      !quest.claimed && questProgress(quest, { ...state.totals }, state.daily.baseline) >= quest.target,
  );
  const weeklyRounds = state.totals.roundsWon - state.expedition.startRounds;
  const milestone = EXPEDITION_MILESTONES.find((goal) => goal.rounds > weeklyRounds);
  const remaining = milestone ? milestone.rounds - weeklyRounds : 0;
  const roundsLabel = remaining === 1 ? "jedną rundę" : `${remaining} ${remaining < 5 ? "rundy" : "rund"}`;
  const pointsLeft = Math.max(0, state.round.target - state.round.points);
  const destination = firstVictoryDestination(state.totals.roundsWon, state.cityStamps, state.unlockedZone);
  const travel = destination && destination.id !== state.zoneId ? destination : undefined;
  let nextGoal = "Pokonaj następnego bossa, aby zdobyć kolejny przedmiot.";
  if (readyQuest) {
    nextGoal = "Odbierz gotową nagrodę w zakładce Misje.";
  } else if (state.totals.roundsWon === 0) {
    if (state.mobIndex === MOBS_PER_BOSS - 1) nextGoal = `Pokonaj pierwszego bossa: ${ZONES[state.zoneId].boss.name}.`;
    else if (pointsLeft > 0) nextGoal = `Do pierwszego bossa brakuje ${pointsLeft.toLocaleString("pl-PL")} pkt. Pokonuj przeciwników, by je zdobyć.`;
    else nextGoal = "Pokonaj obecnego przeciwnika, żeby pojawił się pierwszy boss.";
  } else if (destination) {
    nextGoal = `Następna pieczątka: ${destination.name}. Pokonaj tam bossa, żeby dodać ją do paszportu.`;
  } else if (milestone) {
    nextGoal = `Wygraj jeszcze ${roundsLabel}, aby zdobyć ${milestone.gold} złota w wyprawie.`;
  }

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
      <DialogContent className="z-[60] w-[calc(100%-2rem)] max-w-sm max-h-[85dvh] overflow-y-auto rounded-lg text-center"
        onCloseAutoFocus={event => {
          event.preventDefault();
          if (!openedQuests.current) onReturnToCombat();
          openedQuests.current = false;
        }}
      >
        <DialogTitle className="font-display text-xl text-primary">{summary.manual ? "Witaj z powrotem" : "Postęp offline"}</DialogTitle>
        <DialogDescription>
          {summary.manual
            ? state.totals.roundsWon === 0
              ? "Zapis jest gotowy. Dokończ pierwszą rundę od miejsca, w którym ją przerwano."
              : "Pierwsza wygrana jest zapisana. Wybierz się po kolejną nagrodę."
            : `Twoja kaczka walczyła podczas nieobecności przez ${formatDuration(summary.seconds)}.`}
        </DialogDescription>
        {!summary.manual && <dl className="grid grid-cols-2 gap-2 text-sm">
          {results.map(({ label, value }) => (
            <div key={label} className="rounded-md border bg-secondary/30 p-2">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>}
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
            onClick={readyQuest ? () => {
              openedQuests.current = true;
              onOpenQuests();
            } : travel ? () => onTravel(travel.id) : undefined}
          >
            {readyQuest ? "Przejdź do misji" : travel ? "Walcz tam" : "Wróć do gry"}
          </Button>
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}
