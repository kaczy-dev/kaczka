import { useRef, useState } from "react";
import { MAX_VITALITY, planBulkPurchase, sellPrice, type GameState, type useGameState } from "@/game/useGameState";
import type { Item, Tier } from "@/game/data";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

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
  const [sale, setSale] = useState<"common" | "rare" | null>(null);
  const [confirmPurchase, setConfirmPurchase] = useState(false);
  const group = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const common = tab === "inv" ? state.inventory.filter(item => !item.saleLocked && item.tier === "common") : [];
  const rareOrLess = tab === "inv" ? state.inventory.filter(item => !item.saleLocked && TIER_ORDER.indexOf(item.tier) <= 1) : [];
  const selectedItems = sale === "common" ? common : rareOrLess;
  const purchase = tab === "shop" ? planBulkPurchase(state.shop, state.gold) : null;
  const restoreFocus = (event: Event) => {
    event.preventDefault();
    const button = trigger.current;
    (button?.isConnected && !button.disabled ? button : group.current)?.focus({ preventScroll: true });
  };
  let actions: QuickAction[] = [];

  if (tab === "inv") {
    actions = [
      { label: "Załóż najlepsze", icon: "✨", onClick: () => dispatch({ type: "equipBestPerSlot" }), title: "Załóż najlepsze w każdy slot" },
      { label: "Sprzedaj pospolite", detail: saleSummary(common), icon: "💰", onClick: () => setSale("common"), disabled: common.length === 0 },
      { label: "Sprzedaj pospolite i rzadkie", detail: saleSummary(rareOrLess), icon: "🧹", onClick: () => setSale("rare"), disabled: rareOrLess.length === 0 },
      { label: "Autozakładanie", icon: "🪄", onClick: () => dispatch({ type: "toggleAutoEquipBetter" }), active: state.autoEquipBetter },
    ];
  } else if (tab === "shop") {
    const canAfford = state.shop.some(offer => state.gold >= offer.price);
    actions = [
      { label: "Kup co się da", icon: "🛒", onClick: () => setConfirmPurchase(true), disabled: !canAfford },
      { label: "Autozakładanie", icon: "🪄", onClick: () => dispatch({ type: "toggleAutoEquipBetter" }), active: state.autoEquipBetter },
      { label: "Sprzęt", icon: "🎒", onClick: () => setTab("inv") },
    ];
  } else if (tab === "stats") {
    const noPts = state.unspentPoints <= 0;
    actions = [
      { label: "+STR", icon: "💪", onClick: () => dispatch({ type: "spendPoint", stat: "strength" }), disabled: noPts },
      { label: "+DEX", icon: "🏹", onClick: () => dispatch({ type: "spendPoint", stat: "dexterity" }), disabled: noPts },
      { label: "+VIT", icon: "❤️", onClick: () => dispatch({ type: "spendPoint", stat: "vitality" }), disabled: noPts || state.stats.vitality >= MAX_VITALITY },
      { label: "Autoulepszanie", icon: "🔨", onClick: () => dispatch({ type: "toggleAutoUpgrade" }), active: state.autoUpgrade },
    ];
  } else if (tab === "log") {
    actions = [
      { label: "Wyczyść log", icon: "🧹", onClick: () => dispatch({ type: "clearLog" }), disabled: state.log.length === 0 },
    ];
  }

  if (!actions.length) return null;
  return (
    <div ref={group} tabIndex={-1} className="mobile-quick-actions" role="group" aria-label="Szybkie akcje">
      {actions.map((a, i) => (
        <button
          key={tab + i}
          aria-pressed={a.active}
          type="button"
          onClick={event => {
            trigger.current = event.currentTarget;
            a.onClick();
          }}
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
      <AlertDialog open={sale !== null && tab === "inv"} onOpenChange={open => {
        if (!open) setSale(null);
      }}>
        <AlertDialogContent className="mobile-sale-dialog" onCloseAutoFocus={restoreFocus}>
          <AlertDialogHeader>
            <AlertDialogTitle>Sprzedać przedmioty?</AlertDialogTitle>
            <AlertDialogDescription>
              {sale === "common" ? "Pospolite" : "Pospolite i rzadkie"} · {saleSummary(selectedItems)}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="grid grid-cols-2 gap-2">
            <AlertDialogCancel className="m-0 min-h-11">Anuluj</AlertDialogCancel>
            <AlertDialogAction className="min-h-11" disabled={!selectedItems.length} onClick={() => {
              if (!sale || !selectedItems.length) return;
              dispatch(sale === "common" ? { type: "sellAllCommon" } : { type: "sellTierAtMost", maxTier: "rare" });
            }}>Sprzedaj</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={confirmPurchase && tab === "shop"} onOpenChange={setConfirmPurchase}>
        <AlertDialogContent className="mobile-sale-dialog" onCloseAutoFocus={restoreFocus}>
          <AlertDialogHeader>
            <AlertDialogTitle>Kupić przedmioty?</AlertDialogTitle>
            <AlertDialogDescription>
              {purchase?.offers.length
                ? `${purchase.offers.length} szt. za ${purchase.total.toLocaleString("pl-PL")} złota · Zostanie ${purchase.remaining.toLocaleString("pl-PL")} złota`
                : "Brak ofert mieszczących się w budżecie."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {!!purchase?.offers.length && (
            <ul className="max-h-40 space-y-1 overflow-y-auto text-sm">
              {purchase.offers.map(offer => <li key={offer.id}>{offer.item.name} · {offer.price.toLocaleString("pl-PL")} złota</li>)}
            </ul>
          )}
          <AlertDialogFooter className="grid grid-cols-2 gap-2">
            <AlertDialogCancel className="m-0 min-h-[44px]">Anuluj</AlertDialogCancel>
            <AlertDialogAction className="min-h-[44px]" disabled={!purchase?.offers.length} onClick={() => {
              if (!purchase?.offers.length) return;
              dispatch({ type: "buyAll", expected: { ids: purchase.offers.map(offer => offer.id), total: purchase.total } });
            }}>Kup przedmioty</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
