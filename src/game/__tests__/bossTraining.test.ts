import { describe, expect, it } from "vitest";
import { bossTrainingReducer, createBossTraining } from "../bossTraining";
import { ZONES } from "../data";
import { enemyPhase } from "../enemyTraits";
import { clickDamage, gameReducer, rollAttack } from "../useGameState";

describe("trening bossów", () => {
  it("udostępnia każdą arenę i zaczyna nową próbę z pełnym HP", () => {
    for (const zone of ZONES) {
      const session = createBossTraining(zone.id);
      expect(session.state.zoneId).toBe(zone.id);
      expect(session.state.mobHp).toBe(session.state.mobMaxHp);
      expect(session.state.skills.fala.cdUntil).toBe(0);
      expect(enemyPhase(session.state)?.title).toBeTruthy();
    }
  });

  it("stosuje to samo okno podatności i czas odnowienia co kampania", () => {
    const session = createBossTraining(0);
    const cast = { type: "cast", skill: "fala", now: 1000 } as const;
    const after = bossTrainingReducer(session, cast);
    expect(after.boostedWaves).toBe(1);
    expect(after.state.mobHp).toBe(session.state.mobHp - clickDamage(session.state) * 16);
    expect(bossTrainingReducer(after, { ...cast, now: 1100 })).toBe(after);
    expect(after.state.skills.fala.cdUntil).toBe(36000);
  });

  it("stosuje Furię do ręcznego ataku i nie przyznaje łupu ani postępu kampanii", () => {
    const session = createBossTraining(0);
    const lowHp = { ...session, state: { ...session.state, mobHp: 10 } };
    const buffed = bossTrainingReducer(lowHp, { type: "cast", skill: "furia", now: 1000 });
    const finished = bossTrainingReducer(buffed, { type: "attack", now: 2500, roll: 0.99 });
    expect(finished.finishedAt).toBe(2500);
    expect(finished.startedAt).toBe(1000);
    expect(finished.state.mobHp).toBe(0);
    expect(finished.state).toMatchObject({
      gold: 0,
      xp: 0,
      inventory: [],
      cityStamps: [],
      totals: session.state.totals,
    });
    expect(bossTrainingReducer(finished, { type: "attack", now: 3000, roll: 0.99 })).toBe(finished);
  });

  it("używa tej samej osłony Dźwigozaura w treningu i kampanii", () => {
    const session = createBossTraining(6);
    const state = { ...session.state, mobMaxHp: 1000, mobHp: 650 };
    const normalRoll = 0.99;
    const protectedHit = rollAttack(state, 1, 1000, normalRoll);
    expect(protectedHit.dmg).toBe(Math.round(clickDamage(state) * 0.8));

    const training = bossTrainingReducer(
      { ...session, state },
      { type: "attack", now: 1000, roll: normalRoll },
    );
    const campaign = gameReducer(state, { type: "click", ...protectedHit });
    expect(training.state.mobHp).toBe(campaign.mobHp);

    const outside = rollAttack({ ...state, mobHp: 399 }, 1, 1000, 0);
    const critical = rollAttack(state, 1, 1000, 0);
    expect(critical.crit).toBe(true);
    expect(critical.dmg).toBe(Math.round(outside.dmg * 1.2));
  });

  it("liczy Falę wzmocnioną przez czajnik w treningu oraz w kampanii", () => {
    const session = createBossTraining(4);
    const cast = { type: "cast", skill: "fala", now: 1000 } as const;
    for (const [hp, multiplier] of [
      [701, 8],
      [700, 12],
      [550, 12],
      [549, 8],
      [350, 16],
    ]) {
      const state = { ...session.state, mobMaxHp: 1000, mobHp: hp };
      const training = bossTrainingReducer({ ...session, state }, cast);
      const campaign = gameReducer(state, { type: "castSkill", id: "fala" });
      expect(hp - training.state.mobHp).toBe(clickDamage(state) * multiplier);
      expect(training.state.mobHp).toBe(campaign.mobHp);
      expect(training.boostedWaves).toBe(multiplier > 8 ? 1 : 0);
    }
  });

  it("zwiększa szansę na krytyk tylko w świetle latarni", () => {
    const state = { ...createBossTraining(0).state, mobMaxHp: 1000 };
    for (const [hp, critical] of [
      [651, false],
      [650, true],
      [450, true],
      [449, false],
    ]) {
      expect(rollAttack({ ...state, mobHp: Number(hp) }, 1, 1000, 0.2).crit).toBe(critical);
    }
  });

  it("odsłania Dźwigozaura po wygaśnięciu gwarancji przy 20% HP", () => {
    const state = { ...createBossTraining(6).state, mobMaxHp: 1000, mobHp: 200 };
    const before = { ...state, mobHp: 201 };
    const normal = rollAttack(before, 1, 1000, 0.99);
    expect(enemyPhase(state)?.quip).toContain("do wczoraj");
    expect(rollAttack(state, 1, 1000, 0.99).dmg).toBe(Math.round(normal.dmg * 1.25));
    expect(rollAttack(state, 1, 1000, 0).dmg).toBe(rollAttack(before, 1, 1000, 0).dmg);
  });

  it("uznaje kontrę Falą po zgubieniu biletu", () => {
    const session = createBossTraining(5);
    const state = { ...session.state, mobMaxHp: 1000, mobHp: 200 };
    const result = bossTrainingReducer(
      { ...session, state },
      { type: "cast", skill: "fala", now: 1000 },
    );
    expect(result.state.mobHp).toBe(200 - clickDamage(state) * 12);
    expect(result.boostedWaves).toBe(1);
  });
});

it("wzmacnia Falę w Furii i zachowuje zgodność treningu z kampanią", () => {
  const session = createBossTraining(0);
  const now = Date.now();
  const buffed = bossTrainingReducer(
    { ...session, state: { ...session.state, mobHp: 500, mobMaxHp: 1000 } },
    { type: "cast", skill: "furia", now },
  );
  const cast = { type: "cast", skill: "fala", now } as const;
  const training = bossTrainingReducer(buffed, cast);
  const campaign = gameReducer(buffed.state, { type: "castSkill", id: "fala" });
  expect(training.lastHit?.damage).toBe(clickDamage(buffed.state) * 10);
  expect(training.state.mobHp).toBe(campaign.mobHp);
  expect(training.boostedWaves).toBe(0);
  expect(campaign.totals.furyWaves).toBe(1);
  expect(gameReducer(buffed.state, { type: "castSkill", id: "furia" }).totals.furyWaves).toBe(0);
  const expired = bossTrainingReducer(buffed, { ...cast, now: buffed.state.skills.furia.activeUntil });
  expect(expired.lastHit?.damage).toBe(clickDamage(buffed.state) * 8);
});

it("zalicza cios kończący tylko w odpowiednim combo i zasięgu obrażeń", () => {
  const session = createBossTraining(0);
  const state = { ...session.state, mobMaxHp: 1000, mobHp: 100 };
  const attack = { type: "attack", now: 1000, roll: .99, combo: 10 } as const;
  const ordinaryDamage = rollAttack({ ...state, mobMaxHp: 999 }, 10, attack.now, attack.roll).dmg;
  const hp = ordinaryDamage + 1;
  const nearDefeat = { ...session, state: { ...state, mobHp: hp } };
  const result = bossTrainingReducer(nearDefeat, attack);
  expect(result.lastHit).toMatchObject({ damage: hp, finisher: true });
  expect(result.state.mobHp).toBe(0);
  expect(bossTrainingReducer(nearDefeat, { ...attack, combo: 9 }).lastHit?.finisher).toBe(false);
  expect(bossTrainingReducer({ ...session, state }, attack).lastHit?.finisher).toBe(false);
});
