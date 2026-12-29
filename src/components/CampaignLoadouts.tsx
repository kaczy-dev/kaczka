import { useState } from "react";
import { banks, changedSetBonuses, previewLoadout, type Bank } from "@/game/loadouts";
import { SLOT_INFO } from "@/game/data";
import { paths } from "@/game/campaignMastery";
import { campaignComboTalentMs, campaignTalents } from "@/game/campaignTalents";
import { autoDps, clickDamage, comboWindowMs, type useGameState } from "@/game/useGameState";
import { Button } from "./ui/button";
import { Card } from "./ui/card";

export function CampaignLoadouts({ state, dispatch }: Pick<ReturnType<typeof useGameState>, "state" | "dispatch">) {
  const [confirm, setConfirm] = useState<Bank>();
  const [notice, setNotice] = useState("");
  return <Card className="space-y-3 p-3">
    <h3 className="font-display text-base">Konfiguracje postaci</h3>
    <p className="text-sm text-muted-foreground">Zapisz sprzęt i talenty. Zmiana jest darmowa. Podczas walki zaczeka na następnego przeciwnika.</p>
    {banks.map(bank => {
      const saved = state.loadouts?.[bank];
      const preview = saved && previewLoadout(state, saved);
      const next = preview?.next;
      const queued = bank === state.pendingLoadout;
      return <section key={bank} aria-label={`Konfiguracja ${bank}`} className="rounded-xl border bg-muted/30 p-3 text-sm space-y-2">
        <strong>{bank} · {next ? campaignTalents.find(t => t.id === next.campaignTalent)?.name ?? "Sprzęt" : "Wolne miejsce"}</strong>
        {next && <>
          {next.campaignPath && <p>Styl · {paths[next.campaignPath].name}</p>}
          <p className="tabular-nums">Cios {clickDamage(next)} · DPS {autoDps(next)} · Combo {((comboWindowMs(next.stats.vitality) + campaignComboTalentMs(next)) / 1000).toLocaleString("pl-PL")} s</p>
          <p className="text-muted-foreground">{Object.values(next.equipped).map(item => item && item.name + " +" + item.level).filter(Boolean).join(" · ") || "Bez sprzętu"}</p>
          {changedSetBonuses(state.equipped, next.equipped).map(({ title, active }) => (
            <p key={title} className="font-semibold">{active ? "Zyskasz premię" : "Stracisz premię"} · {title}</p>
          ))}
        </>}
        {!!preview?.missing.length && <p>Brak w plecaku ({preview.missing.map(s => SLOT_INFO[s].label).join(", ")}). Zachowasz obecne wyposażenie w tych miejscach.</p>}
        <div className="flex flex-wrap gap-2">
          {saved && <Button className="min-h-11" onClick={() => {
            dispatch({ type: "selectLoadout", bank: queued ? undefined : bank });
            setConfirm(undefined);
            setNotice(queued ? "Anulowano zmianę" : "Wybrano konfigurację " + bank);
          }}>{queued ? "Anuluj zmianę" : state.mobHp < state.mobMaxHp ? "Od kolejnej walki" : "Zastosuj"}</Button>}
          {!queued && <Button variant="outline" className="min-h-11" onClick={() => {
            if (saved && confirm !== bank) return setConfirm(bank);
            dispatch({ type: "saveLoadout", bank });
            setConfirm(undefined);
            setNotice("Zapisano konfigurację " + bank);
          }}>{confirm === bank ? "Potwierdź nadpisanie" : saved ? "Nadpisz" : "Zapisz " + bank}</Button>}
          {confirm === bank && <Button variant="ghost" className="min-h-11" onClick={() => setConfirm(undefined)}>Wróć</Button>}
        </div>
      </section>;
    })}
    <p role="status" className="text-sm">{state.pendingLoadout ? "Po walce włączysz konfigurację " + state.pendingLoadout : notice}</p>
  </Card>;
}
