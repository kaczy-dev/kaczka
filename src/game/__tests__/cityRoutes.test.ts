import { describe, expect, it, vi } from "vitest";
import { generateItem, MOBS_PER_BOSS, xpForLevel, ZONES } from "../data";
import { readSavedGame } from "../savedGame";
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

  it.each([[docks, 75, 16], [docks, 74, 8], [castle, 35, 16], [castle, 36, 8]])(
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
});
