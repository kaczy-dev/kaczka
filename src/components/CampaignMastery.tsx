import { finishers } from "@/game/campaignFinishers";
import { branches } from "@/game/campaignBranches";
import { legends, secondMastery } from "@/game/campaignLegends";
import { setRewards } from "@/game/setRewards";
import { Activity, ShieldCheck, Waves } from "lucide-react";
import { activePath, masteredCount, masteryTitle, pathKeys, pathLevel, paths } from "@/game/campaignMastery";
import type { useGameState } from "@/game/useGameState";
import { Card } from "./ui/card";

const icons = { rhythm: Activity, wave: Waves, counter: ShieldCheck };

export function CampaignMastery({ state, dispatch }: Pick<ReturnType<typeof useGameState>, "state" | "dispatch">) {
  const active = activePath(state);
  const locked = state.level < pathLevel;
  const completed = masteredCount(state.mastery);
  return <Card className="space-y-2 p-3">
    <h3 id="campaign-mastery" tabIndex={-1} className="scroll-mt-5 font-display text-base">Mistrzostwo postaci</h3>
    <div className="rounded-xl border border-primary/40 bg-primary/5 p-3 text-sm">
      <strong>🔱 {masteryTitle} · {completed}/{pathKeys.length}</strong>
      <p>{completed === pathKeys.length ? "Trofeum zdobyte! Opanowano wszystkie style." : "Zdobądź tytuł w każdym stylu. Zmiana jest darmowa i zachowuje postęp."}</p>
    </div>
    <p role="status" className="text-sm font-semibold">
      {locked ? `Od poziomu ${pathLevel}` : state.pendingPath ? `Po walce · ${paths[state.pendingPath].name}. Stuknij ponownie, aby anulować.` :
        state.pendingLoadout ? "Wybór stylu zastąpi oczekującą konfigurację." :
        state.mobHp < state.mobMaxHp ? "Zmiana po pokonaniu przeciwnika" : "Wybierz styl na tę walkę"}
    </p>
    {pathKeys.map(key => {
      const { name, perk, task, title, goal } = paths[key];
      const Icon = icons[key];
      const score = state.mastery?.[key] ?? 0;
      const selected = key === active;
      return <button type="button" key={key} aria-pressed={selected} disabled={locked}
        onClick={() => dispatch({ type: "choosePath", path: key })}
        className="grid w-full gap-1 rounded-xl border bg-muted/25 p-3 text-left text-sm aria-pressed:border-primary aria-pressed:bg-primary/10">
        <span className="flex flex-wrap items-center gap-2 font-semibold"><Icon size={18} aria-hidden />{name}
          <span className="ml-auto text-xs">{state.pendingPath === key ? "W kolejce" : selected ? "Aktywny" : ""}</span>
        </span>
        <span>{perk}</span>
        <span className="text-xs text-primary">{score >= goal ? "★" : "Po zdobyciu tytułu ·"} {paths[key].chain}</span>
        <span className="flex justify-between gap-2 text-xs">
          <span>{score >= goal ? `★ ${title}` : task}</span>
          <span className="tabular-nums">{score}/{goal}</span>
        </span>
        {score >= goal && <span className="text-xs">
          {secondMastery(state,key) ? "★ II aktywne" : "II · Wybierz styl i załóż legendarną część +5"} · {setRewards[legends[key].reward].title} · {legends[key].effect}
          <span className="mt-1 block font-semibold text-primary">{finishers[key].name} · Sztorm na Odrze z mistrzostwem II · {finishers[key].bonus}</span>
        </span>}
        <progress aria-label={`Mistrzostwo · ${name}`} className="h-1 w-full accent-primary" value={score} max={goal} />
      </button>;
    })}
    {active && state.mastery?.[active] === paths[active].goal && (
      <fieldset className="grid gap-2 rounded-xl border border-primary/40 p-3 text-sm">
        <legend className="px-1 font-semibold">Talenty · {paths[active].name}</legend>
        <p>{branches[active].trigger} wybierz premię dla Fali. Zmiana jest darmowa i działa od kolejnego użycia.</p>
        <div className="grid grid-cols-2 gap-2">
          {(["power", "haste"] as const).map(choice => {
            const selected = state.branches?.[active] === choice;
            const tree = branches[active];
            return <button key={choice} type="button" aria-pressed={selected}
              onClick={() => dispatch({type:"chooseBranch",path:active,branch:choice})}
              className="grid min-h-14 gap-1 rounded-xl border p-2 aria-pressed:border-primary aria-pressed:bg-primary/10">
              <strong>{selected && "✓ "}{tree[choice]}</strong>
              <span className="text-xs">{choice === "power" ? "Obrażenia +" + tree.percent + "%" : "Odnowienie −" + tree.seconds + " s"}</span>
            </button>;
          })}
        </div>
      </fieldset>
    )}
  </Card>;
}
