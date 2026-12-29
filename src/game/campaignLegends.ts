import { type Item } from "./data";
import { activePath, paths, type Path } from "./campaignMastery";
import { setRewardKeys, setRewards, setRewardWins, type SetRewardKey } from "./setRewards";
import type { GameState } from "./useGameState";

export const legends = {
  rhythm: { reward: "streetReward", effect: "Wir → Fala · odnowienie Fali −3 s zamiast −2 s" },
  wave: { reward: "rusalkaReward", effect: "Furia → Fala · +15% zamiast +10% obrażeń" },
  counter: { reward: "portReward", effect: "Po kontrze na bossie · Fala +20% zamiast +15%" },
} as const;

export function recipeKey(item: Item) {
  return setRewardKeys.find(key => {
    const pieces: Partial<Record<Item["slot"], string>> = setRewards[key].pieces;
    return pieces[item.slot] === item.name;
  });
}

export function legendaryRecipe(state: Pick<GameState, SetRewardKey | "gold">, item: Item) {
  const key = recipeKey(item);
  if (!key) return;
  const wins = state[key]?.wins ?? 0;
  const cost = 1000 * Math.max(1, item.itemLevel);
  const ready = item.level >= 5 && item.tier !== "duck" && wins >= setRewardWins && state.gold >= cost;
  return { key, wins, cost, ready };
}

export function secondMastery(state: GameState, path: Path) {
  return activePath(state) === path && state.mastery?.[path] === paths[path].goal &&
    Object.values(state.equipped).some(item => item.tier === "duck" && item.level >= 5 &&
      recipeKey(item) === legends[path].reward);
}
