import { sellPrice, type GameState, type useGameState } from "@/game/useGameState";
import type { Item, Tier } from "@/game/data";

interface Props {
  tab: string;
  state: GameState;
  dispatch: ReturnType<typeof useGameState>["dispatch"];
  setTab: (v: string) => void;
}

interface QuickAction {
  label: string;
  icon: string;
  detail?: string;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
  title?: string;
}

const TIER_ORDER: Tier[] = ["common", "rare", "epic", "duck"];

function saleSummary(items: Item[]) {
  const gold = items.reduce((sum, item) => sum + sellPrice(item), 0);
  return items.length + " szt. · +" + gold.toLocaleString("pl-PL") + " złota";
}

export function MobileQuickActions({ tab, state, dispatch, setTab }: Props) {
  let actions: QuickAction[] = [];

  if (tab === "inv") {
    const common = state.inventory.filter((i: Item) => i.tier === "common");
    const rareOrLess = state.inventory.filter((i: Item) => TIER_ORDER.indexOf(i.tier) <= 1);
    actions = [
      { label: "Załóż najlepsze", icon: "✨", onClick: () => dispatch({ type: "equipBestPerSlot" }), title: "Załóż najlepsze w każdy slot" },
      { label: "Sprzedaj pospolite", detail: saleSummary(common), icon: "💰", onClick: () => dispatch({ type: "sellAllCommon" }), disabled: common.length === 0 },
      { label: "Sprzedaj pospolite i rzadkie", detail: saleSummary(rareOrLess), icon: "🧹", onClick: () => dispatch({ type: "sellTierAtMost", maxTier: "rare" }), disabled: rareOrLess.length === 0 },
      { label: "Autozakładanie", icon: "🪄", onClick: () => dispatch({ type: "toggleAutoEquipBetter" }), active: state.autoEquipBetter },
    ];
  } else if (tab === "shop") {
    const canAfford = state.shop.some(offer => state.gold >= offer.price);
    actions = [
      { label: "Odśwież", detail: "25 złota", icon: "🔄", onClick: () => dispatch({ type: "refreshShop" }), disabled: state.gold < 25 },
      { label: "Kup co się da", icon: "🛒", onClick: () => dispatch({ type: "buyAll" }), disabled: !canAfford },
      { label: "Autozakładanie", icon: "🪄", onClick: () => dispatch({ type: "toggleAutoEquipBetter" }), active: state.autoEquipBetter },
      { label: "Sprzęt", icon: "🎒", onClick: () => setTab("inv") },
    ];
  } else if (tab === "stats") {
    const noPts = state.unspentPoints <= 0;
    actions = [
      { label: "+STR", icon: "💪", onClick: () => dispatch({ type: "spendPoint", stat: "strength" }), disabled: noPts },
      { label: "+DEX", icon: "🏹", onClick: () => dispatch({ type: "spendPoint", stat: "dexterity" }), disabled: noPts },
      { label: "+VIT", icon: "❤️", onClick: () => dispatch({ type: "spendPoint", stat: "vitality" }), disabled: noPts },
      { label: "Autoulepszanie", icon: "🔨", onClick: () => dispatch({ type: "toggleAutoUpgrade" }), active: state.autoUpgrade },
    ];
  } else if (tab === "log") {
    actions = [
      { label: "Wyczyść log", icon: "🧹", onClick: () => dispatch({ type: "clearLog" }), disabled: state.log.length === 0 },
    ];
  }

  if (!actions.length) return null;
  return (
    <div className="mobile-quick-actions" role="group" aria-label="Szybkie akcje">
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
          <span className="mobile-quick-label">{a.label}
            {a.detail && <small>{a.detail}</small>}
            {a.active !== undefined && <small>{a.active ? "Włączone" : "Wyłączone"}</small>}
          </span>
        </button>
      ))}
    </div>
  );
}
