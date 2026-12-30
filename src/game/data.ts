import { streetPieces } from "./streetSet";
import { rusalkaPieces } from "./rusalkaSet";

export type Tier = "common" | "rare" | "epic" | "duck";
export type Slot = "weapon" | "helmet" | "armor" | "amulet";
export type MobArt = "chick" | "mallard" | "pigeon" | "gull" | "guard" | "archer" | "cloak";

export interface Mob {
  name: string;
  emoji: string;
  art?: MobArt;
  variant?: "mud" | "knight" | "dark" | "royal" | "mage" | "ticket" | "loop-pigeon" | "docker" | "squire" | "jester" | "market" | "crate" | "suit" | "regular";
  hpMul: number;
  goldMul: number;
  xpMul: number;
}

export interface Zone {
  id: number;
  name: string;
  landmark?: "waly-chrobrego" | "park-kasprowicza" | "lucznicza" | "dworzec-niebuszewo" | "lasztownia" | "zamek" | "szmaragdowe" | "quistorp" | "manhattan" | "pub-klatka-43";
  passport?: false;
  place?: string;
  waveWeakness?: "opening" | "crossing" | "finisher";
  furyWhileExposed?: number;
  souvenirs?: Partial<Record<Slot, string[]>>;
  unlockLevel: number;
  baseHp: number;
  baseGold: number;
  baseXp: number;
  mobs: Mob[];
  boss: Mob;
}

export const ZONES: Zone[] = [
  {
    id: 0, name: "Wały Chrobrego", landmark: "waly-chrobrego", unlockLevel: 1,
    place: "Tarasy nad Odrą", waveWeakness: "opening",
    baseHp: 20, baseGold: 3, baseXp: 6,
    mobs: [
      { name: "Kacze Pisklę", emoji: "🐤", art: "chick", hpMul: 1, goldMul: 1, xpMul: 1 },
      { name: "Mała Kaczka", emoji: "🦆", art: "mallard", hpMul: 1.2, goldMul: 1.1, xpMul: 1.1 },
    ],
    boss: { name: "Strażnik Nabrzeża", emoji: "🦢", hpMul: 8, goldMul: 6, xpMul: 5 },
  },
  {
    id: 1, name: "Park Kasprowicza", landmark: "park-kasprowicza", unlockLevel: 5,
    souvenirs: { armor: [rusalkaPieces.armor], amulet: [rusalkaPieces.amulet] },
    place: "Mostek nad Rusałką", waveWeakness: "finisher",
    baseHp: 80, baseGold: 9, baseXp: 14,
    mobs: [
      { name: "Bojowa Kaczka", emoji: "🦆", art: "guard", hpMul: 1, goldMul: 1, xpMul: 1 },
      { name: "Błotny Kaczor", variant: "mud", emoji: "🦆", art: "mallard", hpMul: 1.4, goldMul: 1.2, xpMul: 1.2 },
    ],
    boss: { name: "Opiekun Rusałki", emoji: "🦆", hpMul: 10, goldMul: 7, xpMul: 6 },
  },
  {
    id: 2, name: "ul. Łucznicza", landmark: "lucznicza", unlockLevel: 12,
    place: "Niebuszewo · Łucznicza 43", waveWeakness: "crossing",
    souvenirs: { weapon: [streetPieces.weapon], amulet: ["Brelok z pasztecikiem", "Bilet z pętli na Orzeszkowej"] },
    baseHp: 280, baseGold: 22, baseXp: 32,
    mobs: [
      { name: "Kaczy Zbój", emoji: "🦆", art: "cloak", hpMul: 1, goldMul: 1, xpMul: 1 },
      { name: "Łucznik Kaczy", emoji: "🏹", art: "archer", hpMul: 1.3, goldMul: 1.3, xpMul: 1.2 },
    ],
    boss: { name: "Łucznik z Niebuszewa", emoji: "🏹", hpMul: 12, goldMul: 9, xpMul: 8 },
  },
  {
    id: 3, name: "Jezioro Szmaragdowe", landmark: "szmaragdowe", unlockLevel: 22,
    place: "Zdroje · Puszcza Bukowa", waveWeakness: "opening",
    souvenirs: { armor: ["Pancerz Czarnodziobego"], amulet: ["Szmaragd z Puszczy Bukowej"] },
    baseHp: 900, baseGold: 55, baseXp: 70,
    mobs: [
      { name: "Kaczy Rycerz", variant: "knight", emoji: "🛡️", art: "guard", hpMul: 1, goldMul: 1, xpMul: 1 },
      { name: "Mroczna Kaczka", variant: "dark", emoji: "🦇", art: "cloak", hpMul: 1.5, goldMul: 1.4, xpMul: 1.3 },
    ],
    boss: { name: "Rycerz Czarnodzioby", emoji: "⚔️", hpMul: 14, goldMul: 11, xpMul: 10 },
  },
  {
    id: 4, name: "Wieża Quistorpa", landmark: "quistorp", unlockLevel: 35,
    place: "Wzgórze Arkony · Las Arkoński", waveWeakness: "finisher",
    souvenirs: { helmet: ["Korona z Wzgórza Arkony"], weapon: ["Berło Króla Kaczora"] },
    baseHp: 3200, baseGold: 140, baseXp: 160,
    mobs: [
      { name: "Strażnik Króla", variant: "royal", emoji: "👑", art: "guard", hpMul: 1, goldMul: 1, xpMul: 1 },
      { name: "Kaczy Mag", variant: "mage", emoji: "🔮", art: "cloak", hpMul: 1.6, goldMul: 1.5, xpMul: 1.4 },
    ],
    boss: { name: "KRÓL KACZOR", emoji: "👑", hpMul: 18, goldMul: 16, xpMul: 14 },
  },
  {
    id: 5, name: "Dworzec Niebuszewo", landmark: "dworzec-niebuszewo", unlockLevel: 1,
    place: "Pętla przy Orzeszkowej", waveWeakness: "crossing",
    baseHp: 20, baseGold: 3, baseXp: 6,
    mobs: [
      { name: "Gołąb z pętli", variant: "loop-pigeon", emoji: "🐦", art: "pigeon", hpMul: 0.9, goldMul: 1, xpMul: 1 },
      { name: "Kaczor bez biletu", variant: "ticket", emoji: "🎫", art: "mallard", hpMul: 1.3, goldMul: 1.1, xpMul: 1.1 },
    ],
    boss: { name: "Zawiadowca Piórko", emoji: "🪿", hpMul: 8, goldMul: 6, xpMul: 5 },
    souvenirs: {
      weapon: ["Dziurkacz konduktora"], helmet: ["Czapka zawiadowcy z Niebuszewa"],
      armor: ["Kurtka motorniczego"], amulet: ["Bilet z pętli na Orzeszkowej"],
    },
  },
  {
    id: 6, name: "Łasztownia", landmark: "lasztownia", unlockLevel: 5,
    place: "Nabrzeże Starówka · Dźwigozaury", waveWeakness: "opening",
    baseHp: 80, baseGold: 9, baseXp: 14,
    mobs: [
      { name: "Mewa z nabrzeża", emoji: "🪶", art: "gull", hpMul: 0.9, goldMul: 1, xpMul: 1 },
      { name: "Kaczor doker", variant: "docker", emoji: "⚓", art: "mallard", hpMul: 1.5, goldMul: 1.2, xpMul: 1.2 },
    ],
    boss: { name: "Mechaniczny Dźwigozaur", emoji: "🦕", hpMul: 11, goldMul: 7, xpMul: 6 },
    souvenirs: { weapon: ["Hak Dźwigozaura"], amulet: ["Zawieszka z puszki paprykarza"] },
  },
  {
    id: 7, name: "Zamek Książąt Pomorskich", landmark: "zamek", unlockLevel: 12,
    place: "Duży Dziedziniec · Wieża Zegarowa", waveWeakness: "finisher",
    baseHp: 280, baseGold: 22, baseXp: 32,
    mobs: [
      { name: "Kaczy giermek", variant: "squire", emoji: "🛡️", art: "guard", hpMul: 1, goldMul: 1, xpMul: 1 },
      { name: "Błazen spod zegara", variant: "jester", emoji: "🃏", art: "cloak", hpMul: 1.4, goldMul: 1.3, xpMul: 1.2 },
    ],
    boss: { name: "Gryf z Wieży Zegarowej", emoji: "🦅", hpMul: 13, goldMul: 9, xpMul: 8 },
    souvenirs: { helmet: ["Hełm z gryfem"], amulet: ["Medalion Wieży Zegarowej"] },
  },
  {
    id: 8, name: "Manhattan", landmark: "manhattan", unlockLevel: 5, passport: false,
    place: "Targowisko przy Staszica", waveWeakness: "opening",
    baseHp: 80, baseGold: 9, baseXp: 14,
    mobs: [
      { name: "Gołąb spod markizy", variant: "market", emoji: "🐦", art: "pigeon", hpMul: 1, goldMul: 1, xpMul: 1 },
      { name: "Kaczor od skrzynek", variant: "crate", emoji: "🥬", art: "mallard", hpMul: 1.4, goldMul: 1.25, xpMul: 1.2 },
    ],
    boss: { name: "Król Straganów", emoji: "🦆", hpMul: 11, goldMul: 7, xpMul: 6 },
    souvenirs: { helmet: ["Czapka licytatora"], weapon: ["Mosiężna waga"], amulet: ["Żeton sprzedawcy"] },
  },
  {
    id: 9, name: "Pub Klatka 43", landmark: "pub-klatka-43", unlockLevel: 12, passport: false,
    place: "Łucznicza 43 · Wnętrze pubu", waveWeakness: "finisher", furyWhileExposed: 20,
    baseHp: 280, baseGold: 22, baseXp: 32,
    mobs: [
      { name: "Kaczor z rezerwacji", variant: "suit", emoji: "🐤", art: "chick", hpMul: 1, goldMul: 1, xpMul: 1 },
      { name: "Stały bywalec", variant: "regular", emoji: "🦆", art: "mallard", hpMul: 1.4, goldMul: 1.3, xpMul: 1.2 },
    ],
    boss: { name: "Bramkarz z Klatki", emoji: "🦆", hpMul: 13, goldMul: 9, xpMul: 8 },
    souvenirs: { weapon: ["Otwieracz bramkarza"], helmet: [streetPieces.helmet], armor: ["Kurtka bramkarza"], amulet: ["Brelok Klatki 43"] },
  },
];

export const ZONES_BY_LEVEL = [...ZONES].sort((a, b) => a.unlockLevel - b.unlockLevel);
const zoneLevels = [...new Set(ZONES_BY_LEVEL.map(zone => zone.unlockLevel))];
export const MAX_ZONE_TIER = zoneLevels.length - 1;

/** Równoległe trasy tego samego poziomu dzielą próg dostępu oraz siłę łupu. */
export function zoneTier(zone: Zone) {
  return zoneLevels.indexOf(zone.unlockLevel);
}

export const MOBS_PER_BOSS = 10;

export const TIER_INFO: Record<Tier, { label: string; color: string; glow: string; mul: number; weight: number }> = {
  common: { label: "Pospolity",   color: "text-muted-foreground", glow: "tier-glow-common", mul: 1,   weight: 70 },
  rare:   { label: "Rzadki",      color: "text-rare",             glow: "tier-glow-rare",   mul: 1.6, weight: 22 },
  epic:   { label: "Epicki",      color: "text-epic",             glow: "tier-glow-epic",   mul: 2.4, weight: 7  },
  duck:   { label: "Legendarny",  color: "text-duck",             glow: "tier-glow-duck",   mul: 4,   weight: 1  },
};

export const SLOT_INFO: Record<Slot, { label: string; emoji: string }> = {
  weapon: { label: "Broń", emoji: "⚔️" },
  helmet: { label: "Hełm", emoji: "🪖" },
  armor:  { label: "Zbroja", emoji: "🛡️" },
  amulet: { label: "Amulet", emoji: "📿" },
};

export const ITEM_NAMES: Record<Slot, string[]> = {
  weapon: ["Dziób Wojny", "Pióropuszna Klinga", "Kaczy Młot", "Bagienna Włócznia", "Złoty Dziób"],
  helmet: ["Hełm Kaczora", "Korona Piór", "Czapa Mchu", "Stalowa Czapa"],
  armor:  ["Pióro-Zbroja", "Pancerz Bagien", "Kolczuga Kacza", "Płaszcz Trzcin"],
  amulet: ["Amulet Stawu", "Talizman Pióra", "Złote Jajko", "Oko Kaczora"],
};

export interface Item {
  id: string;
  slot: Slot;
  name: string;
  tier: Tier;
  level: number;        // upgrade level +0..+10
  baseStat: number;     // raw stat at +0
  itemLevel: number;    // generation power (zone-based)
  saleLocked?: boolean;
  gem?: "amber" | "emerald";
  imprint?: "tempo" | "tide";
}

export const MAX_UPGRADE = 10;

export function itemStat(item: Item): number {
  // weapon = click damage bonus, helmet/armor/amulet = dps bonus + small click
  const upMul = 1 + item.level * 0.1;
  return Math.round(item.baseStat * TIER_INFO[item.tier].mul * upMul);
}

export function upgradeCost(item: Item): number {
  return Math.round(15 * Math.pow(1.6, item.level) * (1 + item.itemLevel * 0.5) * TIER_INFO[item.tier].mul);
}

export function xpForLevel(level: number): number {
  return Math.round(20 * Math.pow(1.35, level - 1));
}

export function rollTier(rnd: () => number = Math.random): Tier {
  const total = Object.values(TIER_INFO).reduce((a, b) => a + b.weight, 0);
  let r = rnd() * total;
  for (const [tier, info] of Object.entries(TIER_INFO)) {
    if (r < info.weight) return tier as Tier;
    r -= info.weight;
  }
  return "common";
}

export const NORMAL_DROP_CHANCE = 0.18;
export const BOSS_LEGENDARY_CHANCE = 0.05;

/** Bazowa, uczciwa wartość oczekiwana bez bonusów afiksów. */
export function expectedLegendariesPer1000(): number {
  const normalShare = (MOBS_PER_BOSS - 1) / MOBS_PER_BOSS;
  const bossShare = 1 / MOBS_PER_BOSS;
  const legendaryTierChance = TIER_INFO.duck.weight /
    Object.values(TIER_INFO).reduce((sum, info) => sum + info.weight, 0);
  return 1000 * (
    normalShare * NORMAL_DROP_CHANCE * legendaryTierChance +
    bossShare * BOSS_LEGENDARY_CHANCE
  );
}

export function generateItem(zoneId: number, forcedSlot?: Slot, forcedTier?: Tier): Item {
  const slots: Slot[] = ["weapon", "helmet", "armor", "amulet"];
  const slot = forcedSlot ?? slots[Math.floor(Math.random() * slots.length)];
  const tier = forcedTier ?? rollTier();
  const zone = ZONES[zoneId];
  const rank = zoneTier(zone);
  const names = zone.souvenirs?.[slot] ?? ITEM_NAMES[slot];
  const name = names[Math.floor(Math.random() * names.length)];
  const itemLevel = rank + 1;
  const baseStat = Math.round((3 + rank * 2) * (0.9 + Math.random() * 0.4));
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    slot, name, tier, level: 0, baseStat, itemLevel,
  };
}

// ---------- Warianty mobów (afiksy / elity) ----------
export type AffixId = "swift" | "armored" | "golden" | "elite" | "gilded-boss";

export interface MobAffix {
  id: AffixId;
  label: string;
  emoji: string;
  /** Waga losowania (im większa, tym częstszy). */
  weight: number;
  hpMul: number;
  goldMul: number;
  xpMul: number;
  /** Dodatkowa szansa na drop (0..1). */
  dropBonus: number;
  desc: string;
}

export const MOB_AFFIXES: MobAffix[] = [
  { id: "swift",   label: "Chyży",     emoji: "💨", weight: 10, hpMul: 0.6, goldMul: 0.9, xpMul: 1.2, dropBonus: 0,    desc: "Mało HP, więcej XP." },
  { id: "armored", label: "Pancerny",  emoji: "🪨", weight: 8,  hpMul: 2.2, goldMul: 1.8, xpMul: 1.6, dropBonus: 0.12, desc: "Twardy, ale sowicie płaci." },
  { id: "golden",  label: "Złoty",     emoji: "🪙", weight: 5,  hpMul: 1.3, goldMul: 4,   xpMul: 1,   dropBonus: 0.05, desc: "Sakiewka pełna złota." },
  { id: "elite",   label: "ELITA",     emoji: "☠️", weight: 3,  hpMul: 3.5, goldMul: 3,   xpMul: 3,   dropBonus: 0.5,  desc: "Groźny wariant — świetne łupy." },
];

export const GILDED_BOSS_AFFIX = {
  id: "gilded-boss",
  label: "Pozłacany boss",
  emoji: "🪙",
  weight: 0,
  hpMul: 1.5,
  goldMul: 2,
  xpMul: 1,
  dropBonus: 0,
  desc: "O 50% więcej HP i dwa razy więcej złota za pokonanie.",
} as const satisfies MobAffix;

export const AFFIX_BY_ID: Record<AffixId, MobAffix> = [...MOB_AFFIXES, GILDED_BOSS_AFFIX].reduce(
  (affixes, affix) => ({ ...affixes, [affix.id]: affix }),
  {} as Record<AffixId, MobAffix>,
);

/** Pierwszy i drugi boss są zwykli. Co trzecia runda ma pozłacanego bossa. */
export function bossAffix(roundsWon: number): AffixId | null {
  return (roundsWon + 1) % 3 === 0 ? GILDED_BOSS_AFFIX.id : null;
}

/** Bazowa szansa, że mob dostanie afiks (rośnie ze strefą). */
export function affixChance(zoneId: number): number {
  return Math.min(0.45, 0.15 + zoneTier(ZONES[zoneId]) * 0.05);
}

export function rollAffix(zoneId: number, rnd: () => number = Math.random): AffixId | null {
  if (rnd() > affixChance(zoneId)) return null;
  const total = MOB_AFFIXES.reduce((a, b) => a + b.weight, 0);
  let r = rnd() * total;
  for (const a of MOB_AFFIXES) {
    if (r < a.weight) return a.id;
    r -= a.weight;
  }
  return null;
}

export const NO_AFFIX = { hpMul: 1, goldMul: 1, xpMul: 1, dropBonus: 0 };
export function affixMods(id: AffixId | null) {
  return id ? AFFIX_BY_ID[id] : NO_AFFIX;
}
