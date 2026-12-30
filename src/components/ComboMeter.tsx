import { COMBO_WINDOW_MS, canFinishBoss, comboBonus, type GameState } from "@/game/useGameState";
import "./combo-meter.css";

export function ComboMeter({ combo, state, windowMs = COMBO_WINDOW_MS, savedCombo = false }: { combo: number; state: GameState; windowMs?: number; savedCombo?: boolean }) {
  const bonus = comboBonus(combo);
  const finishingRange = combo > 0 && canFinishBoss(state, combo + 1);
  const remaining = 5 - (combo % 5);
  const next = bonus === 3 ? "Maks." : `${remaining} do +${(bonus + 1) * 100}%`;
  return (
    <div className="combo-meter tabular-nums" data-tier={bonus} role="group"
      style={{ visibility: combo ? "visible" : "hidden" }}
      aria-label={`Combo ${combo}, premia ${bonus * 100}%, ${finishingRange ? "możliwy cios kończący" : savedCombo ? "combo uratowane" : next}`}>
      <span className="combo-count">{combo}×</span>
      <span className="combo-label">{finishingRange ? "Cios kończący" : savedCombo ? "Combo uratowane" : bonus ? `+${bonus * 100}%` : "Combo"}</span>
      {!finishingRange && !savedCombo && <span className="combo-next" aria-hidden>{next}</span>}
      {combo > 0 && <span className="combo-steps" aria-hidden>
        {[1, 2, 3, 4, 5].map(step => (
          <span key={step} data-filled={bonus === 3 || step <= combo % 5} />
        ))}
      </span>}
      {combo > 0 && <span key={combo} className="combo-window" aria-hidden
        style={{ animationDuration: `${windowMs}ms` }} />}
    </div>
  );
}
