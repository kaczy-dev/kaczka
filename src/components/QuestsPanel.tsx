import { CityPassport } from "@/components/CityPassport";
import { DailyQuests } from "@/components/DailyQuests";
import { WeeklyExpedition } from "@/components/WeeklyExpedition";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { GameState } from "@/game/useGameState";

interface Props {
  state: GameState;
  onTravel: (zoneId: number) => void;
  onClaim: (questId: string) => void;
  section: "daily" | "expedition";
  onSectionChange: (section: "daily" | "expedition") => void;
  readyCount: number;
}

export default function QuestsPanel({ state, onTravel, onClaim, section, onSectionChange, readyCount }: Props) {
  return (
    <Tabs value={section} onValueChange={value => onSectionChange(value === "expedition" ? value : "daily")}>
      <TabsList aria-label="Rodzaj misji" className="quest-sections">
        <TabsTrigger value="daily">
          Dzienne {readyCount > 0 && <span className="quest-ready-count" aria-label={`Do odebrania: ${readyCount}`}>{readyCount}</span>}
        </TabsTrigger>
        <TabsTrigger value="expedition">Wyprawa i paszport</TabsTrigger>
      </TabsList>
      <TabsContent value="daily"><DailyQuests state={state} onClaim={onClaim} /></TabsContent>
      <TabsContent value="expedition" className="space-y-3">
        <WeeklyExpedition expedition={state.expedition} roundsWon={state.totals.roundsWon} postcards={state.expeditionPostcards} />
        <CityPassport state={state} onTravel={onTravel} />
      </TabsContent>
    </Tabs>
  );
}
