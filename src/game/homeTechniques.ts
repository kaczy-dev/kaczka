export const techniques = {
  slap: "Z liścia",
  peck: "Dziobnięcie",
  kick: "Z buta",
  venom: "Jad",
  laugh: "Śmiech",
  soccer: "Soccer kick",
  headbutt: "Z bańki",
  uppercut: "Podbródkowy",
} as const;
export type Technique = keyof typeof techniques;
export type AttackMode = "auto" | Technique;
export const moves = Object.keys(techniques) as Technique[];
export const attackModes: AttackMode[] = ["auto", ...moves];

export function nextTechnique(mode: AttackMode, combo: number) {
  return mode === "auto" ? moves[combo % moves.length] : mode;
}

export function linkStrike(previous: Technique[], move: Technique, combo: number) {
  const chain = combo === 1 || previous.includes(move) ? [move] : [...previous, move];
  const bonus = chain.length === 3;
  return { bonus, chain: bonus ? [] : chain };
}
