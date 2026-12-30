import { openingEvolution } from "./campaignEvolutions";
import { hasSocket, readBranches, type Branch, type Branches } from "./campaignBranches";
import { legendaryRecipe } from "./campaignLegends";
import { activeChain, forgeBudget } from "./campaignForge";
import { counterMultiplier, type Counter } from "./bossReaction";
import { activePath, paths, advanceMastery, pathLevel, readMastery, readPath, recordStrike, type Mastery, type Path } from "./campaignMastery";
import { enemyPhase } from "./enemyTraits";
import { extendRusalkaWhirlwind, rusalkaSetCount } from "./rusalkaSet";
import { banks, applyPendingLoadout, captureLoadout, readLoadouts, type Bank, type Loadouts } from "./loadouts";
import { campaignTalentLevel, campaignTalents, type CampaignTalent } from "./campaignTalents";
import { campaignWave } from "./campaignWave";
import { campaignTalentTiers, readAdvancedCampaignTalents, talentCooldownReduction, type AdvancedCampaignTalents } from "./campaignTalents";
import { brokenEquipmentSet, portSetCount, type PortRewardSlot } from "./portSet";
import { missingSetPieces, readSetReward, setRewardForLandmark, setRewardWins, setRewardZone, type SetRewardKey, type SetRewardProgress } from "./setRewards";
import { furyStyles, triggerFury, waveStyles, whirlwindProfile, type FuryStyle, type WaveStyle, type WhirlwindStyle } from "./skills";
import { useEffect, useReducer, useRef, useState } from "react";
import { ZONES, ZONES_BY_LEVEL, zoneTier, MOBS_PER_BOSS, NORMAL_DROP_CHANCE, BOSS_LEGENDARY_CHANCE, GILDED_BOSS_AFFIX, generateItem, itemStat, upgradeCost, xpForLevel, rollAffix, bossAffix, affixMods, AFFIX_BY_ID, type AffixId, type Item, type Slot, type Tier } from "./data";
import { emptyPrestige, prestigeMultiplier, prestigePointsFor, canPrestige, PRESTIGE_HISTORY_MAX, type PrestigeState, type PrestigeEntry } from "./prestige";
import { ACHIEVEMENTS, findNewlyUnlocked } from "./achievements";
import { SKILL_BY_ID, emptySkills, activeMultipliers, waveDamageMultiplier, goldenWaveWindow, isActive, isReady, startSkill, type SkillId, type SkillsState } from "./skills";
import { cityCombatEvent, cityFuryBonus } from "./cityCombatEvents";
import { emptyDaily, rollDailyQuests, todayKey, isQuestComplete, isYesterday, templateFor, type DailyState } from "./quests";
import { formatDuration, trackEvent } from "./events";
import { readRoundHistory, readSavedGame, ROUND_HISTORY_LIMIT, SAVE_VERSION, type RoundReward } from "./savedGame";
import { collectExpeditionPostcards, currentExpedition, expeditionRewards, expeditionWeek, type ExpeditionPostcard, type ExpeditionState } from "./expedition";
import { PASSPORT_REWARD, PASSPORT_ZONES, readCityStamps } from "./cityPassport";

export interface PlayerStats {
  strength: number;
  dexterity: number;
  vitality: number;
}

export interface ShopOffer {
  id: string;
  item: Item;
  price: number;
}

export function planBulkPurchase(shop: readonly ShopOffer[], gold: number) {
  const offers: ShopOffer[] = [];
  let remaining = gold;
  for (const offer of [...shop].sort((a, b) => a.price - b.price)) {
    if (offer.price > remaining) break;
    offers.push(offer);
    remaining -= offer.price;
  }
  return { offers, remaining, total: gold - remaining };
}

export interface LifetimeTotals {
  clicks: number;
  kills: number;
  bossKills: number;
  goldEarned: number;
  critHits: number;
  dmgDealt: number;
  playSeconds: number;
  skillCasts: number;
  furyWaves: number;
  /** v4: liczba zdobytych dropów (do misji dziennych). */
  drops: number;
  /** Wszystkie faktycznie wylosowane legendarne przedmioty, także offline. */
  legendaryDrops: number;
  /** v4: liczba wykonanych ulepszeń. */
  upgrades: number;
  /** v7: wygrane rundy (pokonany boss po zebraniu progu punktów). */
  roundsWon: number;
}

/** v7: runda = zbieranie punktów za moby aż do progu, potem walka z bossem. */
export interface RoundState {
  points: number;
  /** Próg punktów do wezwania bossa (ustawiany przez gracza). */
  target: number;
}

export const ROUND_POINTS_PER_MOB = 100;
export const ROUND_POINTS_ELITE_BONUS = 50;
export const ROUND_TARGET_DEFAULT = 1000;
export const ROUND_TARGET_MIN = 100;
export const ROUND_TARGET_MAX = 10000;

export function clampRoundTarget(v: number): number {
  if (!Number.isFinite(v)) return ROUND_TARGET_DEFAULT;
  return Math.min(ROUND_TARGET_MAX, Math.max(ROUND_TARGET_MIN, Math.round(v / 100) * 100));
}

/** Indeks następnego moba: boss tylko gdy zebrano próg punktów. */
export function nextMobIndex(currentIndex: number, points: number, target: number): number {
  if (points >= target) return MOBS_PER_BOSS - 1;
  const n = currentIndex + 1;
  return n >= MOBS_PER_BOSS - 1 ? 0 : n;
}

export interface OfflineSummary {
  manual?: true;
  seconds: number;
  gold: number;
  xp: number;
  kills: number;
  bossKills: number;
  expeditionGold: number;
}

export interface GameState {
  level: number;
  xp: number;
  gold: number;
  unspentPoints: number;
  stats: PlayerStats;

  zoneId: number;
  unlockedZone: number;
  mobIndex: number;
  mobHp: number;
  mobMaxHp: number;
  mobsKilled: number;

  inventory: Item[];
  equipped: Partial<Record<Slot, Item>>;

  shop: ShopOffer[];
  shopRefreshIn: number;

  log: string[];
  lastDrop: { item: Item; ts: number; autoEquipImpact?: ReturnType<typeof equipmentImpact> } | null;
  roundHistory: RoundReward[];
  lastRoundRewardIsLive: boolean;

  // v2 additions
  totals: LifetimeTotals;
  achievements: string[];
  autoSellCommon: boolean;
  autoUpgrade: boolean;
  autoEquipBetter: boolean;
  lastSavedTs: number | null;
  offlineSummary: OfflineSummary | null;
  skills: SkillsState;
  furyStyle: FuryStyle;
  waveStyle: WaveStyle;
  campaignTalent?: CampaignTalent;
  loadouts?: Loadouts;
  pendingLoadout?: Bank;
  campaignPath?: Path;
  pendingPath?: Path;
  mastery?: Mastery;
  branches?: Branches;
  encounterCounters?: number;
  bossParries?: number;
  advancedCampaignTalents?: AdvancedCampaignTalents;
  portWave?: "ready" | "spent";
  portReward?: SetRewardProgress;
  rusalkaReward?: SetRewardProgress;
  streetReward?: SetRewardProgress;
  whirlwindStyle: WhirlwindStyle;

  // v3 additions
  /** Wersja zapisu — używana przez migracje. */
  version: number;
  /** Afiks aktualnego moba (wariant/elita). */
  mobAffix: AffixId | null;
  prestige: PrestigeState;

  // v4 additions
  /** Dzienne misje z losowymi celami. */
  daily: DailyState;

  // v7
  round: RoundState;
  expedition: ExpeditionState;
  expeditionPostcards: ExpeditionPostcard[];
  cityStamps: ReturnType<typeof readCityStamps>;
}

type Action =
  | { type: "chooseBranch"; path: Path; branch: Branch }
  | { type: "socketGem"; itemId: string; gem: NonNullable<Item["gem"]> }
  | { type: "choosePath"; path: Path }
  | { type: "imprint"; itemId: string; imprint: NonNullable<Item["imprint"]> }
  | { type: "saveLoadout"; bank: Bank }
  | { type: "selectLoadout"; bank?: Bank }
  | { type: "setRoundTarget"; target: number }
  | { type: "tick"; dt: number; campaign?: boolean }
  | { type: "click"; dmg?: number; crit?: boolean; combo?: number; counter?: Counter; at?: number; campaign?: boolean }
  | { type: "claimPortPiece"; slot: PortRewardSlot }
  | { type: "claimSetPiece"; reward: SetRewardKey; slot: Slot }
  | { type: "setFuryStyle"; style: FuryStyle }
  | { type: "selectZone"; zoneId: number }
  | { type: "spendPoint"; stat: keyof PlayerStats }
  | { type: "allocatePoints"; points: PlayerStats }
  | { type: "equip"; itemId: string; confirmSetBreak?: boolean }
  | { type: "unequip"; slot: Slot }
  | { type: "forgeLegend"; itemId: string }
  | { type: "upgrade"; itemId: string; toFive?: boolean }
  | { type: "sell"; itemId: string }
  | { type: "sellAllCommon" }
  | { type: "toggleSaleLock"; itemId: string }
  | { type: "buy"; offerId: string }
  | { type: "refreshShop" }
  | { type: "dismissDrop" }
  | { type: "dismissOffline" }
  | { type: "toggleAutoSellCommon" }
  | { type: "toggleAutoUpgrade" }
  | { type: "toggleAutoEquipBetter" }
  | { type: "sellTierAtMost"; maxTier: Tier }
  | { type: "equipBestPerSlot" }
  | { type: "buyAll"; expected?: { ids: string[]; total: number } }
  | { type: "clearLog" }
  | { type: "castSkill"; id: SkillId; campaign?: boolean }
  | { type: "setWaveStyle"; style: WaveStyle }
  | { type: "setCampaignTalent"; talent: CampaignTalent }
  | { type: "setAdvancedCampaignTalent"; choice: { tier: 12; talent: NonNullable<AdvancedCampaignTalents[12]> } | { tier: 20; talent: NonNullable<AdvancedCampaignTalents[20]> } }
  | { type: "setWhirlwindStyle"; style: WhirlwindStyle }
  | { type: "prestige" }
  | { type: "claimQuest"; questId: string }
  | { type: "refreshDaily" }
  | { type: "grantReward"; gold: number; xp: number; label: string }
  | { type: "spendGold"; amount: number; label: string }
  | { type: "reset" }
  | { type: "load"; state: GameState };

const SAVE_KEY = "kaczygang.save.v1";
/** Bieżąca wersja schematu zapisu. Podnoś przy każdej niekompatybilnej zmianie. */
export { SAVE_VERSION };

const COMMON_SELL_BONUS = 1.5;
export function sellPrice(item: Item): number {
  return Math.max(2, Math.round(itemStat(item) * COMMON_SELL_BONUS));
}

function mobAt(zoneId: number, mobIndex: number) {
  const zone = ZONES[zoneId];
  const isBoss = mobIndex === MOBS_PER_BOSS - 1;
  const mob = isBoss ? zone.boss : zone.mobs[mobIndex % zone.mobs.length];
  const hp = Math.round(zone.baseHp * mob.hpMul * (1 + mobIndex * 0.08));
  const gold = Math.round(zone.baseGold * mob.goldMul);
  const xp = Math.round(zone.baseXp * mob.xpMul);
  return { mob, isBoss, hp, gold, xp };
}

function rollShop(zoneId: number): ShopOffer[] {
  return Array.from({ length: 4 }, () => {
    const item = generateItem(zoneId);
    const price = Math.round(40 * Math.pow(1.4, item.itemLevel) * (1 + ["common","rare","epic","duck"].indexOf(item.tier)));
    return { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, item, price };
  });
}

type CombatStats = Pick<GameState, "stats" | "equipped" | "prestige">;

export function clickDamage(s: CombatStats): number {
  const wep = s.equipped.weapon;
  const wepDmg = wep ? itemStat(wep) : 0;
  return Math.max(1, Math.round((s.stats.strength * 2 + wepDmg) * prestigeMultiplier(s.prestige)));
}

export function autoDps(s: CombatStats): number {
  let dps = s.stats.dexterity;
  for (const slot of ["helmet", "armor", "amulet"] as Slot[]) {
    const it = s.equipped[slot];
    if (it) dps += itemStat(it);
  }
  return Math.round(dps * prestigeMultiplier(s.prestige));
}

export function equipmentImpact(state: CombatStats, item: Item) {
  const isWeapon = item.slot === "weapon";
  const stat = isWeapon ? clickDamage : autoDps;
  const before = stat(state);
  const after = stat({ ...state, equipped: { ...state.equipped, [item.slot]: item } });
  return {
    label: isWeapon ? "Obrażenia kliknięcia" : "Auto-DPS",
    before,
    after,
    delta: after - before,
  };
}

export function lootUpgrade(state: GameState, drop: GameState["lastDrop"]) {
  if (!drop || state.offlineSummary || drop.autoEquipImpact) return null;
  const item = state.inventory.find(entry => entry.id === drop.item.id);
  if (!item || brokenEquipmentSet(state.equipped, item) || equipmentImpact(state, item).delta <= 0) return null;
  return item === drop.item ? drop : { ...drop, item };
}

function passiveDps(state: GameState, at: number) {
  return autoDps(state) * activeMultipliers(state.skills, at).dpsMul;
}

export function critChance(s: GameState): number {
  return Math.min(0.5, 0.05 + s.stats.dexterity * 0.005);
}
export function critMult(s: GameState): number {
  return Math.min(5, 2 + s.stats.strength * 0.03);
}

export const COMBO_WINDOW_MS = 1500;
export const MAX_VITALITY = 16;

export function comboWindowMs(vitality: number) {
  return COMBO_WINDOW_MS + (Math.min(MAX_VITALITY, Math.max(1, vitality)) - 1) * 20;
}

export function comboBonus(combo: number) {
  return Math.min(3, Math.floor(combo / 5));
}

export function canFinishBoss(state: Pick<GameState, "mobIndex" | "mobHp" | "mobMaxHp">, combo: number) {
  return combo >= 10 && state.mobIndex === MOBS_PER_BOSS - 1 &&
    state.mobHp > 0 && state.mobHp <= state.mobMaxHp * .1;
}

export function rollAttack(state: GameState, combo: number, now: number, roll: number, counter: Counter = false, directionBonus = false, linked = false) {
  const mults = activeMultipliers(state.skills, now);
  let localBonus = 0;
  if (state.skills.furia.activeUntil > now) {
    if (state.mobIndex === MOBS_PER_BOSS - 1) {
      const opening = goldenWaveWindow(state);
      if (opening?.timing === "active") localBonus = opening.furyBonus;
    } else {
      const event = cityCombatEvent(ZONES[state.zoneId].landmark, state.totals.roundsWon + 1, state.round.points, state.round.target);
      if (event?.timing === "active") localBonus = cityFuryBonus;
    }
  }
  const base = Math.round(clickDamage(state) * mults.clickDmgMul * (1 + localBonus / 100));
  const phase = enemyPhase(state);
  const crit = roll < Math.min(0.95, critChance(state) + mults.critChanceBonus + (phase?.criticalChanceBonus ?? 0));
  const dmg = (crit ? Math.round(base * critMult(state)) : base) + comboBonus(combo) * base;
  const adjusted = applyEnemyTrait(state, dmg, combo, crit, now, phase);
  const damage = counter ? Math.round(adjusted * counterMultiplier(counter, directionBonus)) : linked ? Math.round(adjusted * 1.1) : adjusted;
  const finisher = canFinishBoss(state, combo) && damage < state.mobHp &&
    Math.floor(damage * 1.5) >= state.mobHp;
  return { dmg: finisher ? state.mobHp : damage, crit, ...(finisher ? { finisher: true } : {}) };
}

function applyEnemyTrait(state: GameState, damage: number, combo: number, critical: boolean, now: number, phase = enemyPhase(state)) {
  const modifier = phase?.multiplier;
  if (!modifier || damage <= 0) return damage;
  const multiplier = modifier({
    combo,
    critical,
    fury: state.skills.furia.activeUntil > now,
    health: state.mobHp / state.mobMaxHp,
  });
  return Math.max(1, Math.round(damage * multiplier));
}

function pushLog(log: string[], msg: string) {
  return [msg, ...log].slice(0, 30);
}

function applyLevelUps(state: GameState, silent = false): GameState {
  let { level, xp, unspentPoints, unlockedZone, log } = state;
  while (xp >= xpForLevel(level)) {
    xp -= xpForLevel(level);
    level++;
    unspentPoints++;
    if (!silent) log = pushLog(log, `⬆️ Level up! Poziom ${level} (+1 punkt)`);
    for (const zone of ZONES_BY_LEVEL) {
      if (zone.unlockLevel !== level) continue;
      unlockedZone = Math.max(unlockedZone, zoneTier(zone));
      if (!silent) log = pushLog(log, `🗺️ Odblokowano: ${zone.name}!`);
    }
  }
  return level === state.level ? state : { ...state, level, xp, unspentPoints, unlockedZone, log };
}

function emptyTotals(): LifetimeTotals {
  return { clicks: 0, kills: 0, bossKills: 0, goldEarned: 0, critHits: 0, dmgDealt: 0, playSeconds: 0, skillCasts: 0, furyWaves: 0, drops: 0, legendaryDrops: 0, upgrades: 0, roundsWon: 0 };
}

function initialState(): GameState {
  const first = mobAt(0, 0);
  return {
    level: 1, xp: 0, gold: 0, unspentPoints: 0,
    stats: { strength: 1, dexterity: 0, vitality: 1 },
    zoneId: 0, unlockedZone: 0,
    mobIndex: 0, mobHp: first.hp, mobMaxHp: first.hp, mobsKilled: 0,
    inventory: [], equipped: {},
    shop: rollShop(0), shopRefreshIn: 15,
    log: ["Witaj w Kaczygangu! Klikaj kacze moby."],
    lastDrop: null,
    roundHistory: [],
    lastRoundRewardIsLive: false,
    totals: emptyTotals(),
    achievements: [],
    autoSellCommon: false,
    autoUpgrade: false,
    autoEquipBetter: false,
    lastSavedTs: Date.now(),
    offlineSummary: null,
    skills: emptySkills(),
    furyStyle: "base",
    waveStyle: "base",
    whirlwindStyle: "base",
    version: SAVE_VERSION,
    mobAffix: null,
    prestige: emptyPrestige(),
    daily: emptyDaily(1),
    round: { points: 0, target: ROUND_TARGET_DEFAULT },
    expedition: currentExpedition(null, 0),
    expeditionPostcards: [],
    cityStamps: [],
  };
}

/**
 * Migracje zapisu, uruchamiane po kolei od wersji zapisanej do SAVE_VERSION.
 * Każda migracja dostaje surowy obiekt i zwraca obiekt w kolejnej wersji.
 */
const MIGRATIONS: Record<number, (raw: any) => any> = {
  // v0/v1 (przed osiągnięciami i skillami) -> v2
  1: (raw) => ({ ...raw, totals: raw.totals ?? {}, achievements: raw.achievements ?? [], skills: raw.skills ?? {} }),
  // v2 -> v3: warianty mobów + prestiż
  2: (raw) => ({ ...raw, mobAffix: null, prestige: raw.prestige ?? { points: 0, resets: 0 } }),
  // v3 -> v4: dzienne misje + nowe liczniki
  3: (raw) => ({
    ...raw,
    totals: { ...(raw.totals ?? {}), drops: raw.totals?.drops ?? 0, upgrades: raw.totals?.upgrades ?? 0 },
    daily: raw.daily ?? null,
  }),
  // v4 -> v5: historia odrodzeń
  4: (raw) => ({
    ...raw,
    prestige: { points: 0, resets: 0, ...(raw.prestige ?? {}), history: raw.prestige?.history ?? [] },
  }),
  // v5 -> v6: trwały licznik legendarnych dropów
  5: (raw) => ({
    ...raw,
    totals: { ...(raw.totals ?? {}), legendaryDrops: raw.totals?.legendaryDrops ?? 0 },
  }),
  // v6 -> v7: rundy z progiem punktów; boss nie czeka bez punktów
  6: (raw) => ({
    ...raw,
    totals: { ...(raw.totals ?? {}), roundsWon: raw.totals?.roundsWon ?? 0 },
    round: { points: 0, target: ROUND_TARGET_DEFAULT, ...(raw.round ?? {}) },
    mobIndex: raw.mobIndex === MOBS_PER_BOSS - 1 ? 0 : (raw.mobIndex ?? 0),
  }),
};

export function migrateSave(raw: any): any {
  let cur = { ...(raw ?? {}) };
  let v = Number.isInteger(cur.version) && cur.version >= 1 ? cur.version : 1;
  while (v < SAVE_VERSION) {
    const step = MIGRATIONS[v];
    cur = step ? step(cur) : cur;
    v += 1;
  }
  cur.version = SAVE_VERSION;
  return cur;
}

/** Migrate older saves to current shape. */
export function hydrate(raw: any): GameState {
  const { lastRoundReward: legacyRoundReward, ...loaded } = migrateSave(raw);
  const base = initialState();
  const roundsWon = loaded?.totals?.roundsWon ?? 0;
  const expedition = currentExpedition(loaded?.expedition, roundsWon);
  const loadouts = readLoadouts(loaded.loadouts);
  const pending = loaded.pendingLoadout;
  const merged: GameState = {
    ...base,
    ...loaded,
    unlockedZone: Math.max(loaded?.unlockedZone ?? 0, ...ZONES.filter(z => z.unlockLevel <= (loaded?.level ?? 1)).map(zoneTier)),
    stats: { ...base.stats, ...(loaded?.stats ?? {}) },
    equipped: { ...(loaded?.equipped ?? {}) },
    loadouts,
    campaignPath: readPath(loaded.campaignPath),
    pendingPath: readPath(loaded.pendingPath),
    mastery: readMastery(loaded.mastery),
    branches: readBranches(loaded.branches),
    bossParries: loaded.mobIndex === MOBS_PER_BOSS - 1 && [1,2,3].includes(loaded.bossParries) ? loaded.bossParries : 0,
    encounterCounters: loaded.mobIndex === MOBS_PER_BOSS - 1 &&
      [1, 2, 3].includes(loaded.encounterCounters) ? loaded.encounterCounters : 0,
    pendingLoadout: banks.includes(pending as Bank) && loadouts[pending as Bank] ? pending : undefined,
    totals: { ...emptyTotals(), ...(loaded?.totals ?? {}) },
    achievements: Array.isArray(loaded?.achievements) ? loaded.achievements : [],
    autoSellCommon: !!loaded?.autoSellCommon,
    autoUpgrade: !!loaded?.autoUpgrade,
    autoEquipBetter: !!loaded?.autoEquipBetter,
    lastSavedTs: typeof loaded?.lastSavedTs === "number" ? loaded.lastSavedTs : null,
    offlineSummary: null,
    skills: { ...emptySkills(), ...(loaded?.skills ?? {}) },
    furyStyle: furyStyles.find(style => style.id === loaded?.furyStyle)?.id ?? "base",
    waveStyle: waveStyles.find(style => style.id === loaded?.waveStyle)?.id ?? "base",
    campaignTalent: campaignTalents.find(talent => talent.id === loaded?.campaignTalent)?.id,
    advancedCampaignTalents: readAdvancedCampaignTalents(loaded?.advancedCampaignTalents),
    portWave: loaded?.portWave === "ready" || loaded?.portWave === "spent" ? loaded.portWave : undefined,
    portReward: readSetReward(loaded?.portReward),
    rusalkaReward: readSetReward(loaded?.rusalkaReward),
    streetReward: readSetReward(loaded?.streetReward),
    whirlwindStyle: whirlwindProfile(loaded?.whirlwindStyle).id,
    roundHistory: readRoundHistory(loaded?.roundHistory, legacyRoundReward, roundsWon),
    lastRoundRewardIsLive: false,
    version: SAVE_VERSION,
    mobAffix: loaded?.mobAffix ?? null,
    prestige: { ...emptyPrestige(), ...(loaded?.prestige ?? {}), history: Array.isArray(loaded?.prestige?.history) ? loaded.prestige.history : [] },
    daily: normalizeDaily(
      loaded?.daily,
      typeof loaded?.level === "number" ? loaded.level : base.level,
      { ...emptyTotals(), ...(loaded?.totals ?? {}) },
    ),
    round: {
      points: Math.max(0, Number(loaded?.round?.points) || 0),
      target: clampRoundTarget(Number(loaded?.round?.target ?? ROUND_TARGET_DEFAULT)),
    },
    expedition,
    expeditionPostcards: collectExpeditionPostcards(loaded?.expeditionPostcards, roundsWon - expedition.startRounds),
    cityStamps: readCityStamps(loaded?.cityStamps),
  };
  if (Number.isSafeInteger(merged.stats.vitality) && merged.stats.vitality > MAX_VITALITY) {
    merged.unspentPoints += merged.stats.vitality - MAX_VITALITY;
    merged.stats.vitality = MAX_VITALITY;
  }
  return rolloverDaily(merged);
}

function normalizeDaily(raw: any, level: number, totals: LifetimeTotals): DailyState {
  const fallback: DailyState = {
    ...emptyDaily(level),
    // Stare zapisy: liczymy progres od teraz, nie od zera.
    baseline: { ...(totals as unknown as Record<string, number>) },
  };
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.quests)) return fallback;
  return {
    day: typeof raw.day === "string" ? raw.day : fallback.day,
    quests: raw.quests,
    baseline: raw.baseline ?? fallback.baseline,
    streak: typeof raw.streak === "number" ? raw.streak : 0,
    lastCompletedDay: typeof raw.lastCompletedDay === "string" ? raw.lastCompletedDay : null,
  };
}

/** Czy wszystkie misje dnia są ukończone (niezależnie od odebrania nagrody). */
export function allQuestsComplete(s: GameState): boolean {
  const t = s.totals as unknown as Record<string, number>;
  const b = s.daily.baseline as Record<string, number>;
  return s.daily.quests.length > 0 && s.daily.quests.every((q) => isQuestComplete(q, t, b));
}

/** Podmienia zestaw misji, gdy zmienił się dzień. Idempotentne. */
export function rolloverDaily(s: GameState): GameState {
  const today = todayKey();
  if (s.daily.day === today) return s;
  const wasComplete = allQuestsComplete(s);
  const streak = wasComplete
    ? (isYesterday(s.daily.day, today) ? s.daily.streak + 1 : 1)
    : 0;
  return {
    ...s,
    daily: {
      day: today,
      quests: rollDailyQuests(today, s.level),
      baseline: { ...(s.totals as unknown as Record<string, number>) },
      streak,
      lastCompletedDay: wasComplete ? s.daily.day : s.daily.lastCompletedDay,
    },
    log: pushLog(s.log, "📜 Nowe dzienne misje są dostępne!"),
  };
}

function rolloverExpedition(state: GameState): GameState {
  const week = expeditionWeek();
  if (state.expedition.week >= week) return state;
  return { ...state, expedition: currentExpedition(null, state.totals.roundsWon, week) };
}

interface KillResult {
  state: GameState;
  killed: boolean;
  goldGain: number;
  xpGain: number;
  wasBoss: boolean;
}

/** Damage helper that also returns deltas — used by offline simulation. */
function dealDamageEx(s: GameState, dmg: number, opts: { silent?: boolean; goldMul?: number; campaign?: boolean } = {}): KillResult {
  if (dmg <= 0) return { state: s, killed: false, goldGain: 0, xpGain: 0, wasBoss: false };
  const totals: LifetimeTotals = { ...s.totals, dmgDealt: s.totals.dmgDealt + dmg };
  let mobHp = s.mobHp - dmg;
  if (mobHp > 0) return { state: { ...s, mobHp, totals }, killed: false, goldGain: 0, xpGain: 0, wasBoss: false };

  const base = mobAt(s.zoneId, s.mobIndex);
  const isBoss = base.isBoss;
  const expedition = isBoss && !opts.silent ? rolloverExpedition(s).expedition : s.expedition;
  const expeditionRounds = totals.roundsWon - expedition.startRounds;
  const expeditionGold = isBoss
    ? expeditionRewards(expeditionRounds + 1) - expeditionRewards(expeditionRounds)
    : 0;
  const zone = ZONES[s.zoneId];
  const stamp = zone.passport === false ? undefined : zone.landmark;
  const newStamp = isBoss && stamp && !s.cityStamps.includes(stamp) ? stamp : undefined;
  const cityStamps = newStamp ? [...s.cityStamps, newStamp] : s.cityStamps;
  const passportGold = newStamp && cityStamps.length === PASSPORT_ZONES.length ? PASSPORT_REWARD : 0;
  const mob = base.mob;
  const goldMul = opts.goldMul ?? 1;
  const af = affixMods(s.mobAffix);
  const pMul = prestigeMultiplier(s.prestige);
  const bounty = Math.round(base.gold * goldMul * af.goldMul * pMul);
  const perfectGold = isBoss && opts.campaign && s.bossParries === 3 ? Math.round(bounty * 0.25) : 0;
  const killGold = bounty + perfectGold;
  const gold = killGold + expeditionGold + passportGold;
  const xp = Math.round(base.xp * af.xpMul);
  const affixLabel = s.mobAffix ? `${AFFIX_BY_ID[s.mobAffix].emoji} ${AFFIX_BY_ID[s.mobAffix].label} ` : "";
  let newState: GameState = {
    ...s,
    expedition,
    cityStamps,
    expeditionPostcards: isBoss
      ? collectExpeditionPostcards(s.expeditionPostcards, expeditionRounds + 1)
      : s.expeditionPostcards,
    mobHp: 0,
    gold: s.gold + gold,
    xp: s.xp + xp,
    mobsKilled: s.mobsKilled + 1,
    totals: {
      ...totals,
      kills: totals.kills + 1,
      bossKills: totals.bossKills + (isBoss ? 1 : 0),
      goldEarned: totals.goldEarned + gold,
    },
    log: opts.silent ? s.log : pushLog(s.log, `${isBoss ? "💀 BOSS" : "✓"} ${affixLabel}${mob.name} +${killGold}🪙 +${xp}xp`),
  };
  if (expeditionGold && !opts.silent) {
    newState.log = pushLog(newState.log, `🧭 Nagroda za wyprawę: +${expeditionGold}🪙`);
  }
  if (newStamp && !opts.silent) {
    newState.log = pushLog(newState.log, passportGold
      ? `🏅 Paszport Szczecina ukończony: +${passportGold}🪙`
      : `📍 Pieczątka: ${ZONES[s.zoneId].name}`);
  }

  // Drop
  const dropChance = isBoss ? 1 : Math.min(1, NORMAL_DROP_CHANCE + af.dropBonus);
  if (Math.random() < dropChance) {
    let tier: Item["tier"] | undefined;
    if (isBoss) {
      const r = Math.random();
      tier = r < BOSS_LEGENDARY_CHANCE ? "duck" : r < 0.45 ? "epic" : "rare";
    }
    const item = generateItem(s.zoneId, undefined, tier);
    newState = {
      ...newState,
      totals: {
        ...newState.totals,
        drops: newState.totals.drops + 1,
        legendaryDrops: newState.totals.legendaryDrops + (item.tier === "duck" ? 1 : 0),
      },
    };
    if (newState.autoSellCommon && item.tier === "common") {
      const price = sellPrice(item);
      newState = {
        ...newState,
        gold: newState.gold + price,
        totals: { ...newState.totals, goldEarned: newState.totals.goldEarned + price },
        log: opts.silent ? newState.log : pushLog(newState.log, `💰 Auto-sprzedaż: ${item.name} +${price}🪙`),
      };
    } else {
      newState.inventory = [...newState.inventory, item];
      if (!opts.silent) {
        newState.lastDrop = { item, ts: Date.now() };
        const tierLabel = { common: "Pospolity", rare: "Rzadki", epic: "Epicki", duck: "Legendarny" }[item.tier];
        newState.log = pushLog(newState.log, `🎁 Drop [${tierLabel}]: ${item.name}`);
      }
      // Auto-equip lepszego dropu
      if (newState.autoEquipBetter) {
        const current = newState.equipped[item.slot];
        const currentPower = current ? itemStat(current) : 0;
        const newPower = itemStat(item);
        if (newPower > currentPower && !brokenEquipmentSet(newState.equipped, item)) {
          if (!opts.silent && newState.lastDrop) {
            newState.lastDrop = { ...newState.lastDrop, autoEquipImpact: equipmentImpact(newState, item) };
          }
          const inv = newState.inventory.filter((i) => i.id !== item.id);
          if (current) inv.push(current);
          newState = {
            ...newState,
            inventory: inv,
            equipped: { ...newState.equipped, [item.slot]: item },
            log: opts.silent ? newState.log : pushLog(newState.log, `✨ Auto-założono ${item.name} (+${newPower - currentPower} mocy)`),
          };
        }
      }
    }
  }

  newState = applyLevelUps(newState, opts.silent);

  // Shop refresh
  newState.shopRefreshIn -= 1;
  if (newState.shopRefreshIn <= 0) {
    newState.shop = rollShop(newState.zoneId);
    newState.shopRefreshIn = 15;
  }

  // Runda: punkty za moby, boss po progu, wygrana po bossie
  const round = s.round;
  if (isBoss) {
    newState.round = { ...round, points: 0 };
    const reward: RoundReward = {
      round: newState.totals.roundsWon + 1,
      zoneId: s.zoneId,
      gold: killGold,
      ...(perfectGold ? { perfectGold } : {}),
      xp,
      expeditionGold,
      passportGold,
      gilded: s.mobAffix === GILDED_BOSS_AFFIX.id,
    };
    newState.roundHistory = [reward, ...s.roundHistory].slice(0, ROUND_HISTORY_LIMIT);
    newState.lastRoundRewardIsLive = !opts.silent;
    newState.totals = {
      ...newState.totals,
      roundsWon: newState.totals.roundsWon + 1,
    };
    if (!opts.silent) newState.log = pushLog(newState.log, `🏆 Runda wygrana! (łącznie ${newState.totals.roundsWon})`);
  } else {
    const pts = ROUND_POINTS_PER_MOB + (s.mobAffix ? ROUND_POINTS_ELITE_BONUS : 0);
    const points = Math.min(round.target, round.points + pts);
    newState.round = { ...round, points };
    if (!opts.silent && points >= round.target && round.points < round.target) {
      newState.log = pushLog(newState.log, `🎯 Próg ${round.target} pkt! Nadchodzi boss`);
    }
  }

  // Next mob
  const nextIndex = isBoss ? 0 : nextMobIndex(s.mobIndex, newState.round.points, newState.round.target);
  const next = mobAt(newState.zoneId, nextIndex);
  const nextAffix = next.isBoss ? bossAffix(newState.totals.roundsWon) : rollAffix(newState.zoneId);
  const nextHp = Math.max(1, Math.round(next.hp * affixMods(nextAffix).hpMul));
  newState.mobIndex = nextIndex;
  newState.encounterCounters = 0;
  newState.bossParries = 0;
  newState.mobAffix = nextAffix;
  newState.mobHp = nextHp;
  newState.mobMaxHp = nextHp;
  newState.portWave = undefined;
  if (opts.campaign && rusalkaSetCount(s.equipped) === 2) {
    const wir = extendRusalkaWhirlwind(newState.skills.wir, Date.now());
    if (wir !== newState.skills.wir) newState.skills = { ...newState.skills, wir };
  }
  if (opts.campaign && isBoss) {
    const key = setRewardForLandmark(ZONES[s.zoneId].landmark);
    if (key) {
      const progress = readSetReward(s[key]);
      newState[key] = { ...progress, wins: Math.min(setRewardWins, progress.wins + 1) };
    }
  }

  if (opts.campaign && newState.pendingLoadout) newState = applyPendingLoadout(newState);
  if (opts.campaign && newState.pendingPath) {
    newState = { ...newState, campaignPath: newState.pendingPath, pendingPath: undefined };
  }
  return { state: newState, killed: true, goldGain: gold, xpGain: xp, wasBoss: isBoss };
}

/** Symulacja postępu offline — wykorzystywana podczas wczytywania. */
export function simulateOffline(state: GameState, seconds: number): { state: GameState; gain: Omit<OfflineSummary, "seconds"> } {
  if (autoDps(state) <= 0 || seconds <= 0) {
    return { state, gain: { gold: 0, xp: 0, kills: 0, bossKills: 0, expeditionGold: 0 } };
  }
  const startGold = state.totals.goldEarned;
  const startKills = state.totals.kills;
  const startBoss = state.totals.bossKills;
  const startXpAccumulated = computeXpAccumulated(state);

  let cur = rolloverExpedition(state);
  const expeditionStart = cur.expedition.startRounds;
  const duration = Math.min(Math.floor(seconds), 8 * 3600);
  const start = state.lastSavedTs ?? Date.now() - duration * 1000;
  let elapsed = 0;
  while (elapsed < duration) {
    const tickAt = start + (elapsed + 1) * 1000;
    const dps = passiveDps(cur, tickAt);
    if (dps <= 0) break;
    // Grupujemy sekundy, dopóki zabicie, wygaśnięcie Wiru lub ulepszenie nie zmieni DPS.
    const buffTicks = Math.ceil((cur.skills.wir.activeUntil - tickAt) / 1000);
    const ticks = Math.min(
      duration - elapsed,
      Math.max(1, Math.ceil(cur.mobHp / dps)),
      buffTicks > 0 ? buffTicks : Infinity,
      findAffordableUpgrade(cur) ? 1 : Infinity,
    );
    cur = applyAutoUpgrade(dealDamageEx(cur, dps * ticks, { silent: true }).state, true);
    elapsed += ticks;
  }
  const xpGain = computeXpAccumulated(cur) - startXpAccumulated;
  const gain = {
    gold: cur.totals.goldEarned - startGold,
    xp: Math.max(0, xpGain),
    kills: cur.totals.kills - startKills,
    bossKills: cur.totals.bossKills - startBoss,
    expeditionGold:
      expeditionRewards(cur.totals.roundsWon - expeditionStart) -
      expeditionRewards(state.totals.roundsWon - expeditionStart),
  };
  return { state: cur, gain };
}

/** Suma XP-equivalent — pomocnik dla offline summary (uwzględnia level upy). */
function computeXpAccumulated(s: GameState): number {
  let total = s.xp;
  for (let l = 1; l < s.level; l++) total += xpForLevel(l);
  return total;
}

function withAchievements(prev: GameState, next: GameState): GameState {
  if (prev === next) return next;
  const newly = findNewlyUnlocked(next.achievements, next);
  if (newly.length === 0) return next;
  let log = next.log;
  for (const id of newly) {
    const a = ACHIEVEMENTS.find((x) => x.id === id);
    if (a) log = pushLog(log, `🏆 Osiągnięcie: ${a.icon} ${a.title}!`);
  }
  return { ...next, achievements: [...next.achievements, ...newly], log };
}

function baseReducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case "load": return action.state;
    case "reset": return initialState();
    case "choosePath": {
      if (state.level < pathLevel || !readPath(action.path)) return state;
      if (state.campaignPath === action.path || state.pendingPath === action.path) return { ...state, pendingPath: undefined };
      if (state.mobHp < state.mobMaxHp) return { ...state, pendingPath: action.path, pendingLoadout: undefined };
      return { ...state, campaignPath: action.path, pendingPath: undefined, pendingLoadout: undefined };
    }
    case "chooseBranch": {
      const { path, branch } = action;
      if (!readPath(path) || activePath(state) !== path || state.mastery?.[path] !== paths[path].goal ||
          (branch !== "power" && branch !== "haste") || state.branches?.[path] === branch) return state;
      return { ...state, branches: { ...state.branches, [path]: branch } };
    }
    case "socketGem": {
      const { itemId, gem } = action;
      if (gem !== "amber" && gem !== "emerald") return state;
      const item = state.inventory.find(i => i.id === itemId) ?? Object.values(state.equipped).find(i => i?.id === itemId);
      if (!item || !hasSocket(item) || item.gem === gem) return state;
      const updated = { ...item, gem };
      return state.equipped[item.slot]?.id === itemId
        ? { ...state, equipped: { ...state.equipped, [item.slot]: updated } }
        : { ...state, inventory: state.inventory.map(i => i.id === itemId ? updated : i) };
    }
    case "imprint": {
      const { itemId, imprint } = action;
      if (imprint !== "tempo" && imprint !== "tide") return state;
      const item = state.inventory.find(i => i.id === itemId) ?? Object.values(state.equipped).find(i => i?.id === itemId);
      if (!item || item.level < 5 || item.imprint === imprint) return state;
      const updated = { ...item, imprint };
      return state.equipped[item.slot]?.id === itemId
        ? { ...state, equipped: { ...state.equipped, [item.slot]: updated } }
        : { ...state, inventory: state.inventory.map(i => i.id === itemId ? updated : i) };
    }
    case "saveLoadout":
      if (state.pendingLoadout === action.bank) return state;
      return { ...state, loadouts: { ...state.loadouts, [action.bank]: captureLoadout(state) } };
    case "selectLoadout": {
      if (!action.bank) return { ...state, pendingLoadout: undefined };
      if (!state.loadouts?.[action.bank]) return state;
      const queued = { ...state, pendingLoadout: action.bank, pendingPath: undefined };
      return state.mobHp === state.mobMaxHp ? applyPendingLoadout(queued) : queued;
    }
    case "setAdvancedCampaignTalent": {
      const { tier, talent } = action.choice;
      if (state.level < tier || !campaignTalentTiers[tier].some(option => option.id === talent)) return state;
      return { ...state, advancedCampaignTalents: { ...state.advancedCampaignTalents, [tier]: talent } };
    }
    case "setCampaignTalent": {
      if (state.level < campaignTalentLevel) return state;
      return { ...state, campaignTalent: action.talent };
    }
    case "setWhirlwindStyle": {
      if (!state.totals.bossKills || state.level < SKILL_BY_ID.wir.unlockLevel || isActive(state.skills.wir, Date.now())) return state;
      return { ...state, whirlwindStyle: action.style };
    }
    case "setWaveStyle": {
      if (!state.totals.bossKills || state.level < SKILL_BY_ID.fala.unlockLevel) return state;
      if (action.style === "vortex" && state.level < SKILL_BY_ID.wir.unlockLevel) return state;
      return { ...state, waveStyle: action.style };
    }
    case "setFuryStyle": {
      if (!state.totals.bossKills || isActive(state.skills.furia, Date.now())) return state;
      return { ...state, furyStyle: action.style };
    }
    case "click": {
      const dmg = action.dmg ?? applyEnemyTrait(state, clickDamage(state), 1, !!action.crit, Date.now());
      const fury = triggerFury(state.skills.furia, state.furyStyle, action.at ?? Date.now(),
        action.combo ?? 0, action.counter === true || action.counter === "perfect");
      const prepared = fury === state.skills.furia ? state : { ...state, skills: { ...state.skills, furia: fury } };
      const strike = action.campaign ? recordStrike(prepared, action.combo ?? 0,
        action.counter === true || action.counter === "perfect", action.at ?? Date.now()) : prepared;
      const parry = action.campaign && state.mobIndex === MOBS_PER_BOSS - 1 &&
        (action.counter === true || action.counter === "perfect");
      const scored = parry ? { ...strike, bossParries: Math.min(3, (state.bossParries ?? 0) + 1) } : strike;
      const after = dealDamageEx(scored, dmg, { campaign: action.campaign }).state;
      return {
        ...after,
        portWave: after.totals.kills !== state.totals.kills ? undefined
          : !state.portWave && action.counter === "perfect" && portSetCount(state.equipped) === 2 ? "ready" : state.portWave,
        totals: {
          ...after.totals,
          clicks: after.totals.clicks + 1,
          critHits: after.totals.critHits + (action.crit ? 1 : 0),
        },
      };
    }
    case "tick": {
      const dps = passiveDps(state, Date.now());
      const rolled = rolloverExpedition(rolloverDaily(state));
      const totals = { ...rolled.totals, playSeconds: rolled.totals.playSeconds + action.dt };
      if (dps <= 0) return { ...rolled, totals };
      const dmg = Math.max(1, Math.round(dps * action.dt));
      return dealDamageEx({ ...rolled, totals }, dmg, { campaign: action.campaign }).state;
    }
    case "selectZone": {
      const zone = ZONES[action.zoneId];
      if (!zone || zoneTier(zone) > state.unlockedZone || zone.id === state.zoneId) return state;
      const mobIndex = state.round.points >= state.round.target ? nextMobIndex(0, state.round.points, state.round.target) : 0;
      const m = mobAt(zone.id, mobIndex);
      const af = m.isBoss ? bossAffix(state.totals.roundsWon) : rollAffix(zone.id);
      const hp = Math.max(1, Math.round(m.hp * affixMods(af).hpMul));
      return {
        ...state,
        zoneId: zone.id,
        encounterCounters: 0,
        bossParries: 0,
        mobIndex,
        mobAffix: af,
        mobHp: hp,
        portWave: undefined,
        mobMaxHp: hp,
        shop: rollShop(action.zoneId),
        shopRefreshIn: 15,
      };
    }
    case "spendPoint":
    case "allocatePoints": {
      const { strength, dexterity, vitality } = action.type === "allocatePoints"
        ? action.points
        : {
            strength: Number(action.stat === "strength"),
            dexterity: Number(action.stat === "dexterity"),
            vitality: Number(action.stat === "vitality"),
          };
      if (![strength, dexterity, vitality].every(value => Number.isSafeInteger(value) && value >= 0)) return state;
      const cost = strength + dexterity + vitality;
      if (!cost || cost > state.unspentPoints || state.stats.vitality + vitality > MAX_VITALITY) return state;
      return {
        ...state,
        unspentPoints: state.unspentPoints - cost,
        stats: {
          strength: state.stats.strength + strength,
          dexterity: state.stats.dexterity + dexterity,
          vitality: state.stats.vitality + vitality,
        },
      };
    }
    case "claimPortPiece":
    case "claimSetPiece": {
      const key = action.type === "claimPortPiece" ? "portReward" : action.reward;
      const progress = state[key];
      if (!progress || progress.claimed || progress.wins < setRewardWins) return state;
      const piece = missingSetPieces(key, state.inventory, state.equipped).find(piece => piece.slot === action.slot);
      const zone = setRewardZone(key);
      if (!piece || !zone) return state;
      const item = { ...generateItem(zone.id, piece.slot, "rare"), name: piece.name };
      return {
        ...state,
        inventory: [...state.inventory, item],
        [key]: { ...progress, claimed: true, itemId: item.id },
      };
    }
    case "equip": {
      const item = state.inventory.find((i) => i.id === action.itemId);
      if (!item || (!action.confirmSetBreak && brokenEquipmentSet(state.equipped, item))) return state;
      const inv = state.inventory.filter((i) => i.id !== action.itemId);
      const prev = state.equipped[item.slot];
      if (prev) inv.push(prev);
      return { ...state, inventory: inv, equipped: { ...state.equipped, [item.slot]: item } };
    }
    case "unequip": {
      const it = state.equipped[action.slot];
      if (!it) return state;
      const eq = { ...state.equipped }; delete eq[action.slot];
      return { ...state, equipped: eq, inventory: [...state.inventory, it] };
    }
    case "forgeLegend": {
      const item = state.inventory.find(i => i.id === action.itemId) ??
        Object.values(state.equipped).find(i => i.id === action.itemId);
      if (!item) return state;
      const recipe = legendaryRecipe(state, item);
      if (!recipe?.ready) return state;
      const legend: Item = { ...item, tier: "duck", saleLocked: true };
      const worn = state.equipped[item.slot]?.id === item.id;
      return {
        ...state, gold: state.gold - recipe.cost,
        equipped: worn ? { ...state.equipped, [item.slot]: legend } : state.equipped,
        inventory: worn ? state.inventory : state.inventory.map(i => i.id === item.id ? legend : i),
        log: pushLog(state.log, "⚒ Legenda · " + item.name),
      };
    }
    case "upgrade": {
      const findIn = (arr: Item[]) => arr.findIndex((i) => i.id === action.itemId);
      let item = state.inventory.find((i) => i.id === action.itemId)
              ?? Object.values(state.equipped).find((i) => i?.id === action.itemId);
      if (!item || item.level >= 10) return state;
      const level = action.toFive ? 5 : item.level + 1;
      const cost = action.toFive ? forgeBudget(item) : upgradeCost(item);
      if (level <= item.level || cost <= 0 || state.gold < cost) return state;
      const upgraded: Item = { ...item, level };
      const newInv = [...state.inventory];
      const idx = findIn(newInv);
      if (idx >= 0) newInv[idx] = upgraded;
      const newEq = { ...state.equipped };
      if (newEq[upgraded.slot]?.id === upgraded.id) newEq[upgraded.slot] = upgraded;
      return {
        ...state, gold: state.gold - cost, inventory: newInv, equipped: newEq,
        totals: { ...state.totals, upgrades: state.totals.upgrades + (level - item.level) },
        log: pushLog(state.log, `🔨 Ulepszono ${upgraded.name} do +${upgraded.level}`),
      };
    }
    case "toggleSaleLock": {
      if (!state.inventory.some(item => item.id === action.itemId)) return state;
      return { ...state, inventory: state.inventory.map(item =>
        item.id === action.itemId ? { ...item, saleLocked: !item.saleLocked } : item) };
    }
    case "sell": {
      const item = state.inventory.find((i) => i.id === action.itemId);
      if (!item || item.saleLocked) return state;
      const price = sellPrice(item);
      return {
        ...state,
        inventory: state.inventory.filter((i) => i.id !== action.itemId),
        gold: state.gold + price,
        totals: { ...state.totals, goldEarned: state.totals.goldEarned + price },
        log: pushLog(state.log, `💰 Sprzedano ${item.name} za ${price}🪙`),
      };
    }
    case "sellAllCommon": {
      const toSell = state.inventory.filter((i) => !i.saleLocked && i.tier === "common");
      if (toSell.length === 0) return state;
      const gain = toSell.reduce((a, b) => a + sellPrice(b), 0);
      return {
        ...state,
        inventory: state.inventory.filter((i) => i.saleLocked || i.tier !== "common"),
        gold: state.gold + gain,
        totals: { ...state.totals, goldEarned: state.totals.goldEarned + gain },
        log: pushLog(state.log, `💰 Sprzedano ${toSell.length} pospolitych za ${gain}🪙`),
      };
    }
    case "buy": {
      const offer = state.shop.find((o) => o.id === action.offerId);
      if (!offer || state.gold < offer.price) return state;
      return {
        ...state,
        gold: state.gold - offer.price,
        inventory: [...state.inventory, offer.item],
        shop: state.shop.filter((o) => o.id !== offer.id),
        log: pushLog(state.log, `🛒 Kupiono ${offer.item.name}`),
      };
    }
    case "refreshShop": {
      const cost = 25;
      if (state.gold < cost) return state;
      return { ...state, gold: state.gold - cost, shop: rollShop(state.zoneId), shopRefreshIn: 15 };
    }
    case "dismissDrop": return { ...state, lastDrop: null };
    case "dismissOffline": return { ...state, offlineSummary: null };
    case "toggleAutoSellCommon": return { ...state, autoSellCommon: !state.autoSellCommon };
    case "toggleAutoUpgrade": return { ...state, autoUpgrade: !state.autoUpgrade };
    case "toggleAutoEquipBetter": return { ...state, autoEquipBetter: !state.autoEquipBetter };
    case "clearLog": return { ...state, log: [] };
    case "sellTierAtMost": {
      const order: Tier[] = ["common", "rare", "epic", "duck"];
      const maxRank = order.indexOf(action.maxTier);
      const toSell = state.inventory.filter((i) => !i.saleLocked && order.indexOf(i.tier) <= maxRank);
      if (toSell.length === 0) return state;
      const gain = toSell.reduce((a, b) => a + sellPrice(b), 0);
      return {
        ...state,
        inventory: state.inventory.filter((i) => i.saleLocked || order.indexOf(i.tier) > maxRank),
        gold: state.gold + gain,
        totals: { ...state.totals, goldEarned: state.totals.goldEarned + gain },
        log: pushLog(state.log, `💰 Sprzedano ${toSell.length} przedmiotów (≤ ${action.maxTier}) za ${gain}🪙`),
      };
    }
    case "equipBestPerSlot": {
      let inv = [...state.inventory];
      let equipped = { ...state.equipped };
      let swaps = 0;
      for (const slot of ["weapon", "helmet", "armor", "amulet"] as Slot[]) {
        const candidates = inv.filter((i) => i.slot === slot && !brokenEquipmentSet(equipped, i));
        if (candidates.length === 0) continue;
        const best = candidates.reduce((a, b) => (itemStat(a) >= itemStat(b) ? a : b));
        const cur = equipped[slot];
        const curPower = cur ? itemStat(cur) : 0;
        if (itemStat(best) > curPower) {
          inv = inv.filter((i) => i.id !== best.id);
          if (cur) inv.push(cur);
          equipped[slot] = best;
          swaps++;
        }
      }
      if (swaps === 0) return state;
      return { ...state, inventory: inv, equipped, log: pushLog(state.log, `✨ Założono najlepsze (${swaps} slot${swaps === 1 ? "" : "y"})`) };
    }
    case "buyAll": {
      const { offers, remaining, total } = planBulkPurchase(state.shop, state.gold);
      const bought = offers.length;
      if (bought === 0) return state;
      if (action.expected && (action.expected.total !== total || action.expected.ids.length !== bought ||
        offers.some((offer, index) => offer.id !== action.expected?.ids[index]))) return state;
      const purchasedIds = new Set(offers.map(offer => offer.id));
      return {
        ...state, gold: remaining, shop: state.shop.filter(offer => !purchasedIds.has(offer.id)),
        inventory: [...state.inventory, ...offers.map(offer => offer.item)],
        log: pushLog(state.log, `🛒 Kupiono ${bought} przedmiot${bought === 1 ? "" : "y"} ze sklepu`),
      };
    }
    case "castSkill": {
      state = rolloverDaily(state);
      const def = SKILL_BY_ID[action.id];
      if (!def) return state;
      if (state.level < def.unlockLevel) return state;
      const now = Date.now();
      const rt = state.skills[action.id];
      if (!isReady(rt, now)) {
        return { ...state, log: pushLog(state.log, `⏳ ${def.name} niegotowe`) };
      }
      const newRt = startSkill(def, rt, now);
      const chain = action.campaign && activeChain(state, action.id, now);
      if (chain) newRt.cdUntil -= chain.ms;
      if (action.campaign && action.id !== "fala") newRt.cdUntil -= talentCooldownReduction(state, action.id);
      if (action.id === "wir" && action.campaign) {
        const profile = whirlwindProfile(state.whirlwindStyle);
        newRt.activeUntil = now + profile.durationMs;
        newRt.whirlwindStyle = profile.id;
      }
      const opening = action.campaign && openingEvolution(state, action.id, now);
      const wave = action.campaign && action.id === "fala" ? campaignWave(state, now, clickDamage(state)) : null;
      if (wave) {
        newRt.cdUntil = now + wave.cooldown;
        if (wave.finisher) newRt.finisher = wave.finisher;
      }
      let next: GameState = {
        ...state,
        skills: { ...state.skills, [action.id]: newRt },
        totals: { ...state.totals, skillCasts: state.totals.skillCasts + 1 },
        log: pushLog(state.log, `${def.icon} ${def.name}!` + (chain ? ` · ${chain.name} −${chain.ms / 1000} s` : "")),
      };
      if (opening) {
        const target = next.skills[opening.target];
        next.skills[opening.target] = { ...target, activeUntil: target.activeUntil + 1000 };
        next.log = pushLog(next.log, opening.name + " · " + opening.cue);
      }
      if (action.id === "fala") {
        if (action.campaign && isActive(state.skills.furia, now)) {
          next = advanceMastery(next, "wave", (state.mastery?.wave ?? 0) + 1);
        }
        if (wave?.port) next.portWave = "spent";
        if (wave && (wave.windExtension || wave.windRefund)) {
          const wind = next.skills.wir;
          next.skills.wir = { ...wind, activeUntil: wind.activeUntil + wave.windExtension, cdUntil: wind.cdUntil - wave.windRefund };
        }
        if (wave?.furyExtension) {
          const fury = next.skills.furia;
          next.skills.furia = { ...fury, activeUntil: fury.activeUntil + wave.furyExtension };
        }
        const dmg = wave?.damage ?? Math.round(clickDamage(state) * waveDamageMultiplier(state, now));
        const res = dealDamageEx(next, dmg, { goldMul: 1.5, campaign: action.campaign });
        next = {
          ...res.state,
          totals: { ...res.state.totals, furyWaves: res.state.totals.furyWaves + Number(isActive(state.skills.furia, now)) },
          log: pushLog(res.state.log, `💰 Złota Fala — ${dmg} dmg` +
            (wave?.effects ? " · " + wave.effects : "") + (wave?.port ? " · Port +20%" : "") + (wave?.street ? " · Furia +1 s" : "") +
            (wave?.lake ? " · Rusałka −3 s" : "") + (wave?.vortex ? " · Pod prąd +15%" : "")),
        };
      }
      return next;
    }
    case "refreshDaily": return rolloverDaily(state);
    case "claimQuest": {
      const q = state.daily.quests.find((x) => x.id === action.questId);
      if (!q || q.claimed) return state;
      const t = state.totals as unknown as Record<string, number>;
      const b = state.daily.baseline as Record<string, number>;
      if (!isQuestComplete(q, t, b)) return state;

      const tpl = templateFor(q.metric);
      let next: GameState = {
        ...state,
        gold: state.gold + q.rewardGold,
        xp: state.xp + q.rewardXp,
        totals: { ...state.totals, goldEarned: state.totals.goldEarned + q.rewardGold },
        daily: {
          ...state.daily,
          quests: state.daily.quests.map((x) => (x.id === q.id ? { ...x, claimed: true } : x)),
        },
        log: pushLog(state.log, `${tpl.icon} Misja ukończona! +${q.rewardGold}🪙 +${q.rewardXp}xp`),
      };

      // Bonus za komplet misji dnia
      const allClaimed = next.daily.quests.every((x) => x.claimed);
      if (allClaimed) {
        const bonusGold = next.daily.quests.reduce((a, x) => a + x.rewardGold, 0);
        next = {
          ...next,
          gold: next.gold + bonusGold,
          totals: { ...next.totals, goldEarned: next.totals.goldEarned + bonusGold },
          log: pushLog(next.log, `🎉 Komplet dziennych misji! Bonus +${bonusGold}🪙`),
        };
      }

      // Level upy po nagrodzie XP
      return applyLevelUps(next);
    }
    case "setRoundTarget": {
      const target = clampRoundTarget(action.target);
      if (target === state.round.target) return state;
      const points = Math.min(state.round.points, target);
      return { ...state, round: { points, target }, log: pushLog(state.log, `⚙️ Próg rundy: ${target} pkt`) };
    }
    case "spendGold": {
      const amount = Math.max(0, Math.round(action.amount));
      if (state.gold < amount) return state;
      return { ...state, gold: state.gold - amount, log: pushLog(state.log, `${action.label} -${amount}🪙`) };
    }
    case "grantReward": {
      const gold = Math.max(0, Math.round(action.gold));
      const xp = Math.max(0, Math.round(action.xp));
      let next: GameState = {
        ...state,
        gold: state.gold + gold,
        xp: state.xp + xp,
        totals: { ...state.totals, goldEarned: state.totals.goldEarned + gold },
        log: pushLog(state.log, `${action.label} +${gold}🪙 +${xp}xp`),
      };
      return applyLevelUps(next);
    }
    case "prestige": {
      if (!canPrestige(state.level)) return state;
      const gained = prestigePointsFor(state.level);
      const fresh = initialState();
      const points = state.prestige.points + gained;
      const nextPrestige = { points, resets: state.prestige.resets + 1, history: state.prestige.history ?? [] };
      const entry: PrestigeEntry = {
        ts: Date.now(),
        index: state.prestige.resets + 1,
        levelBefore: state.level,
        levelAfter: fresh.level,
        goldBefore: state.gold,
        gained,
        pointsAfter: points,
        multBefore: prestigeMultiplier(state.prestige),
        multAfter: prestigeMultiplier(nextPrestige),
        clickBefore: clickDamage(state),
        clickAfter: clickDamage({ ...fresh, prestige: nextPrestige }),
        dpsBefore: autoDps(state),
        dpsAfter: autoDps({ ...fresh, prestige: nextPrestige }),
      };
      return {
        ...fresh,
        // Zachowujemy meta-postęp:
        furyStyle: state.furyStyle,
        waveStyle: state.waveStyle,
        campaignTalent: state.campaignTalent,
        campaignPath: state.campaignPath,
        mastery: state.mastery,
        branches: state.branches,
        advancedCampaignTalents: state.advancedCampaignTalents,
        portReward: state.portReward,
        rusalkaReward: state.rusalkaReward,
        streetReward: state.streetReward,
        whirlwindStyle: state.whirlwindStyle,
        totals: state.totals,
        achievements: state.achievements,
        autoSellCommon: state.autoSellCommon,
        autoUpgrade: state.autoUpgrade,
        autoEquipBetter: state.autoEquipBetter,
        prestige: { ...nextPrestige, history: [entry, ...(state.prestige.history ?? [])].slice(0, PRESTIGE_HISTORY_MAX) },
        daily: state.daily,
        expedition: state.expedition,
        expeditionPostcards: state.expeditionPostcards,
        cityStamps: state.cityStamps,
        roundHistory: state.roundHistory,
        round: { points: 0, target: state.round.target },
        log: pushLog(state.log, `🥚 Odrodzenie #${state.prestige.resets + 1}! +${gained} pkt prestiżu (łącznie ${points})`),
      };
    }

  }
}

function findAffordableUpgrade(state: GameState): { item: Item; cost: number } | undefined {
  if (!state.autoUpgrade) return;
  let best: { item: Item; cost: number } | undefined;
  for (const item of Object.values(state.equipped)) {
    if (!item || item.level >= 10) continue;
    const cost = upgradeCost(item);
    if (cost <= state.gold && (!best || cost < best.cost)) best = { item, cost };
  }
  return best;
}

/** Auto-ulepsza założone przedmioty od najtańszego. Limit per akcję chroni przed wyczerpaniem złota. */
function applyAutoUpgrade(state: GameState, silent = false): GameState {
  if (!state.autoUpgrade) return state;
  let cur = state;
  let upgrades = 0;
  const MAX_PER_TICK = 25;
  while (upgrades < MAX_PER_TICK) {
    const upgrade = findAffordableUpgrade(cur);
    if (!upgrade) break;
    const upgraded: Item = { ...upgrade.item, level: upgrade.item.level + 1 };
    const newEq = { ...cur.equipped, [upgraded.slot]: upgraded };
    const newInv = cur.inventory.map((i) => (i.id === upgraded.id ? upgraded : i));
    cur = { ...cur, gold: cur.gold - upgrade.cost, equipped: newEq, inventory: newInv };
    upgrades++;
  }
  if (upgrades === 0) return state;
  return {
    ...cur,
    totals: { ...cur.totals, upgrades: cur.totals.upgrades + upgrades },
    log: silent ? cur.log : pushLog(cur.log, `🔨 Auto-ulepszono ${upgrades}× założony sprzęt`),
  };
}

/** Eksport dla testów jednostkowych. */
export function gameReducer(state: GameState, action: Action): GameState {
  return withAchievements(state, applyAutoUpgrade(baseReducer(state, action)));
}
const reducer = gameReducer;

/** Eksport dla testów jednostkowych. */
export function createInitialState(): GameState {
  return initialState();
}

export function resumeGame(state: GameState, now: number): GameState {
  const elapsed = Math.min(8 * 3600, Math.floor((now - (state.lastSavedTs ?? now)) / 1000));
  const resumed = { ...state, lastSavedTs: now, lastRoundRewardIsLive: false };
  if (elapsed <= 0) return resumed;
  if (autoDps(state) <= 0) {
    if (elapsed <= 30 || state.totals.clicks === 0 || state.totals.roundsWon > 1) return resumed;
    return {
      ...resumed,
      offlineSummary: { manual: true, seconds: elapsed, gold: 0, xp: 0, kills: 0, bossKills: 0, expeditionGold: 0 },
    };
  }

  const { state: simulated, gain } = simulateOffline(state, elapsed);
  return {
    ...simulated,
    lastSavedTs: now,
    lastRoundRewardIsLive: false,
    offlineSummary: elapsed > 30 ? { seconds: elapsed, ...gain } : state.offlineSummary,
    log: elapsed > 30
      ? pushLog(simulated.log, "💤 Powrót do gry po " + formatDuration(elapsed))
      : simulated.log,
  };
}

function readLocalGame(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    const parsed = raw ? readSavedGame(JSON.parse(raw)) : null;
    return parsed ? hydrate(parsed) : null;
  } catch {
    return null;
  }
}

export function useGameState(mode: "campaign" | "standard" = "standard") {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);
  const [loaded, setLoaded] = useState(false);
  const paused = useRef(true);
  const checkpoint = useRef<GameState | null>(null);
  const pendingSave = useRef<number | undefined>(undefined);

  function flushCheckpoint() {
    window.clearTimeout(pendingSave.current);
    pendingSave.current = undefined;
    const snapshot = checkpoint.current;
    if (!snapshot) return;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        ...snapshot, lastRoundRewardIsLive: undefined, offlineSummary: null,
      }));
    } catch {}
  }

  useEffect(() => {
    let timer: number | undefined;
    function pause() {
      if (pendingSave.current !== undefined) flushCheckpoint();
      paused.current = true;
      window.clearInterval(timer);
    }
    function resume() {
      if (document.hidden || !paused.current) return;
      paused.current = false;
      const saved = readLocalGame();
      const local = checkpoint.current;
      // Zachowaj otwarte podsumowanie tylko dla tego samego zapisu.
      const source = local && (!saved || saved.lastSavedTs === local.lastSavedTs) ? local : saved;
      if (source) {
        const next = resumeGame(source, Date.now());
        const legendary = next.totals.legendaryDrops - source.totals.legendaryDrops;
        for (let i = 0; i < legendary; i++) trackEvent("drop_legendary", 0, "zdobyte offline");
        dispatch({ type: "load", state: next });
      }
      setLoaded(true);
      timer = window.setInterval(() => {
        if (document.hidden) pause();
        else dispatch({ type: "tick", dt: 1, campaign: mode === "campaign" });
      }, 1000);
    }
    function onVisibilityChange() {
      if (document.hidden) pause();
      else resume();
    }
    function onReplaced() {
      window.clearTimeout(pendingSave.current);
      pendingSave.current = undefined;
      if (paused.current) return;
      const save = readLocalGame();
      if (save) dispatch({ type: "load", state: { ...save, lastSavedTs: Date.now() } });
    }
    resume();
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pagehide", pause);
    window.addEventListener("pageshow", resume);
    window.addEventListener("kaczygang:save-replaced", onReplaced);
    return () => {
      pause();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pagehide", pause);
      window.removeEventListener("pageshow", resume);
      window.removeEventListener("kaczygang:save-replaced", onReplaced);
    };
  }, [mode]);

  useEffect(() => {
    if (!loaded || paused.current) return;
    checkpoint.current = { ...state, lastSavedTs: Date.now() };
    if (pendingSave.current === undefined) pendingSave.current = window.setTimeout(flushCheckpoint, 400);
  }, [loaded, state]);

  /** Wykonaj klik z rzutem krytycznym — zwraca info dla UI. */
  function performClick(combo = 0, counter: Counter = false, directionBonus = false, linked = false) {
    const at = Date.now();
    const hit = rollAttack(state, combo, at, Math.random(), counter, mode === "campaign" && directionBonus, mode === "campaign" && linked);
    const strike = mode === "campaign" ? { combo, counter, at, campaign: true } : {};
    dispatch({ type: "click", dmg: hit.dmg, crit: hit.crit, ...strike });
    return hit;
  }

  return {
    state,
    dispatch,
    loaded,
    performClick,
    clickDmg: clickDamage(state),
    dps: autoDps(state),
    critChance: critChance(state),
    critMult: critMult(state),
  };
}
