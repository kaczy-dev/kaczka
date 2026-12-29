import type { Path } from "./campaignMastery";

export const finishers = {
  rhythm: { name: "Bis Niebuszewa", cue: "Bis!", bonus: "Fala −4 s", damage: 1, refund: 4000 },
  wave: { name: "Przełom Odry", cue: "Przełom!", bonus: "Obrażenia Fali +12%", damage: 1.12, refund: 0 },
  counter: { name: "Hak portowy", cue: "Hak!", bonus: "Po kontrze na bossie · obrażenia Fali +18%", damage: 1.18, refund: 0 },
} as const satisfies Record<Path, { name:string; cue:string; bonus:string; damage:number; refund:number }>;
