import { Anchor, Hammer, MapPinned, Sparkles, Swords, Trophy } from "lucide-react";
import { activePath, paths, masteredCount } from "@/game/campaignMastery";
import { useState } from "react";
import { ZONES_BY_LEVEL, zoneTier } from "@/game/data";
import { missingSetPieces, setRewardForLandmark, setRewardKeys, setRewards, setRewardWins, setRewardZone, type SetRewardKey } from "@/game/setRewards";
import { PASSPORT_ZONES } from "@/game/cityPassport";
import { campaignTalentLevel } from "@/game/campaignTalents";
import type { useGameState } from "@/game/useGameState";
import { Button } from "./ui/button";

const storageKey = "kaczygang.campaign.goal";

function readGoal() {
  try {
    const value = localStorage.getItem(storageKey);
    return setRewardKeys.find(key => key === value);
  } catch { return undefined; }
}

type Props = Pick<ReturnType<typeof useGameState>, "state" | "dispatch"> & {
  onFight: () => void;
  onReward: (key: SetRewardKey) => void;
  onForge: () => void;
};

export function CampaignGoal({ state, dispatch, onFight, onReward, onForge }: Props) {
  const [pinned, setPinned] = useState(readGoal);
  const targets = setRewardKeys.filter(k => !state[k]?.claimed && missingSetPieces(k, state.inventory, state.equipped).length);
  const key = pinned ?? targets.sort((a,b) => (state[b]?.wins ?? 0) - (state[a]?.wins ?? 0))[0] ?? setRewardKeys[0];
  const [district, setDistrict] = useState(state.zoneId);
  const place = ZONES_BY_LEVEL.find(z => z.id === district)!;
  const reward = setRewardForLandmark(place.landmark);
  const earned = reward && state[reward];
  const absent = reward ? missingSetPieces(reward, state.inventory, state.equipped) : [];
  const canClaim = reward && earned && !earned.claimed && earned.wins >= setRewardWins && absent.length > 0;
  const accessible = zoneTier(place) <= state.unlockedZone;
  const stamp = place.landmark && state.cityStamps.includes(place.landmark);
  const unspent = Number(state.level >= campaignTalentLevel && !state.campaignTalent)
    + Number(state.level >= 12 && !state.advancedCampaignTalents?.[12])
    + Number(state.level >= 20 && !state.advancedCampaignTalents?.[20]);
  const zone = setRewardZone(key);
  if (!zone) return null;
  const progress = state[key];
  const wins = progress?.wins ?? 0;
  const missing = missingSetPieces(key, state.inventory, state.equipped);
  const ready = wins >= setRewardWins && !progress?.claimed && missing.length > 0;
  const locked = zoneTier(zone) > state.unlockedZone;
  const done = progress?.claimed || !missing.length;
  const path = activePath(state);
  return <section className="profile-goal grid gap-2 rounded-xl border border-primary/40 bg-primary/5 p-3 text-sm" aria-label="Cel postaci">
    <div className="profile-identity md:hidden">
      <span className="profile-emblem"><Anchor size={28} aria-hidden /></span>
      <div><small>Szczecin · Poziom {state.level}</small>
        <h2>{path ? paths[path].name : "Moja postać"}</h2>
      </div>
      <button type="button" className="profile-titles" aria-label={`Przejdź do mistrzostwa postaci, zdobyte tytuły: ${masteredCount(state.mastery)} z 3`}
        onClick={() => document.getElementById("campaign-mastery")?.focus()}>
        <Trophy size={17} aria-hidden />{masteredCount(state.mastery)}/3
      </button>
    </div>
    <div className="grid grid-cols-2 gap-2">
      <Button variant="outline" className="min-h-11" aria-controls="campaign-talents" onClick={() => {
        const heading = document.getElementById("campaign-talents");
        heading?.focus({preventScroll:true});
        heading?.scrollIntoView({block:"start"});
      }}><Sparkles size={16} aria-hidden />Talenty{unspent > 0 ? ` · ${unspent}` : ""}</Button>
      <Button variant="outline" className="min-h-11" onClick={onForge}><Hammer size={16} aria-hidden />Kuźnia</Button>
    </div>
    <details className="min-w-0 rounded-lg border bg-background/70 px-3">
      <summary className="cursor-pointer py-3 font-semibold"><MapPinned size={16} className="mr-1 inline" aria-hidden />Dziennik dzielnic · {state.cityStamps.length}/{PASSPORT_ZONES.length} pieczątek</summary>
      <div className="grid gap-2 pb-3">
        <select aria-label="Miejsce w dzienniku" className="min-h-11 min-w-0 w-full rounded-md border bg-background px-1"
          value={district} onChange={event => setDistrict(Number(event.target.value))}>
          {ZONES_BY_LEVEL.map(z => <option key={z.id} value={z.id}>{z.name} · poz. {z.unlockLevel}</option>)}
        </select>
        <div aria-live="polite" className="space-y-1">
          <strong>{place.place ?? place.name}</strong>
          <p>Boss · {place.boss.name}</p>
          <p>{place.passport === false ? "Trasa dodatkowa · bez pieczątki" : stamp ? "✓ Pieczątka zdobyta" : "Pokonaj bossa po pieczątkę"}</p>
          {place.souvenirs && <p className="text-muted-foreground">Możliwy łup · {Object.values(place.souvenirs).flat().join(", ")}</p>}
          {reward && <p>{setRewards[reward].title} · {earned?.wins ?? 0}/{setRewardWins}
            {earned?.claimed ? " · nagroda odebrana" : !absent.length ? " · komplet" : ` · Brakuje: ${absent.map(p => p.name).join(", ")}`}</p>}
        </div>
        {canClaim && reward && <Button className="min-h-11" onClick={() => onReward(reward)}>Odbierz część zestawu</Button>}
        <Button className="min-h-11" disabled={!accessible} onClick={() => {
          if (state.zoneId !== district) dispatch({type:"selectZone", zoneId:district});
          onFight();
        }}>{!accessible ? `Dostęp od poziomu ${place.unlockLevel}` : district === state.zoneId ? "Wróć na planszę" : "Walcz w tej dzielnicy"}</Button>
      </div>
    </details>
    <label className="grid gap-1 font-semibold">
      {pinned ? "Przypięty cel" : "Cel dzielnicy"}
      <select className="min-h-11 w-full rounded-lg border bg-background px-2" value={pinned ?? ""}
        onChange={event => {
          const value = setRewardKeys.find(k => k === event.target.value);
          setPinned(value);
          try { localStorage.setItem(storageKey, value ?? ""); } catch { /* Session only. */ }
        }}>
        <option value="">Automatycznie</option>
        {setRewardKeys.map(k => <option key={k} value={k}>{setRewards[k].title}</option>)}
      </select>
    </label>
    <div role="status" className="district-goal">
      <strong>{setRewards[key].title} · {wins}/{setRewardWins}</strong>
      <div className="district-steps hidden" aria-hidden="true">{Array.from({length:setRewardWins},(_,i) => <span key={i} data-earned={i < wins}/>)}</div>
      <p>{!missing.length ? "Masz obie części." : progress?.claimed ? "Nagroda odebrana." :
        ready ? "Wybierz brakującą część w plecaku." : locked ? `${zone.name} od poziomu ${zone.unlockLevel}.` :
        `Pokonaj bossa · ${zone.name}`}</p>
    </div>
    <Button className="min-h-11" onClick={() => {
      if (ready) return onReward(key);
      if (!locked && !done && state.zoneId !== zone.id) dispatch({ type: "selectZone", zoneId: zone.id });
      onFight();
    }}><Swords size={17} aria-hidden />{ready ? "Wybierz nagrodę" : locked || done || state.zoneId === zone.id ? "Wróć do walki" : `Walcz · ${zone.name}`}</Button>
  </section>;
}
