import { useState } from "react";
import { banks, changedSetBonuses, previewLoadout, type Bank } from "@/game/loadouts";
import { SLOT_INFO } from "@/game/data";
import { branches } from "@/game/campaignBranches";
import { paths } from "@/game/campaignMastery";
import { campaignComboTalentMs, campaignTalents, talentCooldownReduction } from "@/game/campaignTalents";
import { SKILL_BY_ID } from "@/game/skills";
import { autoDps, clickDamage, comboWindowMs, type useGameState } from "@/game/useGameState";
import { Button } from "./ui/button";
import { Card } from "./ui/card";

export function CampaignLoadouts({ state, dispatch }: Pick<ReturnType<typeof useGameState>, "state" | "dispatch">) {
  const [confirm, setConfirm] = useState<Bank>();
  const [notice, setNotice] = useState("");
  const previews = banks.map(bank => {
    const saved = state.loadouts?.[bank];
    return saved && previewLoadout(state, saved);
  });
  const compared = previews.flatMap((preview, index) => preview ? [{...preview, bank:banks[index]}] : []);
  type PreviewState = typeof compared[number]["next"];
  return <Card className="space-y-3 p-3">
    <h3 className="font-display text-base">Konfiguracje postaci</h3>
    <p className="text-sm text-muted-foreground">Zapisz sprzęt i talenty. Zmiana jest darmowa. Podczas walki zaczeka na następnego przeciwnika.</p>
    {compared.length >= 2 && <div className="rounded-xl border bg-background/70 p-2 text-sm">
      <table className="w-full text-right tabular-nums text-xs sm:text-sm">
        <caption className="pb-2 text-left font-semibold">Porównanie {compared.map(p => p.bank).join("/")}</caption>
        <thead><tr><th className="text-left">Parametr</th>{compared.map(p => <th key={p.bank} scope="col">{p.bank}</th>)}</tr></thead>
        <tbody>
          {[
            {label:"Cios", value:clickDamage},
            {label:"Auto DPS", value:autoDps},
            {label:"Combo (ms)", value:(s: PreviewState) => comboWindowMs(s.stats.vitality) + campaignComboTalentMs(s)},
            ...(state.level >= SKILL_BY_ID.fala.unlockLevel ? [{label:"Fala (s)", lower:true,
              value:(s: PreviewState) => (SKILL_BY_ID.fala.cdMs - talentCooldownReduction(s,"fala")) / 1000}] : []),
          ].map(row => {
            const values = compared.map(p => row.value(p.next));
            const best = ("lower" in row && row.lower ? Math.min : Math.max)(...values);
            return <tr key={row.label} className="border-t">
              <th scope="row" className="py-1 text-left font-normal">{row.label}</th>
              {values.map((v,i) => <td key={compared[i].bank}>{v === best && values.some(value => value !== best) ?
                <strong className="text-primary"><span className="sr-only">Korzystniej </span>{v}</strong> : v}</td>)}
            </tr>;
          })}
        </tbody>
      </table>
      <p className="text-xs text-muted-foreground">Wyróżniono lepsze wartości. Przy Fali liczy się krótszy czas odnowienia.</p>
      {compared.some(p => p.missing.length > 0) && <p className="text-xs">Braki zastępuje obecny sprzęt.</p>}
    </div>}
    {banks.map((bank, index) => {
      const saved = state.loadouts?.[bank];
      const preview = previews[index];
      const next = preview?.next;
      const queued = bank === state.pendingLoadout;
      return <section key={bank} aria-label={`Konfiguracja ${bank}`} className="rounded-xl border bg-muted/30 p-3 text-sm space-y-2">
        <strong>{bank} · {next ? campaignTalents.find(t => t.id === next.campaignTalent)?.name ?? "Sprzęt" : "Wolne miejsce"}</strong>
        {next && <>
          {next.campaignPath && <p>Styl · {paths[next.campaignPath].name}{saved?.path && saved.branch && " · " + branches[saved.path][saved.branch]}</p>}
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
