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
} as const satisfies Record<NonNullable<Zone["landmark"]>, string>;

export function bossEffect(zoneId: number) {
  const landmark = ZONES[zoneId].landmark;
  return landmark && effects[landmark];
}

interface Feedback {
  id: number;
  zoneId: number;
  kind: "hit" | "defeat";
}

export function CombatTargetArt({ state, mob, popKey, criticalHit }: { state: GameState; mob: Mob; popKey: number; criticalHit: number }) {
  const portrait = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!criticalHit || shouldReduceMotion()) return;
    const flash = portrait.current?.animate([
      { filter: "brightness(1.6) drop-shadow(0 0 3px #ffd891)" },
      { filter: "none" },
    ], { duration: 180, easing: "ease-out" });
    return () => flash?.cancel();
  }, [criticalHit]);
  const { zoneId, mobIndex, mobHp, lastSavedTs } = state;
  const bossKills = state.totals.bossKills;
  const boss = mobIndex === MOBS_PER_BOSS - 1;
  const previous = useRef({ zoneId, boss, mobHp, bossKills, lastSavedTs });
  const sequence = useRef(0);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  useEffect(() => {
    const before = previous.current;
    previous.current = { zoneId, boss, mobHp, bossKills, lastSavedTs };
    if (before.zoneId !== zoneId || before.lastSavedTs !== lastSavedTs || !before.boss || !bossEffect(zoneId) ||
      shouldReduceMotion()) return;

    const kind = bossKills > before.bossKills ? "defeat" : boss && mobHp < before.mobHp ? "hit" : null;
    if (kind) setFeedback({ id: ++sequence.current, zoneId, kind });
  }, [zoneId, boss, mobHp, bossKills, lastSavedTs]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), feedback.kind === "hit" ? 320 : 650);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const current = feedback?.zoneId === zoneId ? feedback : null;
  const effect = current && bossEffect(zoneId);
  const hit = effect && current?.kind === "hit" && boss;
  const defeated = effect && current?.kind === "defeat" && !boss;

  return (
    <span ref={portrait} className="combat-target-art relative inline-block" aria-hidden="true">
      <span className="target-pulse" />
      <span key={`pose-${popKey}`} className="inline-block animate-pop">
        <span key={hit ? current.id : "idle"} className="combat-target-pose" data-boss-hit={hit ? effect : undefined}>
          <MobPortrait zone={ZONES[zoneId]} boss={boss} emoji={mob.emoji} />
        </span>
      </span>
      {hit && <span key={current.id} data-boss-event="hit" data-boss-effect={effect} />}
      {defeated && (
        <span key={current.id} data-boss-event="defeat" data-boss-effect={effect}>
          <MobPortrait zone={ZONES[zoneId]} boss emoji={ZONES[zoneId].boss.emoji} />
        </span>
      )}
    </span>
  );
}
