import { useEffect, useReducer, useRef } from "react";
import { ZONES, MOBS_PER_BOSS, generateItem, itemStat, upgradeCost, xpForLevel, type Item, type Slot } from "./data";

export interface PlayerStats {
  strength: number;   // click dmg
  dexterity: number;  // auto dps
  vitality: number;   // not used yet (player doesn't die in v1)
}

export interface ShopOffer {
  id: string;
  item: Item;
  price: number;
}

export interface GameState {
  level: number;
  xp: number;
  gold: number;
  unspentPoints: number;
  stats: PlayerStats;

  zoneId: number;
  unlockedZone: number;
  mobIndex: number;     // 0..MOBS_PER_BOSS-1, last is boss
  mobHp: number;
  mobMaxHp: number;
  mobsKilled: number;

  inventory: Item[];
  equipped: Partial<Record<Slot, Item>>;

  shop: ShopOffer[];
  shopRefreshIn: number; // mobs until refresh

  log: string[];
  lastDrop: { item: Item; ts: number } | null;
}

type Action =
  | { type: "tick"; dt: number }
  | { type: "click" }
  | { type: "selectZone"; zoneId: number }
  | { type: "spendPoint"; stat: keyof PlayerStats }
  | { type: "equip"; itemId: string }
  | { type: "unequip"; slot: Slot }
  | { type: "upgrade"; itemId: string }
  | { type: "sell"; itemId: string }
  | { type: "buy"; offerId: string }
  | { type: "refreshShop" }
  | { type: "dismissDrop" }
  | { type: "reset" }
  | { type: "load"; state: GameState };

const SAVE_KEY = "kaczygang.save.v1";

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

function clickDamage(s: GameState): number {
  const wep = s.equipped.weapon;
  const wepDmg = wep ? itemStat(wep) : 0;
  return Math.max(1, s.stats.strength * 2 + wepDmg);
}

function autoDps(s: GameState): number {
  let dps = s.stats.dexterity;
  for (const slot of ["helmet", "armor", "amulet"] as Slot[]) {
    const it = s.equipped[slot];
    if (it) dps += itemStat(it);
  }
  return dps;
}

function pushLog(log: string[], msg: string) {
  return [msg, ...log].slice(0, 20);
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
  };
}

function dealDamage(s: GameState, dmg: number): GameState {
  if (dmg <= 0) return s;
  let mobHp = s.mobHp - dmg;
  if (mobHp > 0) return { ...s, mobHp };

  // Mob killed
  const { gold, xp, isBoss, mob } = mobAt(s.zoneId, s.mobIndex);
  let newState: GameState = {
    ...s,
    mobHp: 0,
    gold: s.gold + gold,
    xp: s.xp + xp,
    mobsKilled: s.mobsKilled + 1,
    log: pushLog(s.log, `${isBoss ? "💀 BOSS" : "✓"} ${mob.name} +${gold}🪙 +${xp}xp`),
  };

  // Item drop — bosses guarantee at least rare, with chance for legendary
  const dropChance = isBoss ? 1 : 0.18;
  if (Math.random() < dropChance) {
    let tier: Item["tier"] | undefined;
    if (isBoss) {
      const r = Math.random();
      tier = r < 0.05 ? "duck" : r < 0.45 ? "epic" : "rare";
    }
    const item = generateItem(s.zoneId, undefined, tier);
    newState.inventory = [...newState.inventory, item];
    newState.lastDrop = { item, ts: Date.now() };
    const tierLabel = { common: "Pospolity", rare: "Rzadki", epic: "Epicki", duck: "Legendarny" }[item.tier];
    newState.log = pushLog(newState.log, `🎁 Drop [${tierLabel}]: ${item.name}`);
  }

  // Level up loop
  while (newState.xp >= xpForLevel(newState.level)) {
    newState.xp -= xpForLevel(newState.level);
    newState.level += 1;
    newState.unspentPoints += 1;
    newState.log = pushLog(newState.log, `⬆️ Level up! Poziom ${newState.level} (+1 punkt)`);
    // unlock next zone
    for (const z of ZONES) {
      if (z.unlockLevel <= newState.level && z.id > newState.unlockedZone) {
        newState.unlockedZone = z.id;
        newState.log = pushLog(newState.log, `🗺️ Odblokowano: ${z.name}!`);
      }
    }
  }

  // Shop refresh tick
  newState.shopRefreshIn -= 1;
  if (newState.shopRefreshIn <= 0) {
    newState.shop = rollShop(newState.zoneId);
    newState.shopRefreshIn = 15;
  }

  // Next mob
  let nextIndex = (s.mobIndex + 1) % MOBS_PER_BOSS;
  const next = mobAt(newState.zoneId, nextIndex);
  newState.mobIndex = nextIndex;
  newState.mobHp = next.hp;
  newState.mobMaxHp = next.hp;
  return newState;
}

function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case "load": return action.state;
    case "reset": return initialState();
    case "click": return dealDamage(state, clickDamage(state));
    case "tick": {
      const dps = autoDps(state);
      if (dps <= 0) return state;
      const dmg = dps * action.dt;
      // accumulate fractional via integer rounding ~ ok for casual
      return dealDamage(state, Math.max(1, Math.round(dmg)));
    }
    case "selectZone": {
      if (action.zoneId > state.unlockedZone) return state;
      const m = mobAt(action.zoneId, 0);
      return {
        ...state,
        zoneId: action.zoneId,
        mobIndex: 0,
        mobHp: m.hp,
        mobMaxHp: m.hp,
        shop: rollShop(action.zoneId),
        shopRefreshIn: 15,
      };
    }
    case "spendPoint": {
      if (state.unspentPoints <= 0) return state;
      return {
        ...state,
        unspentPoints: state.unspentPoints - 1,
        stats: { ...state.stats, [action.stat]: state.stats[action.stat] + 1 },
      };
    }
    case "equip": {
      const item = state.inventory.find(i => i.id === action.itemId);
      if (!item) return state;
      const inv = state.inventory.filter(i => i.id !== action.itemId);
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
    case "upgrade": {
      const findIn = (arr: Item[]) => arr.findIndex(i => i.id === action.itemId);
      let item = state.inventory.find(i => i.id === action.itemId)
              ?? Object.values(state.equipped).find(i => i?.id === action.itemId);
      if (!item || item.level >= 10) return state;
      const cost = upgradeCost(item);
      if (state.gold < cost) return state;
      const upgraded: Item = { ...item, level: item.level + 1 };
      const newInv = [...state.inventory];
      const idx = findIn(newInv);
      if (idx >= 0) newInv[idx] = upgraded;
      const newEq = { ...state.equipped };
      if (newEq[upgraded.slot]?.id === upgraded.id) newEq[upgraded.slot] = upgraded;
      return { ...state, gold: state.gold - cost, inventory: newInv, equipped: newEq,
        log: pushLog(state.log, `🔨 Ulepszono ${upgraded.name} do +${upgraded.level}`) };
    }
    case "sell": {
      const item = state.inventory.find(i => i.id === action.itemId);
      if (!item) return state;
      const price = Math.max(2, Math.round(itemStat(item) * 1.5));
      return {
        ...state,
        inventory: state.inventory.filter(i => i.id !== action.itemId),
        gold: state.gold + price,
        log: pushLog(state.log, `💰 Sprzedano ${item.name} za ${price}🪙`),
      };
    }
    case "buy": {
      const offer = state.shop.find(o => o.id === action.offerId);
      if (!offer || state.gold < offer.price) return state;
      return {
        ...state,
        gold: state.gold - offer.price,
        inventory: [...state.inventory, offer.item],
        shop: state.shop.filter(o => o.id !== offer.id),
        log: pushLog(state.log, `🛒 Kupiono ${offer.item.name}`),
      };
    }
    case "refreshShop": {
      const cost = 25;
      if (state.gold < cost) return state;
      return { ...state, gold: state.gold - cost, shop: rollShop(state.zoneId), shopRefreshIn: 15 };
    }
    case "dismissDrop": return { ...state, lastDrop: null };
  }
}

export function useGameState() {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);
  const loaded = useRef(false);

  // Load
  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) dispatch({ type: "load", state: JSON.parse(raw) });
    } catch {}
    loaded.current = true;
  }, []);

  // Save
  useEffect(() => {
    if (!loaded.current) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch {}
  }, [state]);

  // Tick
  useEffect(() => {
    const id = setInterval(() => dispatch({ type: "tick", dt: 1 }), 1000);
    return () => clearInterval(id);
  }, []);

  return { state, dispatch, clickDmg: clickDamage(state), dps: autoDps(state) };
}
