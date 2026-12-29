import { MOBS_PER_BOSS } from "./data";
import { isActive, type SkillId } from "./skills";
import type { GameState } from "./useGameState";

export const evolutions = {
  furia: { name: "Podmuch z Wałów", level: 12, kills: 3, target: "wir",
    description: "Wir → Furia · przedłuż aktywny Wir o 1 s.", cue: "Wir +1 s" },
  wir: { name: "Drugi oddech", level: 16, kills: 6, target: "furia",
    description: "Furia → Wir · przedłuż aktywną Furię o 1 s.", cue: "Furia +1 s" },
  fala: { name: "Sztorm na Odrze", level: 20, kills: 9,
    description: "Podczas Furii i Wiru traf Falą w oknie słabości bossa. Wir odnowi się o 5 s szybciej." },
} as const;

export function evolutionUnlocked(state: GameState, skill: SkillId) {
  const { level, kills } = evolutions[skill];
  return state.level >= level && state.totals.bossKills >= kills;
}

export function openingEvolution(state: GameState, skill: SkillId, now: number) {
  if (skill === "fala" || state.mobIndex !== MOBS_PER_BOSS - 1 ||
      state.skills[skill].cdUntil > now || !evolutionUnlocked(state, skill)) return;
  const evolution = evolutions[skill];
  return isActive(state.skills[evolution.target], now) ? evolution : undefined;
}
