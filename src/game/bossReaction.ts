import { MOBS_PER_BOSS, ZONES, type Zone } from "./data";

export const dodgeRecovery = 160;
export const counterWindow = 2000;
export const warningWindow = 900;
export const exposureWindow = 2000;
export const perfectWindow = 200;
export type Counter = boolean | "perfect" | "exposed";

export function gradeDodge(remaining: number): Counter {
  if (remaining <= 0 || remaining > warningWindow) return false;
  return remaining <= perfectWindow ? "perfect" : true;
}

export function counterMultiplier(counter: Counter) {
  return counter === "exposed" ? 1.25 : counter === "perfect" ? 1.6 : counter ? 1.35 : 1;
}

export type ReactionMove = {
  threshold: number;
  warning: string;
  missed: string;
  counter: string;
};

type ReactionConfig = ReactionMove & {
  kind: "hook" | "ticket" | "ripple" | "lantern" | "arrow" | "emerald" | "steam" | "clock" | "crate" | "foam";
  second?: ReactionMove;
};

const reactions: Record<NonNullable<Zone["landmark"]>, ReactionConfig> = {
  "waly-chrobrego": {
    kind: "lantern", threshold: 0.8, warning: "Strażnik omiata nabrzeże światłem",
    missed: "Oświetlenie wliczone w cenę rejsu.", counter: "Lampę pożyczyłem od mewy. Reklamacje do niej!",
  },
  lucznicza: {
    kind: "arrow", threshold: 0.55, warning: "Łucznik naciąga cięciwę",
    missed: "Spokojnie, celowałem w domofon.", counter: "Na Łuczniczej nawet strzały stoją w korku!",
    second: { threshold: .25, warning: "Strzała odbija się od domofonu",
      missed: "Domofon prosi, żeby nie oddzwaniać.", counter: "Domofon odebrał. Strzała nie." },
  },
  szmaragdowe: {
    kind: "emerald", threshold: 0.7, warning: "Rycerz szykuje szmaragdowe cięcie",
    missed: "Ostrze tnie nawet zakwasy po spacerze.", counter: "To miało być cięcie, nie degustacja zbroi!",
  },
  quistorp: {
    kind: "steam", threshold: 0.45, warning: "Czajnik zaraz gwizdnie",
    missed: "Parzymy pod przykryciem. Korona też się liczy.", counter: "Kto zamawiał herbatę z kontrą?",
  },
  lasztownia: {
    kind: "hook", threshold: 0.7, warning: "Nadciąga hak",
    missed: "Hak poszedł po bułki.", counter: "Proszę nie stukać w kabinę!",
    second: { threshold: .35, warning: "Hak wraca po odbiciu",
      missed: "Ten kurs miał być bez przesiadek.", counter: "Hak wrócił na pusty peron." },
  },
  "dworzec-niebuszewo": {
    kind: "ticket", threshold: 0.5, warning: "Kontrola biletów",
    missed: "Bilet został w drugiej czapce.", counter: "To nie był przystanek na żądanie!",
  },
  "park-kasprowicza": {
    kind: "ripple", threshold: 0.6, warning: "Fala spod mostku",
    missed: "Nie przewidziano kaloszy w regulaminie.", counter: "Ten mandat wypisuję wodoodpornym długopisem!",
  },
  zamek: {
    kind: "clock", threshold: 0.75, warning: "Gryf zamachuje się na wybicie godziny",
    missed: "Punktualność mamy w zamku, ale zegar nosi perukę.", counter: "Nie przewidziano dogrywki po gongu!",
    second: { threshold: .4, warning: "Gryf wybija drugi gong",
      missed: "Spóźnienie wpisane do kroniki.", counter: "Drugie bicie, pierwsza reklamacja." },
  },
  manhattan: {
    kind: "crate", threshold: 0.58, warning: "Skrzynka jedzie środkiem alei",
    missed: "Warzywa reklamacji nie przyjmują.", counter: "Skrzynka wróciła? A paragon jest?",
  },
  "pub-klatka-43": {
    kind: "foam", threshold: 0.72, warning: "Bramkarz szykuje fontannę piany",
    missed: "Za pianę doliczam podkładkę.", counter: "Tego uniku nie ma w karcie!",
  },
};

export function bossReaction(zoneId: number, mobIndex: number) {
  if (mobIndex !== MOBS_PER_BOSS - 1) return;
  const place = ZONES[zoneId]?.landmark;
  if (place) return reactions[place];
}

export function crossedReactionThreshold(before: number, health: number, threshold: number) {
  return health > 0 && before > threshold && health <= threshold;
}

export function crossedBossMove(config: ReactionConfig, before: number, health: number) {
  if (crossedReactionThreshold(before, health, config.threshold)) return config;
  if (config.second && crossedReactionThreshold(before, health, config.second.threshold)) return config.second;
}

export function masteryMoves(config: ReactionConfig): ReactionMove[] {
  const followUp = config.second ?? { ...config, threshold: config.threshold * .65 };
  return [config, followUp, { ...config, threshold: followUp.threshold * .55 }];
}
