import { MOBS_PER_BOSS, ZONES, type Mob } from "./data";

type AttackContext = { combo: number; critical: boolean; fury: boolean; health: number };
type EnemyPhase = {
  title: string;
  hint: string;
  quip?: string;
  tone?: "guarded" | "exposed";
  multiplier?: (attack: AttackContext) => number;
  waveBonus?: number;
  criticalChanceBonus?: number;
};

type EnemyTrait = EnemyPhase | ((health: number) => EnemyPhase);

const traits: Partial<Record<NonNullable<Mob["variant"]>, EnemyTrait>> = {
  mud: (health) =>
    health > 0.45
      ? {
          title: "Błotna maseczka",
          hint: "Atak −15%. Od 45% HP błoto odpada.",
          tone: "guarded",
          multiplier: () => 0.85,
        }
      : {
          title: "Kąpiel skończona!",
          hint: "Atak +25%. Same czyste piórka.",
          tone: "exposed",
          multiplier: () => 1.25,
        },
  knight: (health) =>
    health > 0.55
      ? {
          title: "Garnek zamiast hełmu",
          hint: "Atak −20%. Furia omija osłonę.",
          tone: "guarded",
          multiplier: ({ fury }) => (fury ? 1 : 0.8),
        }
      : {
          title: "Garnek spadł",
          hint: "Furia zadaje o 25% więcej.",
          tone: "exposed",
          multiplier: ({ fury }) => (fury ? 1.25 : 1),
        },
  mage: (health) => {
    if (health > 0.7)
      return { title: "Kula z przeceny", hint: "Przy 40–70% HP kula wzmacnia Falę." };
    if (health < 0.4) return { title: "Kula się potoczyła", hint: "Premia do Fali wygasła." };
    return {
      title: "Kula iskrzy!",
      hint: "Złota Fala zadaje o 50% więcej.",
      tone: "exposed",
      waveBonus: 1.5,
    };
  },
  market: (health) =>
    health > 0.6
      ? {
          title: "Proszę się nie pchać",
          hint: "Gołąb chowa się za markizą. Atak −15%.",
          tone: "guarded",
          multiplier: () => 0.85,
        }
      : {
          title: "Markiza odleciała!",
          hint: "Krytyk lub combo 5+ zadaje o 30% więcej.",
          tone: "exposed",
          multiplier: ({ critical, combo }) => (critical || combo >= 5 ? 1.3 : 1),
        },
  "loop-pigeon": (health) => health > 0.5
    ? { title: "Lądowanie na pętli", hint: "Przy połowie HP gołąb odsłoni pióra." }
    : {
      title: "Pióra na peronie",
      hint: "Ręczne ataki zadają o 15% więcej.",
      tone: "exposed",
      multiplier: () => 1.15,
    },
  ticket: (health) => ({
    title: health <= 0.3 ? "Gdzie ja mam ten bilet?" : "Kontrola biletów",
    hint: "Atak +25% przy combo 5+ lub od 30% HP w dół.",
    tone: health <= 0.3 ? "exposed" : undefined,
    multiplier: ({ combo, health }) => (combo >= 5 || health <= 0.3 ? 1.25 : 1),
  }),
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

type Landmark = NonNullable<(typeof ZONES)[number]["landmark"]>;

const bossTraits: Partial<Record<Landmark, (health: number) => EnemyPhase | undefined>> = {
  "waly-chrobrego": (health) => {
    if (health > 0.65)
      return { title: "Latarnia na służbie", hint: "Przy 45–65% HP światło zdradzi słaby punkt." };
    if (health < 0.45) return undefined;
    return {
      title: "Latarnia wszystko zdradziła!",
      hint: "Szansa na krytyk +20 pkt proc.",
      quip: "Kto zapalił?! Miałem być tajemniczy.",
      tone: "exposed",
      criticalChanceBonus: 0.2,
    };
  },
  lucznicza: (health) => {
    if (health < 0.8) return undefined;
    return {
      title: "Kołczan na supeł",
      hint: "Od 80% HP w górę Furia lub combo 5+ daje +20% obrażeń.",
      quip: "Kto mi zawiązał strzały na kokardkę?",
      tone: "exposed",
      multiplier: ({ combo, fury }) => (fury || combo >= 5 ? 1.2 : 1),
    };
  },
  "dworzec-niebuszewo": (health) =>
    health > 0.2
      ? {
          title: "Bilet do kontroli",
          hint: "Przy 20% HP Zawiadowca zgubi bilet i odsłoni się na Falę.",
        }
      : {
          title: "Bilet odleciał!",
          hint: "Złota Fala zadaje o 50% więcej.",
          quip: "Chwileczkę, sam sobie muszę wypisać mandat.",
          tone: "exposed",
          waveBonus: 1.5,
        },
  "pub-klatka-43": (health) => {
    if (health > 0.6)
      return { title: "Nalewak gotowy", hint: "Między 40% a 60% HP piana osłoni bramkarza." };
    if (health < 0.4) return undefined;
    return {
      title: "Piana po sam dziób",
      hint: "Zwykły atak −20%. Furia i krytyki przebijają pianę.",
      quip: "Kto zamawiał pianę po sam dziób?",
      tone: "guarded",
      multiplier: ({ critical, fury }) => (critical || fury ? 1 : 0.8),
    };
  },
  quistorp: (health) => {
    if (health > 0.7)
      return { title: "Królewska herbata", hint: "Między 55% a 70% HP para wzmocni Falę." };
    if (health < 0.55) return undefined;
    return {
      title: "Król przechylił czajnik!",
      hint: "Złota Fala zadaje o 50% więcej.",
      quip: "Herbata miała być z cytryną, nie z falą!",
      tone: "exposed",
      waveBonus: 1.5,
    };
  },
  szmaragdowe: (health) => {
    if (health > 0.5)
      return { title: "Połysk zbroi", hint: "Przy połowie HP polerowana zbroja straci połysk." };
    return {
      title: "Zbroja do polerki",
      hint: "Ataki pod Furią zadają o 20% więcej.",
      quip: "Tyle pasty. I cała robota na nic.",
      tone: "exposed",
      multiplier: ({ fury }) => (fury ? 1.2 : 1),
    };
  },
  zamek: (health) => {
    if (health > 0.65)
      return { title: "Gryf pilnuje zegara", hint: "Między 45% a 65% HP sprawdzi godzinę." };
    if (health < 0.45) return undefined;
    return {
      title: "Która to godzina?",
      hint: "Gryf zerka na zegar. Krytyk zadaje o 30% więcej.",
      quip: "O nie. Zaraz zamykają zamek.",
      tone: "exposed",
      multiplier: ({ critical }) => (critical ? 1.3 : 1),
    };
  },
  "park-kasprowicza": (health) =>
    health > 0.35
      ? { title: "Mandat za karmienie kaczek", hint: "Przy 35% HP Opiekun zgubi bloczek." }
      : {
          title: "Bloczek w Rusałce!",
          hint: "Ataki pod Furią zadają o 25% więcej.",
          quip: "Kaczki, oddajcie bloczek. Zrobimy ugodę!",
          tone: "exposed",
          multiplier: ({ fury }) => (fury ? 1.25 : 1),
        },
  lasztownia: (health) => {
    if (health > 0.65)
      return { title: "Przegląd techniczny", hint: "Pancerz zamknie się przy 65% HP." };
    if (health <= 0.2)
      return {
        title: "Gwarancja wygasła!",
        hint: "Zwykłe ciosy zadają o 25% więcej.",
        quip: "A gwarancja była do wczoraj…",
        tone: "exposed",
        multiplier: ({ critical }) => (critical ? 1 : 1.25),
      };
    if (health < 0.4) return { title: "Brak części zamiennych", hint: "Pancerz odpadł." };
    return {
      title: "Tryb konserwacji",
      hint: "Zwykły atak −20%. Krytyk przebija pancerz i zadaje +20%.",
      quip: "Proszę poczekać. Wgrywam łatkę na dziób.",
      tone: "guarded",
      multiplier: ({ critical }) => (critical ? 1.2 : 0.8),
    };
  },
  manhattan: (health) =>
    health > 0.3
      ? { title: "Dotykać tylko wzrokiem", hint: "Przy 30% HP zacznie się wyprzedaż." }
      : {
          title: "Wyprzedaż przed zamknięciem!",
          hint: "Zwykłe ataki zadają o 30% więcej.",
          quip: "Dwa ciosy w cenie jednego! Chwila…",
          tone: "exposed",
          multiplier: ({ critical }) => (critical ? 1 : 1.3),
        },
};

type Target = { zoneId: number; mobIndex: number; mobHp: number; mobMaxHp: number };

export function enemyPhase({ zoneId, mobIndex, mobHp, mobMaxHp }: Target): EnemyPhase | undefined {
  if (mobHp <= 0 || mobMaxHp <= 0) return;
  const { landmark, mobs } = ZONES[zoneId];
  const health = mobHp / mobMaxHp;
  if (mobIndex === MOBS_PER_BOSS - 1) return landmark ? bossTraits[landmark]?.(health) : undefined;
  const variant = mobs[mobIndex % mobs.length].variant;
  const trait = variant ? traits[variant] : undefined;
  return typeof trait === "function" ? trait(health) : trait;
}
