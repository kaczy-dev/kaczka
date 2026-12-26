import type { Counter } from "./bossReaction";
import { MOBS_PER_BOSS, ZONES } from "./data";
import { goldenWaveMultiplier, waveDamageMultiplier, SKILL_BY_ID, isReady, startSkill } from "./skills";
import { clickDamage, createInitialState, rollAttack, type GameState } from "./useGameState";

export const trainingSkills = ["furia", "fala"] as const;
export type TrainingSkill = typeof trainingSkills[number];

export interface BossTraining {
  state: GameState;
  startedAt: number | null;
  finishedAt: number | null;
  boostedWaves: number;
  perfectCounters: number;
  lastHit: { damage: number; crit: boolean; counter: boolean; finisher: boolean; sequence: number } | null;
}

type TrainingAction =
  | { type: "attack"; now: number; roll: number; counter?: Counter; combo?: number }
  | { type: "cast"; now: number; skill: TrainingSkill };

export function createBossTraining(zoneId: number): BossTraining {
  const zone = ZONES[zoneId] ?? ZONES[0];
  const base = createInitialState();
  const hp = 100 + zone.boss.hpMul * 5;
  return {
    state: {
      ...base,
      zoneId: zone.id,
      level: SKILL_BY_ID.fala.unlockLevel,
      stats: { ...base.stats, strength: 3 },
      mobIndex: MOBS_PER_BOSS - 1,
      mobHp: hp,
      mobMaxHp: hp,
    },
    startedAt: null,
    finishedAt: null,
    boostedWaves: 0,
    perfectCounters: 0,
    lastHit: null,
  };
}

function hit(session: BossTraining, damage: number, crit: boolean, now: number, counter = false, finisher = false): BossTraining {
  const hp = Math.max(0, session.state.mobHp - damage);
  return {
    ...session,
    startedAt: session.startedAt ?? now,
    finishedAt: hp === 0 ? now : null,
    state: { ...session.state, mobHp: hp },
    lastHit: { damage: Math.min(damage, session.state.mobHp), crit, counter, finisher, sequence: (session.lastHit?.sequence ?? 0) + 1 },
  };
}

export function bossTrainingReducer(session: BossTraining, action: TrainingAction): BossTraining {
  if (session.finishedAt !== null) return session;
  const { state } = session;
  if (action.type === "attack") {
    const { dmg, crit, finisher } = rollAttack(state, action.combo ?? 1, action.now, action.roll, action.counter);
    return hit({ ...session, perfectCounters: session.perfectCounters + Number(action.counter === "perfect") }, dmg, crit, action.now, Boolean(action.counter && action.counter !== "exposed"), finisher);
  }

  const def = SKILL_BY_ID[action.skill];
  const runtime = state.skills[action.skill];
  if (!isReady(runtime, action.now)) return session;
  const next = {
    ...session,
    startedAt: session.startedAt ?? action.now,
    state: {
      ...state,
      skills: {
        ...state.skills,
        [action.skill]: startSkill(def, runtime, action.now),
      },
    },
  };
  if (action.skill === "furia") return next;

  const multiplier = waveDamageMultiplier(state, action.now);
  return hit(
    { ...next, boostedWaves: session.boostedWaves + Number(goldenWaveMultiplier(state) > 8) },
    Math.round(clickDamage(state) * multiplier),
    false,
    action.now,
  );
}
