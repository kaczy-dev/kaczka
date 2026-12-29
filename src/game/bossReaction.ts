import { MOBS_PER_BOSS, ZONES, type Zone } from "./data";

export const dodgeRecovery = 160;
export const counterWindow = 2000;
export const warningWindow = 900;
export const exposureWindow = 2000;
export const perfectWindow = 200;
export type Counter = boolean | "perfect" | "exposed";
export type DodgeSide = "left" | "right";
export type DodgeInput = DodgeSide | "tap";

export function gradeDodge(remaining: number): Counter {
  if (remaining <= 0 || remaining > warningWindow) return false;
  return remaining <= perfectWindow ? "perfect" : true;
}

export function resolveDodge(remaining: number, target: DodgeSide | undefined, input: DodgeInput) {
  const grade = gradeDodge(remaining);
  return {
    grade,
    target,
    direction: target ? input : undefined,
    directionBonus: !!grade && target === input,
  };
}

export function counterMultiplier(counter: Counter, directionBonus = false) {
  if (counter === "perfect") return directionBonus ? 1.7 : 1.6;
  if (counter === true) return directionBonus ? 1.45 : 1.35;
  return counter === "exposed" ? 1.25 : 1;
}

export type ReactionMove = {
  phaseNumber?: number;
  threshold: number;
  warning: string;
  missed: string;
  counter: string;
};

type ReactionConfig = ReactionMove & {
  kind: "hook" | "ticket" | "ripple" | "lantern" | "arrow" | "emerald" | "steam" | "clock" | "crate" | "foam";
  second?: ReactionMove;
  directions?: readonly [DodgeSide, DodgeSide, DodgeSide];
};

const reactions: Record<NonNullable<Zone["landmark"]>, ReactionConfig> = {
  "waly-chrobrego": {
    directions: ["right", "left", "right"],
    kind: "lantern", threshold: 0.8, warning: "Strażnik omiata nabrzeże światłem",
    missed: "Oświetlenie wliczone w cenę rejsu.", counter: "Lampę pożyczyłem od mewy. Reklamacje do niej!",
  },
  lucznicza: {
    directions: ["left", "right", "right"],
    kind: "arrow", threshold: 0.55, warning: "Łucznik naciąga cięciwę",
    missed: "Spokojnie, celowałem w domofon.", counter: "Na Łuczniczej nawet strzały stoją w korku!",
    second: { threshold: .25, warning: "Strzała odbija się od domofonu",
      missed: "Domofon prosi, żeby nie oddzwaniać.", counter: "Domofon odebrał. Strzała nie." },
  },
  szmaragdowe: {
    directions: ["right", "right", "left"],
    kind: "emerald", threshold: 0.7, warning: "Rycerz szykuje szmaragdowe cięcie",
    missed: "Ostrze tnie nawet zakwasy po spacerze.", counter: "To miało być cięcie, nie degustacja zbroi!",
  },
  quistorp: {
    directions: ["left", "left", "right"],
    kind: "steam", threshold: 0.45, warning: "Czajnik zaraz gwizdnie",
    missed: "Parzymy pod przykryciem. Korona też się liczy.", counter: "Kto zamawiał herbatę z kontrą?",
  },
  lasztownia: {
    directions: ["left", "right", "left"],
    kind: "hook", threshold: 0.7, warning: "Nadciąga hak",
    missed: "Hak poszedł po bułki.", counter: "Proszę nie stukać w kabinę!",
    second: { threshold: .35, warning: "Hak wraca po odbiciu",
      missed: "Ten kurs miał być bez przesiadek.", counter: "Hak wrócił na pusty peron." },
  },
  "dworzec-niebuszewo": {
    directions: ["right", "left", "left"],
    kind: "ticket", threshold: 0.5, warning: "Kontrola biletów",
    missed: "Bilet został w drugiej czapce.", counter: "To nie był przystanek na żądanie!",
    second: {
      threshold: 0.325,
      warning: "Kasownik wybija drugi takt",
      missed: "Skasowano bilet razem z czapką.",
      counter: "Kasownik zaliczył przesiadkę.",
    },
  },
  "park-kasprowicza": {
    directions: ["right", "left", "right"],
    kind: "ripple", threshold: 0.6, warning: "Fala spod mostku",
    missed: "Nie przewidziano kaloszy w regulaminie.", counter: "Ten mandat wypisuję wodoodpornym długopisem!",
  },
  zamek: {
    directions: ["left", "right", "left"],
    kind: "clock", threshold: 0.75, warning: "Gryf zamachuje się na wybicie godziny",
    missed: "Punktualność mamy w zamku, ale zegar nosi perukę.", counter: "Nie przewidziano dogrywki po gongu!",
    second: { threshold: .4, warning: "Gryf wybija drugi gong",
      missed: "Spóźnienie wpisane do kroniki.", counter: "Drugie bicie, pierwsza reklamacja." },
  },
  manhattan: {
    directions: ["right", "right", "left"],
    kind: "crate", threshold: 0.58, warning: "Skrzynka jedzie środkiem alei",
    missed: "Warzywa reklamacji nie przyjmują.", counter: "Skrzynka wróciła? A paragon jest?",
  },
  "pub-klatka-43": {
    directions: ["left", "left", "right"],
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

const finalWarnings: Record<ReactionConfig["kind"], string> = {
  hook: "Hak wraca nad nabrzeże",
  ticket: "Kontrola na ostatnim stopniu",
  ripple: "Wsteczna fala Rusałki",
  lantern: "Ostatni błysk latarni",
  arrow: "Rykoszet od domofonu",
  emerald: "Szmaragdowy półobrót",
  steam: "Czajnik zrywa pokrywkę",
  clock: "Gryf wybija trzynastą",
  crate: "Lawina skrzynek",
  foam: "Piana aż po sufit",
};

export function campaignMoves(config: ReactionConfig) {
  return masteryMoves(config).map((move, index) => ({
    ...move, phaseNumber: index + 1,
    warning: index === 2 ? finalWarnings[config.kind] : move.warning,
  }));
}

export function campaignDodgeTarget(config: ReactionConfig, move: ReactionMove) {
  const index = masteryMoves(config).findIndex(candidate => candidate.threshold === move.threshold);
  return config.directions?.[index];
}
