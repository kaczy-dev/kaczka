import { enemyPhase } from "@/game/enemyTraits";
import { bossReaction, masteryMoves } from "@/game/bossReaction";
import "./campaign-hud.css";
import { BarTooltip } from "@/components/BarTooltip";
import { EnemyHealth } from "@/components/EnemyHealth";
import { MobAffixChip } from "@/components/MobAffixChip";
import { goldenWaveWindow, SKILL_BY_ID } from "@/game/skills";
import type { GameState } from "@/game/useGameState";
import type { ComponentProps } from "react";

type Props = {
  campaign?: boolean;
  state: GameState;
  name: string;
  boss: boolean;
  reactionActive: boolean;
  counters: number;
  stats: NonNullable<ComponentProps<typeof BarTooltip>["extraRows"]>;
};

export function CombatTargetStatus({ state, name, boss, stats, reactionActive, counters, campaign }: Props) {
  const trait = enemyPhase(state);
  const moves = campaign && boss ? bossReaction(state.zoneId, state.mobIndex) : undefined;
  const lowHealth = state.mobHp > 0 && state.mobHp < state.mobMaxHp * .25;
  const wave = boss && state.mobHp > 0 && state.level >= SKILL_BY_ID.fala.unlockLevel ? goldenWaveWindow(state) : null;
  // Keep the hint's footprint during a dodge so the controls stay under the thumb.
  const renderHint = campaign || !reactionActive;
  const hintClass = reactionActive ? " invisible" : "";
  const showWave = renderHint && wave && trait?.tone !== "exposed" &&
    (wave.timing === "active" || (!trait && wave.timing === "upcoming"));

  return (
    <div className="combat-target-status" data-boss={boss || undefined} data-wave-timing={wave?.timing}>
      <div className="combat-target-caption">
        <h2 className="combat-target-title font-display">
          {name}
        </h2>
        {boss && <div className="flex flex-wrap items-center justify-end gap-1">
          {counters > 0 && (
            <span className="combat-counter-progress" role="status">{counters === 3 && "✓ "}Kontry {counters}/3</span>
          )}
          <span className="combat-boss-label">Boss</span>
        </div>}
        {state.mobAffix && <div className="combat-target-affix"><MobAffixChip affix={state.mobAffix} /></div>}
        <span className="sr-only" role="status">{boss ? `Do walki wkracza ${name}` : ""}</span>
      </div>
      <BarTooltip
        title={`Zdrowie: ${name}`}
        description={lowHealth ? "Mniej niż 25% zdrowia" : undefined}
        current={state.mobHp}
        max={state.mobMaxHp}
        remainingLabel="Do pokonania"
        extraRows={stats}
      >
        <EnemyHealth
          key={`${state.lastSavedTs}-${state.zoneId}-${state.totals.kills}`}
          current={state.mobHp}
          max={state.mobMaxHp}
          boss={boss}
          showPercent={campaign && boss}
          moves={moves ? masteryMoves(moves) : undefined}
          wave={wave}
        />
      </BarTooltip>
      {renderHint && trait && !showWave && (
        <p className={`combat-enemy-trait${hintClass}`} data-tone={trait.tone} aria-live="polite" aria-hidden={reactionActive}>
          <strong>{trait.title}</strong> · {trait.hint}
          {trait.quip && <span className="sr-only"> „{trait.quip}”</span>}
        </p>
      )}
      {showWave && (
        <p className={`combat-wave-label${hintClass}`} role="status" aria-hidden={reactionActive}>
          {wave.timing === "active" && (
            <>Boss odsłonięty · Fala ×2{wave.furyBonus > 0 && ` · Furia +${wave.furyBonus}%`}</>
          )}
          {wave.timing === "upcoming" && `Zachowaj Falę · ${wave.min}–${wave.max}% HP`}
        </p>
      )}
    </div>
  );
}
