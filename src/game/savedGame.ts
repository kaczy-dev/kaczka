import { z } from "zod";
import { AFFIX_BY_ID, MOBS_PER_BOSS, MAX_ZONE_TIER, SLOT_INFO, TIER_INFO, ZONES } from "./data";

export const SAVE_VERSION = 7;

const finite = z.number().finite();
const counter = finite.nonnegative();
const index = (max: number) => counter.int().max(max);
const roundReward = z.object({
  round: counter.int().min(1),
  zoneId: index(ZONES.length - 1),
  gold: counter,
  xp: counter,
  expeditionGold: counter,
  passportGold: counter,
  gilded: z.boolean(),
  perfectGold: counter.optional(),
});

export type RoundReward = z.infer<typeof roundReward>;
export const ROUND_HISTORY_LIMIT = 5;

export function readRoundHistory(raw: unknown, legacyReward: unknown, roundsWon: number): RoundReward[] {
  const entries = Array.isArray(raw) ? [...raw, legacyReward] : [legacyReward];
  const byRound = new Map<number, RoundReward>();
  for (const entry of entries) {
    const result = roundReward.safeParse(entry);
    if (result.success && result.data.round <= roundsWon && !byRound.has(result.data.round)) {
      byRound.set(result.data.round, result.data);
    }
  }
  return [...byRound.values()].sort((a, b) => b.round - a.round).slice(0, ROUND_HISTORY_LIMIT);
}

const item = z
  .object({
    id: z.string(),
    name: z.string(),
    slot: z.string().refine((value) => Object.hasOwn(SLOT_INFO, value)),
    tier: z.string().refine((value) => Object.hasOwn(TIER_INFO, value)),
    level: counter,
    itemLevel: counter,
    baseStat: counter,
    saleLocked: z.boolean().optional(),
  })
  .passthrough();

// Older saves may omit fields that hydrate() fills through migrations and defaults.
const savedGame = z
  .object({
    version: index(SAVE_VERSION).optional(),
    level: counter.int().min(1).optional(),
    xp: counter.optional(),
    gold: counter.optional(),
    unspentPoints: counter.optional(),
    stats: z.record(z.string(), finite).optional(),
    zoneId: index(ZONES.length - 1).optional(),
    unlockedZone: index(MAX_ZONE_TIER).optional(),
    mobIndex: index(MOBS_PER_BOSS - 1).optional(),
    mobHp: finite.optional(),
    mobMaxHp: counter.optional(),
    mobsKilled: counter.optional(),
    mobAffix: z
      .string()
      .refine((value) => Object.hasOwn(AFFIX_BY_ID, value))
      .nullish(),
    inventory: z.array(item).optional(),
    equipped: z.record(z.string(), item).optional(),
    shop: z.array(z.object({ id: z.string(), item, price: counter })).optional(),
    shopRefreshIn: finite.optional(),
    log: z.array(z.string()).optional(),
    lastDrop: z.object({ item, ts: finite }).nullish(),
    totals: z.record(z.string(), counter).optional(),
    prestige: z
      .object({ resets: counter.optional(), points: counter.optional() })
      .passthrough()
      .optional(),
    lastSavedTs: counter.nullish(),
  })
  .passthrough()
  .refine((value) => Object.keys(value).length > 0);

export function readSavedGame(raw: unknown) {
  const result = savedGame.safeParse(raw);
  return result.success ? result.data : null;
}
