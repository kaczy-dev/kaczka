import { CityPassport } from "@/components/CityPassport";
import { DailyQuests } from "@/components/DailyQuests";
import { WeeklyExpedition } from "@/components/WeeklyExpedition";
import type { GameState } from "@/game/useGameState";

interface Props {
  state: GameState;
  onTravel: (zoneId: number) => void;
  onClaim: (questId: string) => void;
}

export default function QuestsPanel({ state, onTravel, onClaim }: Props) {
  return (
    <>
      <WeeklyExpedition expedition={state.expedition} roundsWon={state.totals.roundsWon} postcards={state.expeditionPostcards} />
      <CityPassport state={state} onTravel={onTravel} />
      <DailyQuests state={state} onClaim={onClaim} />
    </>
  );
}
