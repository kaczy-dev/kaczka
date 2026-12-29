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
  const rhythm = mastered && path === "rhythm" && wind;
  const surge = mastered && path === "wave" && fury;
  const counter = mastered && path === "counter" && (state.encounterCounters ?? 0) > 0;
  const { weapon, amulet } = state.equipped;
  const key = fury && weapon?.name === streetPieces.weapon && weapon.level >= 5;
  const echo = wind && amulet?.name === rusalkaPieces.amulet && amulet.level >= 5;
  const effects = [
    rhythm && "Rytmik −2 s", surge && "Falownik +10%", counter && "Kontrujący +15%",
    key && "Klucz +5%", echo && "Medalion −1 s",
  ].filter(Boolean).join(" · ");
  const multiplier = waveDamageMultiplier(state, now, state.waveStyle) * port *
    campaignWaveTalentMultiplier(state) * (vortex ? 1.15 : 1) *
    (surge ? 1.1 : counter ? 1.15 : 1) * (key ? 1.05 : 1);
  const damage = Math.round(attack * multiplier);
  const cooldown = SKILL_BY_ID.fala.cdMs - talentCooldownReduction(state, "fala")
    - (tide ? 4000 : 0) - (lake ? 3000 : 0) - (rhythm ? 2000 : 0) - (echo ? 1000 : 0);
  const lethal = damage >= state.mobHp && state.mobHp > 0;
  const hint = lethal ? "Dobij Falą" : window?.timing === "upcoming" ? `Czekaj do ${window.max}% HP`
    : window?.timing === "active" ? "Fala teraz" : null;
  return { effects, multiplier, damage, cooldown, lethal, hint, street, lake, port: port > 1, vortex, tide };
}
