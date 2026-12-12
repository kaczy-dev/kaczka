import type { GameState, useGameState } from "@/game/useGameState";
import type { Item, Tier } from "@/game/data";

interface Props {
  tab: string;
  state: GameState;
  dispatch: ReturnType<typeof useGameState>["dispatch"];
  setTab: (v: string) => void;
  onCombat: () => void;
}

interface QuickAction {
  label: string;
  icon: string;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
  title?: string;
}

const TIER_ORDER: Tier[] = ["common", "rare", "epic", "duck"];

export function MobileQuickActions({ tab, state, dispatch, setTab, onCombat }: Props) {
  let actions: QuickAction[] = [];

  if (tab === "inv") {
    const commonCount = state.inventory.filter((i: Item) => i.tier === "common").length;
    const rareOrLess = state.inventory.filter((i: Item) => TIER_ORDER.indexOf(i.tier) <= 1).length;
    actions = [
      { label: "Najlepsze", icon: "✨", onClick: () => dispatch({ type: "equipBestPerSlot" }), title: "Załóż najlepsze w każdy slot" },
      { label: `Pospolite (${commonCount})`, icon: "💰", onClick: () => dispatch({ type: "sellAllCommon" }), disabled: commonCount === 0 },
      { label: `≤Rzadkie (${rareOrLess})`, icon: "🧹", onClick: () => dispatch({ type: "sellTierAtMost", maxTier: "rare" }), disabled: rareOrLess === 0 },
      { label: "Auto-eq", icon: "🪄", onClick: () => dispatch({ type: "toggleAutoEquipBetter" }), active: state.autoEquipBetter },
    ];
  } else if (tab === "shop") {
    const canAfford = state.shop.some(offer => state.gold >= offer.price);
    actions = [
      { label: "Odśwież", icon: "🔄", onClick: () => dispatch({ type: "refreshShop" }), disabled: state.gold < 25 },
      { label: "Kup co się da", icon: "🛒", onClick: () => dispatch({ type: "buyAll" }), disabled: !canAfford },
      { label: "Auto-eq", icon: "🪄", onClick: () => dispatch({ type: "toggleAutoEquipBetter" }), active: state.autoEquipBetter },
      { label: "Sprzęt", icon: "🎒", onClick: () => setTab("inv") },
    ];
  } else if (tab === "stats") {
    const noPts = state.unspentPoints <= 0;
    actions = [
      { label: "+STR", icon: "💪", onClick: () => dispatch({ type: "spendPoint", stat: "strength" }), disabled: noPts },
      { label: "+DEX", icon: "🏹", onClick: () => dispatch({ type: "spendPoint", stat: "dexterity" }), disabled: noPts },
      { label: "+VIT", icon: "❤️", onClick: () => dispatch({ type: "spendPoint", stat: "vitality" }), disabled: noPts },
      { label: "Auto-up", icon: "🔨", onClick: () => dispatch({ type: "toggleAutoUpgrade" }), active: state.autoUpgrade },
    ];
  } else if (tab === "log") {
    actions = [
      { label: "Wyczyść log", icon: "🧹", onClick: () => dispatch({ type: "clearLog" }), disabled: state.log.length === 0 },
    ];
  }

  return (
    <div className="mobile-quick-actions" role="group" aria-label="Szybkie akcje">
      <button type="button" className="mobile-quick-btn mobile-quick-active" onClick={onCombat}>
        <span aria-hidden className="mobile-quick-icon">⚔️</span>
        <span className="mobile-quick-label">Do walki</span>
      </button>
      {actions.map((a, i) => (
        <button
          key={tab + i}
          aria-pressed={a.active}
          type="button"
          onClick={a.onClick}
          disabled={a.disabled}
          title={a.title ?? a.label}
          className={`mobile-quick-btn ${a.active ? "mobile-quick-active" : ""}`}
        >
          <span aria-hidden className="mobile-quick-icon">{a.icon}</span>
          <span className="mobile-quick-label">{a.label}</span>
        </button>
      ))}
    </div>
  );
}
