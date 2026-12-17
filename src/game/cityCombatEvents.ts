import type { Zone } from "./data";

type Landmark = NonNullable<Zone["landmark"]>;

const cityFightNames = {
  "waly-chrobrego": "Salut nad Odrą",
  "park-kasprowicza": "Echo nad Rusałką",
  lucznicza: "Doping spod 43",
  szmaragdowe: "Echo Puszczy Bukowej",
  quistorp: "Pobudka na wieży",
  "dworzec-niebuszewo": "Doping Portowców",
  lasztownia: "Sygnał Dźwigozaurów",
  zamek: "Pobudka na dziedzińcu",
  manhattan: "Poranny ruch na targu",
  "pub-klatka-43": "Doping spod baru",
} satisfies Record<Landmark, string>;

export const cityFuryBonus = 20;
export const cityEventStart = 40;
export const cityEventEnd = 80;

export function cityCombatEvent(landmark: Zone["landmark"], round: number, points: number, target: number) {
  if (!landmark || round < 2 || target <= 0) return null;
  const progress = points * 100;
  const timing = progress < cityEventStart * target ? "upcoming"
    : progress < cityEventEnd * target ? "active"
    : "passed";
  return { name: cityFightNames[landmark], timing };
}

export function portowcyDopingActive(
  landmark: Zone["landmark"],
  roundsWon: number,
  round: { points: number; target: number },
) {
  const supporterZone = landmark === "dworzec-niebuszewo" || landmark === "lucznicza" ||
    landmark === "pub-klatka-43";
  return supporterZone && cityCombatEvent(landmark, roundsWon + 1, round.points, round.target)?.timing === "active";
}
