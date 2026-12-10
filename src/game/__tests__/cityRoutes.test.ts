import { describe, expect, it, vi } from "vitest";
import { generateItem, MOBS_PER_BOSS, xpForLevel, ZONES } from "../data";
import { readSavedGame } from "../savedGame";
import { PASSPORT_REWARD, PASSPORT_ZONES } from "../cityPassport";
import { clickDamage, createInitialState, gameReducer, hydrate, rollAttack, simulateOffline } from "../useGameState";

const station = ZONES.find(zone => zone.landmark === "dworzec-niebuszewo")!;
const docks = ZONES.find(zone => zone.landmark === "lasztownia")!;
const castle = ZONES.find(zone => zone.landmark === "zamek")!;

describe("szczecińskie trasy", () => {
  it("nazywa lokalny łup późnych stref, zachowując poziom przedmiotu", () => {
    expect(generateItem(3, "amulet", "rare")).toMatchObject({
      name: "Szmaragd z Puszczy Bukowej", itemLevel: 4, tier: "rare",
    });
    expect(generateItem(4, "weapon", "epic")).toMatchObject({
      name: "Berło Króla Kaczora", itemLevel: 5, tier: "epic",
    });
  });

  it("odblokowuje równoległe trasy bez otwierania wyższych progów", () => {
    const fresh = createInitialState();
    expect(gameReducer(fresh, { type: "selectZone", zoneId: station.id }).zoneId).toBe(station.id);
    expect(gameReducer(fresh, { type: "selectZone", zoneId: docks.id })).toBe(fresh);
    const levelFive = gameReducer({ ...fresh, level: 4 }, { type: "grantReward", xp: xpForLevel(4), gold: 0, label: "Misja" });
    expect(gameReducer(levelFive, { type: "selectZone", zoneId: docks.id }).zoneId).toBe(docks.id);
    expect(gameReducer(levelFive, { type: "selectZone", zoneId: castle.id })).toBe(levelFive);
    const old = hydrate({ version: 7, level: 12, unlockedZone: 2, zoneId: 2, gold: 43 });
    const entered = gameReducer(old, { type: "selectZone", zoneId: castle.id });
    expect(hydrate(readSavedGame(entered))).toMatchObject({ zoneId: castle.id, unlockedZone: 2, gold: 43 });
    expect(generateItem(station.id, "amulet")).toMatchObject({ name: "Bilet z pętli na Orzeszkowej", itemLevel: 1 });
  });

  it.each([
    [docks, 75, 16], [docks, 74, 8], [castle, 35, 16], [castle, 36, 8],
    [station, 40, 16], [station, 39, 8], [station, 70, 16], [station, 71, 8],
  ])(
    "rozlicza granicę podatności bossa %#", (zone, hp, multiplier) => {
      const state = { ...createInitialState(), level: 12, zoneId: zone.id, mobIndex: MOBS_PER_BOSS - 1, mobHp: hp * 100, mobMaxHp: 10000 };
      const after = gameReducer(state, { type: "castSkill", id: "fala" });
      expect(state.mobHp - after.mobHp).toBe(clickDamage(state) * multiplier);
      expect(gameReducer(after, { type: "castSkill", id: "fala" }).mobHp).toBe(after.mobHp);
    }
  );

  it("zrównuje obrażenia offline z tyknięciami, także po końcu Wiru i zmianie ekwipunku", () => {
    vi.useFakeTimers();
    vi.spyOn(Math, "random").mockReturnValue(0.55);
    try {
      const start = Date.UTC(2026, 11, 8, 12);
      vi.setSystemTime(start);
      const fresh = createInitialState();
      const state = { ...fresh, zoneId: station.id, lastSavedTs: start, mobHp: 1, mobIndex: MOBS_PER_BOSS - 1,
        autoEquipBetter: true, stats: { ...fresh.stats, dexterity: 2 },
        skills: { ...fresh.skills, wir: { activeUntil: start + 3500, cdUntil: start + 60000 } } };
      let live = state as typeof fresh;
      for (let second = 1; second <= 13; second++) {
        vi.setSystemTime(start + second * 1000);
        live = gameReducer(live, { type: "tick", dt: 1 });
      }
      const offline = simulateOffline(state, 13).state;
      expect(offline.equipped.armor).toBeDefined();
      expect([offline.mobHp, offline.totals.dmgDealt, offline.gold, offline.totals.kills])
        .toEqual([live.mobHp, live.totals.dmgDealt, live.gold, live.totals.kills]);
    } finally { vi.restoreAllMocks(); vi.useRealTimers(); }
  });

  it("stosuje Furię do trafienia z kombinacji i liczy jeden atak", () => {
    const fresh = createInitialState();
    const active = gameReducer(fresh, { type: "castSkill", id: "furia" });
    const hit = rollAttack(active, 5, Date.now(), 0.99);
    expect(hit.dmg).toBe(Math.round(clickDamage(active) * 2.5) * 2);
    expect(gameReducer(active, { type: "click", ...hit }).totals.clicks).toBe(1);
  });

  it("przyznaje ostatnią pieczątkę offline i wypłaca komplet jeden raz", () => {
    const now = new Date();
    const random = vi.spyOn(Math, "random").mockReturnValue(0.55);
    try {
      const fresh = createInitialState();
      const ready = {
        ...fresh, lastSavedTs: now.getTime(), zoneId: station.id, stats: { ...fresh.stats, dexterity: 2 },
        mobIndex: MOBS_PER_BOSS - 1, mobHp: 1,
        cityStamps: PASSPORT_ZONES.filter(zone => zone.id !== station.id).map(zone => zone.landmark),
      };
      const live = gameReducer(ready, { type: "tick", dt: 1 });
      const offline = simulateOffline(ready, 1).state;
      expect(offline.gold).toBe(live.gold);
      expect(offline.cityStamps).toEqual(live.cityStamps);

      const reloaded = hydrate(readSavedGame(live));
      expect(reloaded.cityStamps).toHaveLength(PASSPORT_ZONES.length);
      const secondWin = gameReducer({ ...reloaded, mobIndex: MOBS_PER_BOSS - 1, mobAffix: null, mobHp: 1 }, { type: "tick", dt: 1 });
      expect(live.gold - secondWin.gold + reloaded.gold).toBe(PASSPORT_REWARD + 40);
      expect(secondWin.cityStamps).toEqual(reloaded.cityStamps);
    } finally { random.mockRestore(); }
  });

  it("uwzględnia zmianę DPS po automatycznym ulepszeniu także offline", () => {
    const fresh = createInitialState();
    const item = generateItem(0, "armor", "common");
    const state = {
      ...fresh, gold: 1000, mobHp: 100000, mobMaxHp: 100000,
      equipped: { armor: item }, autoUpgrade: true,
    };
    const live = Array.from({ length: 5 }).reduce<typeof fresh>(
      (current) => gameReducer(current, { type: "tick", dt: 1 }), state,
    );
    const offline = simulateOffline(state, 5).state;
    expect(offline.mobHp).toBe(live.mobHp);
    expect(offline.gold).toBe(live.gold);
    expect(offline.equipped.armor?.level).toBeGreaterThan(item.level);
  });
});
