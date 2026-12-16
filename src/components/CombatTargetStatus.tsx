import { BarTooltip } from "@/components/BarTooltip";
import { EnemyHealth } from "@/components/EnemyHealth";
import { MobAffixChip } from "@/components/MobAffixChip";
import { goldenWaveWindow, SKILL_BY_ID } from "@/game/skills";
import type { GameState } from "@/game/useGameState";
import type { ComponentProps } from "react";

type Props = {
  state: GameState;
  name: string;
  boss: boolean;
  stats: NonNullable<ComponentProps<typeof BarTooltip>["extraRows"]>;
};

export function CombatTargetStatus({ state, name, boss, stats }: Props) {
  const waveWindow = boss && state.level >= SKILL_BY_ID.fala.unlockLevel && goldenWaveWindow(state)?.active;
  return (
    <div className="combat-target-status" data-boss={boss || undefined}>
      <div className="combat-target-caption">
        <h2 className="combat-target-title font-display">
          {boss && <span className="combat-boss-label">Boss</span>}
          {name}
        </h2>
        {state.mobAffix && <MobAffixChip affix={state.mobAffix} />}
        {waveWindow && <span className="combat-wave-label" role="status">Złota Fala ×2</span>}
      </div>
      <BarTooltip
        title={`HP: ${name}`}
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
        />
      </BarTooltip>
    </div>
  );
}
