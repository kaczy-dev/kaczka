import { finishers } from "./campaignFinishers";
import { evolutionUnlocked, evolutions } from "./campaignEvolutions";
import { branches, hasSocket } from "./campaignBranches";
import { secondMastery } from "./campaignLegends";
import { campaignWaveTalentMultiplier, talentCooldownReduction } from "./campaignTalents";
import { portWaveMultiplier } from "./portSet";
import { activePath, paths } from "./campaignMastery";
import { streetPieces, streetSetCount } from "./streetSet";
import { rusalkaPieces, rusalkaSetCount } from "./rusalkaSet";
import { goldenWaveWindow, isActive, SKILL_BY_ID, waveDamageMultiplier } from "./skills";
import type { GameState } from "./useGameState";

/** Snapshot before spending the port charge or applying damage to the target. */
export function campaignWave(state: GameState, now: number, attack: number) {
  const fury = isActive(state.skills.furia, now);
  const wind = isActive(state.skills.wir, now);
  const window = goldenWaveWindow(state);
  const tide = state.waveStyle === "tide" && window?.timing === "active";
  const vortex = state.waveStyle === "vortex" && wind;
  const port = portWaveMultiplier(state);
  const street = fury && streetSetCount(state.equipped) === 2;
  const lake = wind && rusalkaSetCount(state.equipped) === 2;
  const path = activePath(state);
  const mastered = path && state.mastery?.[path] === paths[path].goal;
  const advanced = path && secondMastery(state, path);
  const rhythm = mastered && path === "rhythm" && wind;
  const surge = mastered && path === "wave" && fury;
  const counter = mastered && path === "counter" && (state.encounterCounters ?? 0) > 0;
  const branch = path && (rhythm || surge || counter) ? state.branches?.[path] : undefined;
  const tree = path && branches[path];
  const power = tree && branch === "power" ? tree.percent : 0;
  const haste = tree && branch === "haste" ? tree.seconds : 0;
  const sockets = Object.values(state.equipped).filter(hasSocket);
  const amber = fury && sockets.some(i => i.gem === "amber");
  const emerald = wind && sockets.some(i => i.gem === "emerald");
  const furyExtension = (Number(street) + Number(amber)) * 1000;
  const windExtension = emerald ? 1000 : 0;
  const { weapon, amulet } = state.equipped;
  const key = fury && weapon?.name === streetPieces.weapon && weapon.level >= 5;
  const echo = wind && amulet?.name === rusalkaPieces.amulet && amulet.level >= 5;
  const storm = fury && wind && window?.timing === "active" && evolutionUnlocked(state, "fala");
  const finisher = storm && advanced && path && (path !== "counter" || counter) ? path : undefined;
  const ultimate = finisher && finishers[finisher];
  const windRefund = storm ? Math.min(5000, Math.max(0,
    state.skills.wir.cdUntil - state.skills.wir.activeUntil - windExtension)) : 0;
  const effects = [
    ultimate && ultimate.name + " · " + ultimate.bonus,
    windRefund > 0 && evolutions.fala.name + " · Wir −" + (windRefund / 1000).toLocaleString("pl-PL") + " s",
    tree && branch && tree[branch] + (power ? " +" + power + "%" : " −" + haste + " s"),
    amber && "Bursztyn · Furia +1 s", emerald && "Szmaragd · Wir +1 s",
    rhythm && (advanced ? "Rytmik II −3 s" : "Rytmik −2 s"),
    surge && (advanced ? "Falownik II +15%" : "Falownik +10%"),
    counter && (advanced ? "Kontrujący II +20%" : "Kontrujący +15%"),
    key && "Klucz +5%", echo && "Medalion −1 s",
  ].filter(Boolean).join(" · ");
  const multiplier = waveDamageMultiplier(state, now, state.waveStyle) * port *
    campaignWaveTalentMultiplier(state) * (vortex ? 1.15 : 1) *
    (surge ? (advanced ? 1.15 : 1.1) : counter ? (advanced ? 1.2 : 1.15) : 1) * (key ? 1.05 : 1) * (1 + power / 100) * (ultimate?.damage ?? 1);
  const damage = Math.round(attack * multiplier);
  const cooldown = SKILL_BY_ID.fala.cdMs - talentCooldownReduction(state, "fala")
    - (tide ? 4000 : 0) - (lake ? 3000 : 0) - (rhythm ? (advanced ? 3000 : 2000) : 0) - (echo ? 1000 : 0) - haste * 1000 - (ultimate?.refund ?? 0);
  const lethal = damage >= state.mobHp && state.mobHp > 0;
  const remaining = Math.max(0, state.mobHp - damage);
  const preview = !lethal && window?.timing === "upcoming" && state.mobMaxHp > 0
    ? Math.ceil(remaining * 100 / state.mobMaxHp) : null;
  const hint = lethal ? "Dobij Falą" : preview !== null && window
    ? `Po trafieniu zostanie ${remaining} HP. Fala ×2 ${window.condition}.`
    : window?.timing === "active" ? "Fala teraz" : null;
  return { preview, finisher, windRefund, furyExtension, windExtension, effects, multiplier, damage, cooldown, lethal, hint, street, lake, port: port > 1, vortex, tide };
}
