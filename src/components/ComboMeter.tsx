import { COMBO_WINDOW_MS, comboBonus } from "@/game/useGameState";

export function ComboMeter({ combo }: { combo: number }) {
  const bonus = comboBonus(combo);
  return (
    <div className="combo-meter tabular-nums" data-tier={bonus}
      style={{ visibility: combo ? "visible" : "hidden" }}
      aria-label={`Combo ${combo}, premia ${bonus * 100}%`}>
      <span className="combo-count">{combo}×</span>
      <span className="combo-label">{bonus ? `+${bonus * 100}%` : "Combo"}</span>
      {combo > 0 && <span key={combo} className="combo-window" aria-hidden
        style={{ animationDuration: `${COMBO_WINDOW_MS}ms` }} />}
    </div>
  );
}
