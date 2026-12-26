import { describe, expect, it, vi } from "vitest";
import { generateItem, MOBS_PER_BOSS, xpForLevel, ZONES } from "../data";
import { readSavedGame } from "../savedGame";
import { PASSPORT_REWARD, PASSPORT_ZONES } from "../cityPassport";
import { nextCityDiscovery } from "../cityDiscoveries";
import { cityTrailFor, cityTrailProgress, cityTrails } from "../cityTrails";
import { goldenWaveWindow } from "../skills";
import { clickDamage, createInitialState, gameReducer, hydrate, rollAttack, simulateOffline } from "../useGameState";

const station = ZONES.find(zone => zone.landmark === "dworzec-niebuszewo")!;
const docks = ZONES.find(zone => zone.landmark === "lasztownia")!;
const castle = ZONES.find(zone => zone.landmark === "zamek")!;
const market = ZONES.find(zone => zone.landmark === "manhattan")!;
const pub = ZONES.find(zone => zone.landmark === "pub-klatka-43")!;
const landmarks = ZONES.flatMap(zone => zone.landmark ? [zone.landmark] : []);

describe("szczecińskie trasy", () => {
  it("przypisuje portret każdemu zwykłemu przeciwnikowi i różnicuje sylwetki w obrębie strefy", () => {
    for (const zone of ZONES) {
      expect(zone.mobs.every(mob => mob.art)).toBe(true);
      expect(new Set(zone.mobs.map(mob => mob.art)).size).toBe(zone.mobs.length);
    }
  });

  it("przypisuje każdą kartę do jednego szlaku i domyka historię niezależnie od kolejności kart", () => {
    const assigned = cityTrails.flatMap(trail => trail.landmarks);
    expect(assigned.slice().sort()).toEqual([...landmarks].sort());
    const trail = cityTrailFor("dworzec-niebuszewo")!;
    expect(cityTrailProgress(trail, ["park-kasprowicza", "dworzec-niebuszewo"])).toMatchObject({
      collected: 2, complete: false, next: { landmark: "lucznicza" },
    });
    expect(cityTrailProgress(trail, ["park-kasprowicza", "dworzec-niebuszewo", "lucznicza"])).toEqual({
      collected: 3, complete: true, next: undefined,
    });
  });

  it("proponuje odkrywkę w bieżącej strefie, a po niej kolejną z atlasu", () => {
    expect(nextCityDiscovery([], station.id, 0)?.id).toBe(station.id);
    expect(nextCityDiscovery(["dworzec-niebuszewo"], station.id, 0)?.landmark).toBe("waly-chrobrego");
    const remainingLocked = nextCityDiscovery(["dworzec-niebuszewo", "waly-chrobrego"], station.id, 0);
    expect(remainingLocked?.unlockLevel).toBe(5);
    expect(nextCityDiscovery(landmarks, station.id, 0)).toBeUndefined();
  });

  it("odblokowuje nowe areny na dotychczasowych progach i zachowuje osiem pieczątek", () => {
    const levelFive = hydrate({ version: 7, level: 5 });
    const levelTwelve = hydrate({ version: 7, level: 12 });
    expect(gameReducer(levelFive, { type: "selectZone", zoneId: market.id }).zoneId).toBe(market.id);
    expect(gameReducer(levelFive, { type: "selectZone", zoneId: pub.id })).toBe(levelFive);
    const entered = gameReducer(levelTwelve, { type: "selectZone", zoneId: pub.id });
    expect(hydrate(readSavedGame(entered)).zoneId).toBe(pub.id);
    expect(PASSPORT_ZONES).toHaveLength(8);
    const result = gameReducer({ ...entered, mobHp: 1, mobIndex: MOBS_PER_BOSS - 1 }, { type: "click", dmg: 2, crit: false });
    expect(result.cityStamps).toEqual(entered.cityStamps);
  });

  it("wzmacnia Furię w Klatce 43 tylko przy odsłoniętym bramkarzu", () => {
    const fresh = createInitialState();
    const state = {
      ...fresh, level: 12, zoneId: pub.id, mobIndex: MOBS_PER_BOSS - 1, mobHp: 35, mobMaxHp: 100,
      skills: { ...fresh.skills, furia: { activeUntil: 2000, cdUntil: 5000 } },
    };
    expect(rollAttack(state, 1, 1000, .99).dmg).toBe(Math.round(clickDamage(state) * 3));
    expect(rollAttack({ ...state, mobHp: 36 }, 1, 1000, .99).dmg).toBe(Math.round(clickDamage(state) * 2.5));
    expect(rollAttack(state, 1, 2000, .99).dmg).toBe(clickDamage(state));
  });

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
    [docks, 75, 16, "active"], [docks, 74, 8, "passed"],
    [castle, 35, 16, "active"], [castle, 36, 8, "upcoming"],
    [station, 40, 16, "active"], [station, 39, 8, "passed"],
    [station, 70, 16, "active"], [station, 71, 8, "upcoming"],
  ] as const)(
    "pokazuje i rozlicza granicę podatności bossa %#", (zone, hp, multiplier, timing) => {
      const state = { ...createInitialState(), level: 12, zoneId: zone.id, mobIndex: MOBS_PER_BOSS - 1, mobHp: hp * 100, mobMaxHp: 10000 };
      expect(goldenWaveWindow(state)?.timing).toBe(timing);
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

  it("wzmacnia Furię w środkowej części kolejnych rund, tylko przed bossem", () => {
    const now = 1000;
    const fresh = createInitialState();
    const state = {
      ...fresh,
      zoneId: station.id,
      round: { points: 400, target: 1000 },
      totals: { ...fresh.totals, roundsWon: 1 },
      skills: { ...fresh.skills, furia: { activeUntil: now + 5000, cdUntil: now + 20000 } },
    };
    const hit = (current = state, at = now) => rollAttack(current, 1, at, .99).dmg;
    expect(hit()).toBe(Math.round(clickDamage(state) * 3));
    expect(hit({ ...state, round: { ...state.round, points: 799 } })).toBe(hit());
    const normalFury = Math.round(clickDamage(state) * 2.5);
    expect(hit({ ...state, round: { ...state.round, points: 399 } })).toBe(normalFury);
    expect(hit({ ...state, round: { ...state.round, points: 800 } })).toBe(normalFury);
    expect(hit({ ...state, totals: fresh.totals })).toBe(normalFury);
    expect(hit({ ...state, mobIndex: MOBS_PER_BOSS - 1 })).toBe(normalFury);
    expect(hit(state, now + 5000)).toBe(clickDamage(state));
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
