import { useId, useRef } from "react";
import { CityPassport } from "@/components/CityPassport";
import { DailyQuests } from "@/components/DailyQuests";
import { WeeklyExpedition } from "@/components/WeeklyExpedition";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { GameState } from "@/game/useGameState";
import { nextPassportZone } from "@/game/cityPassport";

interface Props {
  state: GameState;
  onTravel: (zoneId: number) => void;
  onClaim: (questId: string) => void;
  onFight: () => void;
  section: "daily" | "expedition";
  onSectionChange: (section: "daily" | "expedition") => void;
  readyCount: number;
}

export default function QuestsPanel({ state, onTravel, onClaim, onFight, section, onSectionChange, readyCount }: Props) {
  const passportRef = useRef<HTMLElement>(null);
  const passportId = useId();
  const nextStamp = nextPassportZone(state.cityStamps);

  function openPassport() {
    passportRef.current?.focus({ preventScroll: true });
    passportRef.current?.scrollIntoView({ block: "start" });
  }

  return (
    <Tabs value={section} onValueChange={value => onSectionChange(value === "expedition" ? value : "daily")}>
      <TabsList aria-label="Rodzaj misji" className="quest-sections">
        <TabsTrigger value="daily">
          Dzienne {readyCount > 0 && <span className="quest-ready-count" aria-label={`Do odebrania: ${readyCount}`}>{readyCount}</span>}
        </TabsTrigger>
        <TabsTrigger value="expedition">Wyprawa i paszport</TabsTrigger>
      </TabsList>
      <TabsContent value="daily"><DailyQuests state={state} onClaim={onClaim} onFight={onFight} /></TabsContent>
      <TabsContent value="expedition" className="space-y-3">
        <WeeklyExpedition
          expedition={state.expedition}
          roundsWon={state.totals.roundsWon}
          postcards={state.expeditionPostcards}
          passportLink={nextStamp ? { id: passportId, destination: nextStamp.name, onOpen: openPassport } : undefined}
        />
        <section ref={passportRef} tabIndex={-1} id={passportId} aria-label="Paszport Szczecina" className="expedition-passport">
          <CityPassport state={state} onTravel={onTravel} />
        </section>
      </TabsContent>
    </Tabs>
  );
}
