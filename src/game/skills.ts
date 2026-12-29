import type { Path } from "./campaignMastery";
import { MOBS_PER_BOSS, ZONES } from "./data";
import { enemyPhase } from "./enemyTraits";

const waveWindows = {
  opening: { min: 75, max: 100, condition: "od 75% HP wzwyż" },
  crossing: { min: 40, max: 70, condition: "od 40% do 70% HP" },
  finisher: { min: 0, max: 35, condition: "przy 35% HP lub mniej" },
};

/** Okno zależy od HP przeciwnika, więc można poczekać z atakiem bez presji czasu. */
export function goldenWaveWindow(state: { zoneId: number; mobIndex: number; mobHp: number; mobMaxHp: number }) {
  const phase = ZONES[state.zoneId].waveWeakness;
  if (!phase || state.mobIndex !== MOBS_PER_BOSS - 1) return null;
  const { min, max, condition } = waveWindows[phase];
  const hp = state.mobHp * 100;
  const timing = hp > state.mobMaxHp * max ? "upcoming"
    : hp < state.mobMaxHp * min ? "passed"
    : "active";
  return {
    timing,
    min,
    max,
    condition,
    furyBonus: ZONES[state.zoneId].furyWhileExposed ?? 0,
  };
}

export function goldenWaveMultiplier(state: Parameters<typeof goldenWaveWindow>[0]) {
  const bossBonus = goldenWaveWindow(state)?.timing === "active" ? 2 : 1;
  return 8 * Math.max(bossBonus, enemyPhase(state)?.waveBonus ?? 1);
}

export const waveStyles = [
  { id: "vortex", name: "Pod prąd", description: "Podczas Piórowego Wiru Fala zadaje o 15% więcej obrażeń." },
  { id: "base", name: "Podstawowa", description: "Standardowa Fala z odnowieniem 35 s." },
  { id: "tide", name: "Przypływ", description: "Trafienie w oknie słabości bossa skraca odnowienie Fali o 4 s." },
  { id: "ferry", name: "Ostatni prom", description: "Fala zadaje o 15% więcej obrażeń celom z 20% HP lub mniej." },
] as const;
export type WaveStyle = typeof waveStyles[number]["id"];

export function waveDamageMultiplier(
  state: Parameters<typeof goldenWaveWindow>[0] & { skills: SkillsState },
  now: number,
  style: WaveStyle = "base",
) {
  const ferry = style === "ferry" && state.mobHp > 0 && state.mobHp * 5 <= state.mobMaxHp;
  return goldenWaveMultiplier(state) * (isActive(state.skills.furia, now) ? 1.25 : 1) * (ferry ? 1.15 : 1);
}

// Aktywne skille z cooldownem. Wartości balansowalne w jednym miejscu.
export type SkillId = "furia" | "fala" | "wir";

export interface SkillDef {
  id: SkillId;
  name: string;
  icon: string;
  hotkey: string;
  desc: string;
  cdMs: number;
  durationMs: number; // 0 = instant
  unlockLevel: number;
}

export const SKILL_DEFS: SkillDef[] = [
  {
    id: "furia",
    name: "Furia Dzioba",
    icon: "⚡",
    hotkey: "Q",
    desc: "Przez 5 s: +150% obrażeń z kliku i +50% szansy krytu.",
    cdMs: 20_000,
    durationMs: 5_000,
    unlockLevel: 1,
  },
  {
    id: "fala",
    name: "Złota Fala",
    icon: "💰",
    hotkey: "W",
    desc: "Zadaje 8× obrażenia kliku, a odsłoniętemu bossowi 16×. Aktywna Furia zwiększa obrażenia Fali o 25%. Pokonanie celu Falą daje +50% złota za przeciwnika.",
    cdMs: 35_000,
    durationMs: 0,
    unlockLevel: 5,
  },
  {
    id: "wir",
    name: "Piórowy Wir",
    icon: "🌪️",
    hotkey: "T",
    desc: "Przez 8 s: automatyczny DPS ×3.",
    cdMs: 60_000,
    durationMs: 8_000,
    unlockLevel: 12,
  },
];

export const SKILL_BY_ID: Record<SkillId, SkillDef> =
  SKILL_DEFS.reduce((a, d) => ({ ...a, [d.id]: d }), {} as Record<SkillId, SkillDef>);

export interface SkillRuntime {
  cdUntil: number;
  activeUntil: number;
  finisher?: Path;
  furyTriggered?: boolean;
  whirlwindStyle?: WhirlwindStyle;
  rusalkaExtended?: boolean;
}

export const whirlwindStyles = [
  { id: "base", name: "Podstawowa", description: "8 s · DPS ×3", durationMs: 8000, multiplier: 3 },
  { id: "breeze", name: "Bryza", description: "10 s · DPS ×2,6", durationMs: 10000, multiplier: 2.6 },
  { id: "squall", name: "Szkwał", description: "5 s · DPS ×4,2", durationMs: 5000, multiplier: 4.2 },
] as const;
export type WhirlwindStyle = typeof whirlwindStyles[number]["id"];

export function whirlwindProfile(style?: WhirlwindStyle) {
  return whirlwindStyles.find(option => option.id === style) ?? whirlwindStyles[0];
}

export const furyStyles = [
  { id: "base", name: "Podstawowa", description: "Standardowa Furia przez 5 s." },
  { id: "shift", name: "Druga zmiana", description: "Osiągnij combo 5× podczas Furii, by wydłużyć ją o 1 s." },
  { id: "riposte", name: "Riposta", description: "Udana kontra podczas Furii skraca jej odnowienie o 3 s." },
] as const;
export type FuryStyle = typeof furyStyles[number]["id"];

export function triggerFury(runtime: SkillRuntime, style: FuryStyle, now: number, combo: number, counter: boolean) {
  if (!isActive(runtime, now) || runtime.furyTriggered) return runtime;
  if (style === "shift" && combo === 5) {
    return { ...runtime, activeUntil: runtime.activeUntil + 1000, furyTriggered: true };
  }
  if (style === "riposte" && counter) {
    return { ...runtime, cdUntil: runtime.cdUntil - 3000, furyTriggered: true };
  }
  return runtime;
}

export type SkillsState = Record<SkillId, SkillRuntime>;

export function emptySkills(): SkillsState {
  return {
    furia: { cdUntil: 0, activeUntil: 0 },
    fala:  { cdUntil: 0, activeUntil: 0 },
    wir:   { cdUntil: 0, activeUntil: 0 },
  };
}

export function isReady(rt: SkillRuntime, now: number): boolean {
  return now >= rt.cdUntil;
}

export function isActive(rt: SkillRuntime, now: number): boolean {
  return now < rt.activeUntil;
}

export function startSkill(def: SkillDef, runtime: SkillRuntime, now: number): SkillRuntime {
  return {
    cdUntil: now + def.cdMs,
    activeUntil: def.durationMs > 0 ? now + def.durationMs : runtime.activeUntil,
  };
}

/** Mnożniki wynikające z aktywnych buffów. Pure. */
export function activeMultipliers(skills: SkillsState, now: number) {
  return {
    clickDmgMul: isActive(skills.furia, now) ? 2.5 : 1,
    critChanceBonus: isActive(skills.furia, now) ? 0.5 : 0,
    dpsMul: isActive(skills.wir, now) ? whirlwindProfile(skills.wir.whirlwindStyle).multiplier : 1,
  };
}
