import type { Mob } from "./data";

type AttackContext = { combo: number; critical: boolean; fury: boolean; health: number };
type EnemyTrait = {
  title: string;
  hint: string;
  multiplier: (attack: AttackContext) => number;
};

const traits: Partial<Record<NonNullable<Mob["variant"]>, EnemyTrait>> = {
  ticket: {
    title: "Kontrola biletów",
    hint: "Atak +25% przy combo 5+ lub od 30% HP w dół.",
    multiplier: ({ combo, health }) => (combo >= 5 || health <= 0.3 ? 1.25 : 1),
  },
  docker: {
    title: "Hej, to mój paprykarz!",
    hint: "Krytyki zadają o 25% więcej.",
    multiplier: ({ critical }) => (critical ? 1.25 : 1),
  },
  jester: {
    title: "Drzemka po bisie",
    hint: "Od połowy HP ataki zadają o 20% więcej.",
    multiplier: ({ health }) => (health <= 0.5 ? 1.2 : 1),
  },
  crate: {
    title: "Kapusta w opałach",
    hint: "Ataki pod Furią zadają o 20% więcej.",
    multiplier: ({ fury }) => (fury ? 1.2 : 1),
  },
  regular: {
    title: "Kufel ochronny",
    hint: "Przy pełnym HP zwykły atak zadaje o 20% mniej. Krytyk przebija osłonę.",
    multiplier: ({ health, critical }) => (health === 1 && !critical ? 0.8 : 1),
  },
};

export function enemyTrait(mob: Mob) {
  return mob.variant ? traits[mob.variant] : undefined;
}
