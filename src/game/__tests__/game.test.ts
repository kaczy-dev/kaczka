import { describe, it, expect } from "vitest";
import { createInitialState, comboBonus, rollAttack, equipmentImpact, lootUpgrade, gameReducer, hydrate, migrateSave, SAVE_VERSION, clickDamage, autoDps } from "../useGameState";
import { prestigePointsFor, prestigeMultiplier, canPrestige, PRESTIGE_MIN_LEVEL } from "../prestige";
import { rollAffix, affixMods, AFFIX_BY_ID, expectedLegendariesPer1000, rollTier, type Item } from "../data";
import { prioritizeDailyQuests, questPct, rollDailyQuests, questProgress, todayKey, QUESTS_PER_DAY } from "../quests";
import { comboWindowMs, rolloverDaily } from "../useGameState";
import { rusalkaPieces } from "../rusalkaSet";

it("przyznaje brakującą część Ekipy spod 43 dopiero po trzecim bossie pubu", () => {
  const base = createInitialState();
  const boss = { ...base, zoneId: 9, mobIndex: 9, mobHp: 1, streetReward: { wins: 2, claimed: false } };
  const claim = { type: "claimSetPiece", reward: "streetReward", slot: "helmet" } as const;
  expect(gameReducer(boss, claim)).toBe(boss);
  const won = gameReducer(boss, { type: "click", campaign: true, dmg: 1 });
  expect(won.streetReward?.wins).toBe(3);
  const awarded = gameReducer({ ...won, inventory: [] }, claim);
  expect(awarded.inventory.some(item => item.name === "Kaszkiet spod 43")).toBe(true);
  expect(awarded.streetReward?.itemId).toBe(awarded.inventory[0]?.id);
  expect(gameReducer(awarded, { ...claim, slot: "weapon" })).toBe(awarded);
});

it("przedłuża Wir za pokonanie celu tylko raz na użycie w kampanii", () => {
  const base = createInitialState();
  const item = base.shop[0].item;
  const state = { ...base, level: 12, mobHp: 1, equipped: {
    armor: { ...item, id: "coat", slot: "armor" as const, name: rusalkaPieces.armor },
    amulet: { ...item, id: "medal", slot: "amulet" as const, name: rusalkaPieces.amulet },
  } };
  const active = gameReducer(state, { type: "castSkill", id: "wir", campaign: true });
  const hit = { type: "click", campaign: true, dmg: 1 } as const;
  expect(gameReducer(active, { ...hit, campaign: false }).skills.wir).toEqual(active.skills.wir);
  const extended = gameReducer(active, hit);
  expect(extended.skills.wir.activeUntil).toBe(active.skills.wir.activeUntil + 1000);
  const loaded = hydrate({ ...extended, mobHp: 1 });
  expect(gameReducer(loaded, hit).skills.wir).toEqual(extended.skills.wir);
});

describe("Specjalizacje Furii w kampanii", () => {
  it("odblokowuje wybór po bossie i przedłuża Furię tylko raz", () => {
    const base = createInitialState();
    const select = { type: "setFuryStyle", style: "shift" } as const;
    expect(gameReducer(base, select).furyStyle).toBe("base");
    const unlocked = gameReducer({ ...base, totals: { ...base.totals, bossKills: 1 } }, select);
    const active = gameReducer(hydrate(unlocked), { type: "castSkill", id: "furia" });
    const hit = { type: "click", combo: 5, dmg: 1 } as const;
    const extended = gameReducer(active, hit);
    expect(extended.skills.furia.activeUntil).toBe(active.skills.furia.activeUntil + 1000);
    expect(gameReducer(hydrate(extended), hit).skills.furia).toEqual(extended.skills.furia);
    expect(gameReducer(extended, { ...select, style: "riposte" }).furyStyle).toBe("shift");
  });

  it("rozróżnia kontrę i zwykły atak na odsłoniętego bossa", () => {
    const base = createInitialState();
    const active = gameReducer({ ...base, furyStyle: "riposte" }, { type: "castSkill", id: "furia" });
    const hit = { type: "click", dmg: 1 } as const;
    expect(gameReducer(active, { ...hit, counter: "exposed" }).skills).toEqual(active.skills);
    const riposte = gameReducer(active, { ...hit, counter: "perfect" });
    expect(riposte.skills.furia.cdUntil).toBe(active.skills.furia.cdUntil - 3000);
    expect(gameReducer(riposte, { ...hit, counter: true }).skills).toEqual(riposte.skills);
  });
});

describe("Złota Fala w kampanii", () => {
  it("odblokowuje talent od poziomu 5 i stosuje jego premię tylko w kampanii", () => {
    const base = createInitialState();
    const choose = { type: "setCampaignTalent", talent: "current" } as const;
    expect(gameReducer(base, choose)).toBe(base);
    const state = hydrate(gameReducer({ ...base, level: 5, mobHp: 1000, mobMaxHp: 1000 }, choose));
    const cast = { type: "castSkill", id: "fala" } as const;
    const damage = clickDamage(state) * 8;
    expect(gameReducer(state, cast).mobHp).toBe(1000 - damage);
    expect(gameReducer(state, { ...cast, campaign: true }).mobHp).toBe(1000 - Math.round(damage * 1.05));
  });
  it("odblokowuje jednorazową nagrodę po trzecim bossie Łasztowni", () => {
    const base = createInitialState();
    const boss = { ...base, zoneId: 6, mobIndex: 9, mobHp: 1, mobMaxHp: 100 };
    const hit = { type: "click", campaign: true, dmg: 1 } as const;
    const claim = { type: "claimPortPiece", slot: "amulet" } as const;
    expect(gameReducer(boss, { ...hit, campaign: false }).portReward).toBeUndefined();
    expect(gameReducer({ ...boss, zoneId: 0 }, hit).portReward).toBeUndefined();
    let state = boss;
    for (let win = 1; win <= 3; win++) {
      state = gameReducer({ ...state, mobIndex: 9, mobHp: 1 }, hit);
      expect(state.portReward?.wins).toBe(win);
      if (win < 3) expect(gameReducer(state, claim)).toBe(state);
    }
    state = hydrate({ ...state, inventory: [] });
    const rewarded = gameReducer(state, claim);
    expect(rewarded.inventory[0]?.name).toBe("Zawieszka z puszki paprykarza");
    const reloaded = hydrate(rewarded);
    expect(gameReducer(reloaded, { ...claim, slot: "weapon" })).toBe(reloaded);
  });
  it("wymaga potwierdzenia zamiany, która rozbija komplet portowy", () => {
    const base = createInitialState();
    const item = { ...base.shop[0].item, slot: "weapon" as const, name: "Broń próbna" };
    const state = { ...base, inventory: [item], equipped: {
      weapon: { ...item, id: "hook", name: "Hak Dźwigozaura" },
      amulet: { ...item, id: "pendant", slot: "amulet" as const, name: "Zawieszka z puszki paprykarza" },
    } };
    const equip = { type: "equip", itemId: item.id } as const;
    expect(gameReducer(state, equip)).toBe(state);
    expect(gameReducer(state, { ...equip, confirmSetBreak: true }).equipped.weapon).toEqual(item);
  });
  it("zużywa portową premię tylko raz na przeciwnika", () => {
    const base = createInitialState();
    const item = base.shop[0].item;
    const state = { ...base, level: 5, mobHp: 10000, mobMaxHp: 10000, equipped: {
      weapon: { ...item, slot: "weapon" as const, name: "Hak Dźwigozaura" },
      amulet: { ...item, slot: "amulet" as const, name: "Zawieszka z puszki paprykarza" },
    } };
    const hit = { type: "click", counter: "perfect", dmg: 1 } as const;
    const ready = hydrate(gameReducer(state, hit));
    expect(ready.portWave).toBe("ready");
    const after = gameReducer(ready, { type: "castSkill", id: "fala", campaign: true });
    expect(ready.mobHp - after.mobHp).toBe(Math.round(clickDamage(ready) * 8 * 1.2));
    expect(gameReducer(after, hit).portWave).toBe("spent");
    expect(gameReducer(after, { ...hit, dmg: after.mobHp }).portWave).toBeUndefined();
  });
  const cast = { type: "castSkill", id: "fala", campaign: true } as const;
  it("Przypływ skraca odnowienie tylko w oknie bossa kampanii", () => {
    const base = createInitialState();
    const boss = { ...base, level: 5, mobIndex: 9, mobHp: 900, mobMaxHp: 1000,
      totals: { ...base.totals, bossKills: 1 } };
    const tide = gameReducer(boss, { type: "setWaveStyle", style: "tide" });
    const start = Date.now();
    const after = gameReducer(tide, cast);
    expect(after.skills.fala.cdUntil).toBeLessThan(start + 32000);
    expect(after.skills.fala.cdUntil).toBeGreaterThanOrEqual(start + 31000);
    expect(gameReducer(tide, { ...cast, campaign: false }).skills.fala.cdUntil).toBeGreaterThanOrEqual(start + 35000);
    expect(gameReducer({ ...tide, mobHp: 500 }, cast).skills.fala.cdUntil).toBeGreaterThanOrEqual(start + 35000);
    expect(gameReducer(after, { type: "setWaveStyle", style: "ferry" }).skills).toEqual(after.skills);
  });
  it("Ostatni prom działa od dokładnie 20% HP po wczytaniu zapisu", () => {
    const base = createInitialState();
    const state = hydrate({ ...base, level: 5, waveStyle: "ferry", mobHp: 200, mobMaxHp: 1000,
      totals: { ...base.totals, bossKills: 1 } });
    expect(gameReducer(state, cast).mobHp).toBe(200 - Math.round(clickDamage(state) * 8 * 1.15));
    expect(gameReducer({ ...state, mobHp: 201 }, cast).mobHp).toBe(201 - clickDamage(state) * 8);
  });
});

describe("Witalność", () => {
  it("wydłuża serię i zwraca nadwyżkę z dawnego zapisu tylko raz", () => {
    expect(comboWindowMs(1)).toBe(1500);
    expect(comboWindowMs(2)).toBe(1520);
    const base = createInitialState();
    const loaded = hydrate({ ...base, stats: { ...base.stats, vitality: 19 }, unspentPoints: 2 });
    expect(loaded.stats.vitality).toBe(16);
    expect(comboWindowMs(loaded.stats.vitality)).toBe(1800);
    expect(loaded.unspentPoints).toBe(5);
    expect(hydrate(loaded).unspentPoints).toBe(5);
    expect(gameReducer(loaded, { type: "spendPoint", stat: "vitality" }).unspentPoints).toBe(5);
  });
});

describe("zakup zbiorczy", () => {
  it("chroni zablokowany przedmiot w każdej ścieżce sprzedaży", () => {
    const base = createInitialState();
    const item = { ...base.shop[0].item, tier: "common" as const };
    const state = gameReducer({ ...base, inventory: [item] }, { type: "toggleSaleLock", itemId: item.id });
    for (const action of [{ type: "sell", itemId: item.id }, { type: "sellAllCommon" },
      { type: "sellTierAtMost", maxTier: "rare" }] as const) {
      expect(gameReducer(hydrate(state), action).inventory).toEqual(state.inventory);
    }
    const unlocked = gameReducer(state, { type: "toggleSaleLock", itemId: item.id });
    expect(gameReducer(unlocked, { type: "sellAllCommon" }).inventory).toEqual([]);
  });
  it("nie kupuje zamiennika po odświeżeniu ofert", () => {
    const fresh = createInitialState();
    const offer = { ...fresh.shop[0], price: 20 };
    const state = { ...fresh, gold: 30, shop: [{ ...offer, id: "nowa-oferta" }] };
    const result = gameReducer(state, { type: "buyAll", expected: { ids: [offer.id], total: 20 } });
    expect(result.gold).toBe(30);
    expect(result.inventory).toEqual(state.inventory);
    expect(result.shop).toEqual(state.shop);
  });
});

describe("seria na Arenie", () => {
  it.each([[1, 0], [4, 0], [5, 1], [10, 2], [15, 3], [20, 3]])(
    "dla %i trafień pokazuje tę samą premię co w obliczeniach obrażeń",
    (hits, bonus) => {
      const state = createInitialState();
      expect(comboBonus(hits)).toBe(bonus);
      expect(rollAttack(state, hits, 1, 1).dmg).toBe(clickDamage(state) * (1 + bonus));
    },
  );
});

describe("porównanie wyposażenia", () => {
  it("odświeża porównanie łupu po ulepszeniu i usuwa je po sprzedaży lub założeniu", () => {
    const item: Item = { id: "drop", name: "Korona", slot: "helmet", tier: "rare", level: 0, baseStat: 20, itemLevel: 1 };
    const state = { ...createInitialState(), inventory: [item], gold: 1000, lastDrop: { item, ts: 1 } };
    const upgraded = gameReducer(state, { type: "upgrade", itemId: item.id });
    expect(lootUpgrade(upgraded, upgraded.lastDrop)?.item.level).toBe(1);
    for (const type of ["equip", "sell"] as const) {
      const after = gameReducer(upgraded, { type, itemId: item.id });
      expect(lootUpgrade(after, after.lastDrop)).toBeNull();
    }
  });

  it.each(["weapon", "helmet"] as const)("pokazuje rzeczywisty spadek po zamianie w slocie %s", (slot) => {
    const item: Item = { id: "new", name: "Przedmiot", slot, tier: "rare", level: 0, baseStat: 3, itemLevel: 1 };
    const equipped = { ...item, id: "old", baseStat: 10 };
    const fresh = createInitialState();
    const state = { ...fresh, inventory: [item], equipped: { [slot]: equipped }, prestige: { ...fresh.prestige, points: 3 } };
    const impact = equipmentImpact(state, item);
    const stat = slot === "weapon" ? clickDamage : autoDps;
    expect(impact.before).toBe(stat(state));
    expect(impact.after).toBe(stat(gameReducer(state, { type: "equip", itemId: item.id })));
    expect(impact.delta).toBeLessThan(0);
  });
});

describe("migracje zapisu", () => {
  it("nadaje bieżącą wersję staremu save'owi bez pola version", () => {
    const out = migrateSave({ level: 7, gold: 100 });
    expect(out.version).toBe(SAVE_VERSION);
    expect(out.prestige).toEqual({ points: 0, resets: 0, history: [] });
    expect(out.mobAffix).toBeNull();
  });

  it("hydrate uzupełnia brakujące pola i nie gubi postępu", () => {
    const s = hydrate({ level: 12, gold: 999, stats: { strength: 5 } });
    expect(s.level).toBe(12);
    expect(s.gold).toBe(999);
    expect(s.stats.strength).toBe(5);
    expect(s.stats.dexterity).toBe(0);
    expect(s.skills.furia).toEqual({ cdUntil: 0, activeUntil: 0 });
    expect(s.totals.skillCasts).toBe(0);
    expect(s.version).toBe(SAVE_VERSION);
  });

  it("hydrate na pustym wejściu daje stan startowy", () => {
    const s = hydrate(undefined);
    expect(s.level).toBe(1);
    expect(s.prestige.points).toBe(0);
  });
});

describe("prestiż", () => {
  it("blokuje odrodzenie poniżej progu", () => {
    expect(canPrestige(PRESTIGE_MIN_LEVEL - 1)).toBe(false);
    expect(prestigePointsFor(10)).toBe(0);
    const s = createInitialState();
    expect(gameReducer(s, { type: "prestige" })).toBe(s);
  });

  it("resetuje postęp, zachowuje meta i dodaje punkty", () => {
    const s = { ...createInitialState(), level: 30, gold: 5000, unspentPoints: 4 };
    s.totals = { ...s.totals, kills: 123 };
    s.achievements = ["first_blood"];
    const gained = prestigePointsFor(30);
    expect(gained).toBeGreaterThan(0);
    const next = gameReducer(s, { type: "prestige" });
    expect(next.level).toBe(1);
    expect(next.gold).toBe(0);
    expect(next.inventory).toHaveLength(0);
    expect(next.totals.kills).toBe(123);
    expect(next.achievements).toContain("first_blood");
    expect(next.prestige.points).toBe(gained);
    expect(next.prestige.resets).toBe(1);
    expect(next.prestige.history).toHaveLength(1);
    expect(next.prestige.history[0]).toMatchObject({ levelBefore: 30, levelAfter: 1, gained });
  });

  it("mnożnik rośnie o 10% za punkt i wpływa na dmg oraz dps", () => {
    expect(prestigeMultiplier({ points: 5, resets: 1, history: [] })).toBeCloseTo(1.5);
    const base = { ...createInitialState(), stats: { strength: 10, dexterity: 10, vitality: 1 } };
    const boosted = { ...base, prestige: { points: 10, resets: 1, history: [] } };
    expect(clickDamage(boosted)).toBe(clickDamage(base) * 2);
    expect(autoDps(boosted)).toBe(autoDps(base) * 2);
  });
});

describe("warianty mobów", () => {
  it("brak afiksu = neutralne mnożniki", () => {
    expect(affixMods(null)).toMatchObject({ hpMul: 1, goldMul: 1, xpMul: 1, dropBonus: 0 });
  });

  it("rollAffix zwraca null gdy rzut przekracza szansę", () => {
    expect(rollAffix(0, () => 0.99)).toBeNull();
  });

  it("rollAffix zwraca istniejący afiks przy niskim rzucie", () => {
    const id = rollAffix(4, () => 0);
    expect(id).not.toBeNull();
    expect(AFFIX_BY_ID[id!]).toBeDefined();
  });

  it("elita jest znacząco groźniejsza i bardziej opłacalna", () => {
    const e = AFFIX_BY_ID.elite;
    expect(e.hpMul).toBeGreaterThan(1);
    expect(e.goldMul).toBeGreaterThan(1);
    expect(e.dropBonus).toBeGreaterThan(0);
  });
});

describe("realistyczny drop", () => {
  it("pokazuje bazową wartość 6,62 legendarnych na 1000 walk", () => {
    expect(expectedLegendariesPer1000()).toBeCloseTo(6.62, 5);
  });

  it("granice rolla tieru odpowiadają wadze 1% dla legendarnych", () => {
    expect(rollTier(() => 0.9899)).toBe("epic");
    expect(rollTier(() => 0.99)).toBe("duck");
  });

  it("migracja zachowuje zapis i dodaje licznik legendarnych", () => {
    const migrated = hydrate({ version: 5, totals: { kills: 100, drops: 12 } });
    expect(migrated.totals.kills).toBe(100);
    expect(migrated.totals.legendaryDrops).toBe(0);
  });
});

describe("skille", () => {
  it("cast na cooldownie nie zużywa kolejnego ładunku", () => {
    const s = createInitialState();
    const first = gameReducer(s, { type: "castSkill", id: "furia" });
    expect(first.totals.skillCasts).toBe(1);
    const second = gameReducer(first, { type: "castSkill", id: "furia" });
    expect(second.totals.skillCasts).toBe(1);
  });

  it("skill zablokowany poziomem jest no-op", () => {
    const s = createInitialState();
    expect(gameReducer(s, { type: "castSkill", id: "wir" })).toBe(s);
  });
});

describe("dzienne misje", () => {
  it("wyróżnia gotowe nagrody i wskazuje najbliższy cel jako nieukończony", () => {
    const [claimed, active, almostReady, ready] = rollDailyQuests("2026-08-06", 10);
    const first = { ...claimed, claimed: true };
    const almost = { ...almostReady, target: 201 };
    const totals = { [active.metric]: 1, [almost.metric]: 200, [ready.metric]: ready.target };
    const result = prioritizeDailyQuests([first, active, almost, ready], totals, {});
    expect(result).toEqual({ ready: [ready], active: [active, almost], claimed: [first], next: almost });
    expect(questPct(almost, totals, {})).toBe(99);
  });

  it("losuje unikalne misje i dodaje jedno wyzwanie rundy", () => {
    const a = rollDailyQuests("2026-08-06", 10);
    const b = rollDailyQuests("2026-08-06", 10);
    expect(a).toHaveLength(QUESTS_PER_DAY);
    expect(a).toEqual(b);
    expect(new Set(a.map((q) => q.metric)).size).toBe(a.length);
    expect(a.filter(q => q.metric === "roundsWon")).toEqual([
      expect.objectContaining({ id: "2026-08-06-roundsWon", target: 1 }),
    ]);
    expect(rollDailyQuests("2026-08-07", 10)).not.toEqual(a);
  });

  it("progres liczy się od baseline dnia", () => {
    const s = createInitialState();
    const q = s.daily.quests.find((x) => x.metric === "clicks");
    if (!q) return;
    let cur = { ...s, totals: { ...s.totals, clicks: 5 }, daily: { ...s.daily, baseline: { clicks: 2 } } };
    expect(questProgress(q, cur.totals as any, cur.daily.baseline as any)).toBe(3);
  });

  it("nie można odebrać nagrody przed ukończeniem, a po ukończeniu tylko raz", () => {
    const s0 = createInitialState();
    const q = s0.daily.quests[0];
    const notDone = gameReducer(s0, { type: "claimQuest", questId: q.id });
    expect(notDone).toBe(s0);

    const done = {
      ...s0,
      totals: { ...s0.totals, [q.metric]: q.target + 1 } as typeof s0.totals,
      daily: { ...s0.daily, baseline: {} },
    };
    const claimed = gameReducer(done, { type: "claimQuest", questId: q.id });
    expect(claimed.gold).toBeGreaterThanOrEqual(q.rewardGold);
    expect(claimed.daily.quests.find((x) => x.id === q.id)?.claimed).toBe(true);
    const again = gameReducer(claimed, { type: "claimQuest", questId: q.id });
    expect(again.gold).toBe(claimed.gold);
  });

  it("zmiana dnia losuje nowy zestaw i ustawia baseline", () => {
    const s = createInitialState();
    const stale = { ...s, totals: { ...s.totals, kills: 42 }, daily: { ...s.daily, day: "2000-01-01" } };
    const rolled = rolloverDaily(stale);
    expect(rolled.daily.day).toBe(todayKey());
    expect(rolled.daily.baseline.kills).toBe(42);
  });

  it("wyzwanie Daily liczy tylko rundy wygrane po rozpoczęciu dnia", () => {
    const state = createInitialState();
    const previousDay = {
      ...state,
      totals: { ...state.totals, roundsWon: 14 },
      daily: { ...state.daily, day: "2000-01-01" },
    };
    const today = rolloverDaily(previousDay);
    const challenge = today.daily.quests.find(q => q.metric === "roundsWon")!;
    const claim = { type: "claimQuest", questId: challenge.id } as const;
    expect(gameReducer(today, claim).gold).toBe(today.gold);
    const wonRound = { ...today, totals: { ...today.totals, roundsWon: 15 } };
    const claimed = gameReducer(wonRound, claim);
    expect(claimed.gold).toBeGreaterThanOrEqual(today.gold + challenge.rewardGold);
    expect(gameReducer(claimed, claim).gold).toBe(claimed.gold);
  });

  it("migracja starego zapisu dodaje misje i liczniki", () => {
    const migrated = hydrate({ version: 3, level: 4, totals: { clicks: 100, kills: 20 } });
    expect(migrated.version).toBe(SAVE_VERSION);
    expect(migrated.totals.drops).toBe(0);
    expect(migrated.daily.quests).toHaveLength(QUESTS_PER_DAY);
    expect(migrated.daily.baseline.clicks).toBe(100);
  });
});
import { activeMultipliers } from "../skills";

it("zachowuje parametry aktywnego Wiru po wczytaniu", () => {
  const base = createInitialState();
  const state = { ...base, level: 12, totals: { ...base.totals, bossKills: 1 } };
  for (const [style, duration, multiplier] of [["breeze", 10000, 2.6], ["squall", 5000, 4.2]] as const) {
    const chosen = gameReducer(state, { type: "setWhirlwindStyle", style });
    const active = hydrate(gameReducer(chosen, { type: "castSkill", id: "wir", campaign: true }));
    const { cdUntil, activeUntil } = active.skills.wir;
    expect(activeUntil - (cdUntil - 60000)).toBe(duration);
    expect(activeMultipliers(active.skills, activeUntil - 1).dpsMul).toBe(multiplier);
    expect(activeMultipliers(active.skills, activeUntil).dpsMul).toBe(1);
    const arena = gameReducer(chosen, { type: "castSkill", id: "wir" });
    expect(activeMultipliers(arena.skills, arena.skills.wir.activeUntil - 1).dpsMul).toBe(3);
  }
});
import { savesStreetCombo, streetComboGraceMs } from "../streetSet";

it("ratuje combo wyłącznie w dodatkowym oknie Ekipy spod 43", () => {
  expect(savesStreetCombo(1499, 1500, streetComboGraceMs)).toBe(false);
  expect(savesStreetCombo(1500, 1500, streetComboGraceMs)).toBe(true);
  expect(savesStreetCombo(1899, 1500, streetComboGraceMs)).toBe(true);
  expect(savesStreetCombo(1900, 1500, streetComboGraceMs)).toBe(false);
  expect(savesStreetCombo(1500, 1500, 0)).toBe(false);
});
import { campaignComboTalentMs, talentCooldownReduction } from "../campaignTalents";

it("odblokowuje osobne talenty na poziomach 12 i 20", () => {
  const base = { ...createInitialState(), level: 12 };
  const twelve = { type: "setAdvancedCampaignTalent", choice: { tier: 12, talent: "returning-wave" } } as const;
  const twenty = { type: "setAdvancedCampaignTalent", choice: { tier: 20, talent: "independent" } } as const;
  expect(gameReducer({ ...base, level: 11 }, twelve).advancedCampaignTalents).toBeUndefined();
  const chosen = gameReducer(base, twelve);
  expect(gameReducer(chosen, twenty)).toBe(chosen);
  const advanced = hydrate(gameReducer({ ...chosen, level: 20 }, twenty));
  expect(talentCooldownReduction(advanced, "fala")).toBe(2000);
  expect(campaignComboTalentMs(advanced)).toBe(120);
  expect(campaignComboTalentMs({ ...advanced, level: 19 })).toBe(0);
});
