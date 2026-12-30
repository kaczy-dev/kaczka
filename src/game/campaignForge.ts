import { upgradeCost, type Item } from "./data";
import { streetPieces } from "./streetSet";
import { rusalkaPieces } from "./rusalkaSet";
import { isActive, type SkillId } from "./skills";
import type { GameState } from "./useGameState";

export const chains = {
  wir: { slot: "helmet", name: "Czapka licytatora", requires: "furia", ms: 4000,
    text: "Furia → Wir · użyj Wiru podczas Furii, by skrócić odnowienie Wiru o 4 s." },
  furia: { slot: "weapon", name: "Otwieracz bramkarza", requires: "wir", ms: 2000,
    text: "Wir → Furia · użyj Furii podczas Wiru, by skrócić odnowienie Furii o 2 s." },
} as const;

export function forgeTrait(item: Item) {
  if (item.slot === "weapon" && item.name === streetPieces.weapon) return "Furia → Fala · +5% obrażeń Fali podczas Furii.";
  if (item.slot === "amulet" && item.name === rusalkaPieces.amulet) return "Wir → Fala · odnowienie Fali −1 s podczas Wiru.";
  return Object.values(chains).find(chain => chain.slot === item.slot && chain.name === item.name)?.text;
}

export function forgeBudget(item: Item) {
  if (!Number.isInteger(item.level) || item.level < 0) return 0;
  let total = 0;
  for (let level = item.level; level < 5; level++) total += upgradeCost({ ...item, level });
  return total;
}

export function activeChain(state: GameState, id: SkillId, now: number) {
  if (id === "fala") return;
  const chain = chains[id];
  const item = state.equipped[chain.slot];
  if (item && item.level >= 5 && item.name === chain.name && isActive(state.skills[chain.requires], now)) return chain;
}
