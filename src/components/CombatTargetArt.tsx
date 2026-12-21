import { goldenWaveWindow } from "@/game/skills";
import { enemyPhase } from "@/game/enemyTraits";
import { emitVisual } from "@/graphics/Graphics";
import { useEffect, useRef, useState } from "react";
import { MobPortrait } from "@/components/MobPortrait";
import { MOBS_PER_BOSS, ZONES, type Mob, type Zone } from "@/game/data";
import type { GameState } from "@/game/useGameState";
import { shouldReduceMotion } from "@/lib/reducedMotion";
import "./boss-combat.css";

const effects = {
  "waly-chrobrego": "lantern",
  "park-kasprowicza": "ripple",
  lucznicza: "arrow",
  szmaragdowe: "emerald",
  quistorp: "crown",
  "dworzec-niebuszewo": "signal",
  lasztownia: "sparks",
  zamek: "feathers",
  manhattan: "market-dust",
  "pub-klatka-43": "neon",
} as const satisfies Record<NonNullable<Zone["landmark"]>, string>;

export function bossEffect(zoneId: number) {
  const landmark = ZONES[zoneId].landmark;
  return landmark && effects[landmark];
}

function BossQuip({ line }: { line: string }) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(false), 2600);
    return () => window.clearTimeout(timer);
  }, []);

  return visible ? <span className="boss-phase-quip">„{line}”</span> : null;
}

type Feedback = { id: number; zoneId: number } &
  ({ kind: "hit" | "defeat" } | { kind: "mob-defeat"; mob: Mob });

export function CombatTargetArt({ state, mob, popKey, criticalHit, manualHit, manualCounter }: {
  state: GameState;
  mob: Mob;
  popKey: number;
  criticalHit: number;
  manualHit?: number;
  manualCounter?: boolean;
}) {
  const portrait = useRef<HTMLSpanElement>(null);
  const impactMotion = useRef<Animation | undefined>(undefined);
  useEffect(() => () => impactMotion.current?.cancel(), [state.zoneId, state.lastSavedTs, state.totals.kills]);
  const pose = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!criticalHit || shouldReduceMotion()) return;
    const flash = portrait.current?.animate([
      { filter: "brightness(1.6) drop-shadow(0 0 3px #ffd891)" },
      { filter: "none" },
    ], { duration: 180, easing: "ease-out" });
    return () => flash?.cancel();
  }, [criticalHit]);
  const { zoneId, mobIndex, mobHp, lastSavedTs } = state;
  const { bossKills, kills } = state.totals;
  const boss = mobIndex === MOBS_PER_BOSS - 1;
  const finishedBoss = boss && mobHp <= 0;
  const phase = enemyPhase(state);
  const phaseTitle = phase?.title;
  const phaseTone = phase?.tone;
  useEffect(() => {
    if (manualHit == null || boss || shouldReduceMotion()) return;
    const winged = mob.art === "pigeon" || mob.art === "gull";
    const heavy = mob.art === "guard";
    const impulse = winged ? "translate(8%, -6%) rotate(9deg) scale(1.05, .96)"
      : heavy ? "translate(4%, 4%) rotate(2deg) scale(1.02, .97)"
      : "translate(7%, 4%) rotate(5deg) scale(1.05, .94)";
    const recoil = pose.current?.animate([
      { transform: "translateX(0) scale(1)" },
      { transform: impulse, offset: .24 },
      { transform: "translate(-2%, 0) rotate(-2deg)", offset: .67 },
      { transform: "translateX(0) scale(1)" },
    ], { duration: 210, easing: "ease-out" });
    return () => recoil?.cancel();
  }, [manualHit, boss, mob.art]);
  const previous = useRef({ zoneId, boss, mobHp, bossKills, kills, lastSavedTs, mob, skills: state.skills, criticalHit, manualHit, phaseTitle });
  const sequence = useRef(0);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  useEffect(() => {
    const before = previous.current;
    previous.current = { zoneId, boss, mobHp, bossKills, kills, lastSavedTs, mob, skills: state.skills, criticalHit, manualHit, phaseTitle };
    if (before.zoneId !== zoneId || before.lastSavedTs !== lastSavedTs || shouldReduceMotion()) return;

    const cast = (["furia", "fala", "wir"] as const).find(id =>
      state.skills[id].cdUntil > before.skills[id].cdUntil);
    const bossDefeated = before.boss && (
      bossKills > before.bossKills || (before.mobHp > 0 && finishedBoss)
    );
    const manualStrike = manualHit != null && manualHit !== before.manualHit;
    const counter = manualStrike && manualCounter;
    const critical = criticalHit && criticalHit !== before.criticalHit;
    const scene = portrait.current?.closest(".arena-stage, .battle-target-stage")?.querySelector(".szczecin-scene");
    if (bossDefeated) emitVisual("victory", scene);
    else if (cast) emitVisual(cast, scene);
    else if (counter) emitVisual("counter", scene);
    else if (critical) emitVisual("critical", scene);
    else if (before.boss && phaseTone && phaseTitle !== before.phaseTitle && mobHp < before.mobHp) emitVisual(phaseTone, scene);
    else if (manualStrike) emitVisual("hit", scene);

    if (!bossDefeated && !cast && kills === before.kills && (counter || critical)) {
      const duration = 180;
      const impact = counter ? "5% -2%" : "-3% 2%";
      // Hold the impact pose for 50 ms without pausing input or the reaction timer.
      impactMotion.current?.cancel();
      impactMotion.current = portrait.current?.animate([
        { translate: impact, offset: 0 },
        { translate: impact, offset: 50 / duration, easing: "ease-out" },
        { translate: "0 0" },
      ], { duration, easing: "linear" });
    }

    if (!before.boss && !boss && kills > before.kills && before.mob.art) {
      setFeedback({ id: ++sequence.current, zoneId, kind: "mob-defeat", mob: before.mob });
      return;
    }

    if (!before.boss || !bossEffect(zoneId)) return;

    const kind = bossDefeated ? "defeat" : boss && mobHp < before.mobHp ? "hit" : null;
    if (kind) setFeedback({ id: ++sequence.current, zoneId, kind });
  }, [zoneId, boss, finishedBoss, mobHp, bossKills, kills, lastSavedTs, mob, state.skills, criticalHit, manualHit, manualCounter, phaseTitle, phaseTone]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), feedback.kind === "defeat" ? 650 : 320);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const current = feedback?.zoneId === zoneId ? feedback : null;
  const effect = current && bossEffect(zoneId);
  const hit = effect && current?.kind === "hit" && boss;
  const defeated = effect && current?.kind === "defeat" && (!boss || finishedBoss);

  return (
    <span data-boss-id={boss ? zoneId : undefined} data-exposed={boss && !finishedBoss && goldenWaveWindow(state)?.timing === "active"}
      data-finished={finishedBoss || undefined} data-defeat-animation={defeated ? true : undefined}
      data-tired={mobHp <= state.mobMaxHp * .25} ref={portrait} className="combat-target-art relative inline-block" aria-hidden="true">
      <span className="combat-target-backdrop" />
      <span className="target-pulse" />
      {phase?.tone && (
        <span key={phase.title} className="boss-phase-effect" data-tone={phase.tone} />
      )}
      {phase?.quip && <BossQuip key={`${zoneId}-${phase.title}`} line={phase.quip} />}
      <span key={`pose-${popKey}`} className="inline-block animate-pop">
        <span ref={pose} key={hit ? current.id : "idle"} className="combat-target-pose" data-boss-hit={hit ? effect : undefined}>
          <MobPortrait zone={ZONES[zoneId]} boss={boss} mob={mob} defeated={finishedBoss} />
        </span>
      </span>
      {hit && <span key={current.id} data-boss-event="hit" data-boss-effect={effect} />}
      {current?.kind === "mob-defeat" && !boss && (
        <span key={current.id} className="combat-mob-defeat">
          <MobPortrait zone={ZONES[zoneId]} boss={false} mob={current.mob} defeated />
        </span>
      )}
      {defeated && (
        <span key={current.id} data-boss-event="defeat" data-boss-effect={effect}>
          <MobPortrait zone={ZONES[zoneId]} boss mob={ZONES[zoneId].boss} defeated />
        </span>
      )}
    </span>
  );
}
