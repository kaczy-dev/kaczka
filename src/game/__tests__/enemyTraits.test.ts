import { describe, expect, it } from "vitest";
import { clickDamage, createInitialState, gameReducer, rollAttack } from "../useGameState";
import { enemyPhase } from "../enemyTraits";

const now = 1000;

describe("ataki na przeciwników z własnymi zachowaniami", () => {
  const full = { ...createInitialState(), mobIndex: 1, mobHp: 100, mobMaxHp: 100 };

  it("nagradza combo i końcówkę walki z Gapowiczem", () => {
    const target = { ...full, zoneId: 5 };
    const base = clickDamage(target);
    expect(rollAttack(target, 1, now, 0.99).dmg).toBe(base);
    expect(rollAttack(target, 5, now, 0.99).dmg).toBe(Math.round(base * 2 * 1.25));
    expect(rollAttack({ ...target, mobHp: 30 }, 1, now, 0.99).dmg).toBe(Math.round(base * 1.25));
  });

  it("osłabia pierwszy zwykły atak w pubie i zużywa efekt wraz z ubytkiem HP", () => {
    const target = { ...full, zoneId: 9 };
    const damage = rollAttack(target, 1, now, 0.99).dmg;
    expect(damage).toBe(Math.max(1, Math.round(clickDamage(target) * 0.8)));
    const after = gameReducer(target, { type: "click", dmg: damage });
    expect(after.mobHp).toBe(100 - damage);
    expect(rollAttack(after, 1, now, 0.99).dmg).toBe(clickDamage(after));
    expect(rollAttack(target, 1, now, 0).dmg).toBe(rollAttack(after, 1, now, 0).dmg);
  });

  it("odsłania Błotnego Kaczora po zejściu do 45% HP", () => {
    const target = { ...full, zoneId: 1, mobHp: 46 };
    const base = clickDamage(target);
    expect(rollAttack(target, 1, now, 0.99).dmg).toBe(Math.round(base * 0.85));
    const exposed = { ...target, mobHp: 45 };
    expect(enemyPhase(exposed)?.tone).toBe("exposed");
    expect(rollAttack(exposed, 1, now, 0.99).dmg).toBe(Math.round(base * 1.25));
  });

  it("wzmacnia Złotą Falę tylko między 40% a 70% HP maga", () => {
    const target = { ...full, zoneId: 4, level: 35, mobMaxHp: 1000 };
    for (const [hp, factor] of [
      [701, 8],
      [700, 12],
      [400, 12],
      [399, 8],
    ]) {
      const current = { ...target, mobHp: hp };
      const next = gameReducer(current, { type: "castSkill", id: "fala" });
      expect(hp - next.mobHp).toBe(clickDamage(current) * factor);
    }
  });
});
