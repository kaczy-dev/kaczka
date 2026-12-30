import { useMobileCombat } from "@/hooks/use-mobile";
import { useEffect, useId, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { TIER_INFO, SLOT_INFO } from "@/game/data";
import { Button } from "@/components/ui/button";
import { equipmentImpact, lootUpgrade, type GameState } from "@/game/useGameState";
import { bossEffect } from "@/components/CombatTargetArt";
import { shouldReduceMotion } from "@/lib/reducedMotion";

export interface DropProps {
  drop: GameState["lastDrop"];
  state: GameState;
  onClose: () => void;
  onEquip: (id: string) => void;
  attackButtonRef: RefObject<HTMLButtonElement | null>;
  showEquipToast?: boolean;
}

const TIER_LABEL = {
  common: "POSPOLITY",
  rare: "RZADKI",
  epic: "EPICKI",
  duck: "LEGENDARNY",
} as const;

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function DropReveal({ drop: latestDrop, state, onClose, onEquip, attackButtonRef, showEquipToast = true }: DropProps) {
  const impactId = useId();
  const mobile = useMobileCombat();
  const pendingDrop = lootUpgrade(state, latestDrop);
  const pendingId = pendingDrop?.item.id;
  const cardRef = useRef<HTMLDivElement>(null);
  const returnToAttack = useRef(false);
  const { zoneId, lastSavedTs } = state;
  const bossKills = state.totals.bossKills;
  const previous = useRef({ bossKills, zoneId, lastSavedTs });
  const [delayedItem, setDelayedItem] = useState<string | null>(null);

  useLayoutEffect(() => {
    const before = previous.current;
    previous.current = { bossKills, zoneId, lastSavedTs };
    if (mobile || !pendingId || bossKills <= before.bossKills || zoneId !== before.zoneId ||
      lastSavedTs !== before.lastSavedTs || !bossEffect(zoneId) ||
      shouldReduceMotion()) {
      setDelayedItem(null);
      return;
    }

    setDelayedItem(pendingId);
    const timer = window.setTimeout(() => setDelayedItem(null), 420);
    return () => window.clearTimeout(timer);
  }, [pendingId, bossKills, zoneId, lastSavedTs, mobile]);

  const drop = pendingId === delayedItem ? null : pendingDrop;

  const closeAndResume = () => {
    if (mobile) attackButtonRef.current?.focus();
    else returnToAttack.current = true;
    onClose();
  };

  // Focus trap + restore focus on close
  useEffect(() => {
    if (!pendingId || pendingId === delayedItem || mobile) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;

    // Initial focus → first interactive element inside the card (Equip button by design)
    const focusFirst = () => {
      const root = cardRef.current;
      if (!root) return;
      const focusables = root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
      // Prefer the primary action ("Załóż") — last button — so Enter equips quickly
      const primary = focusables[focusables.length - 1] ?? focusables[0];
      primary?.focus();
    };
    // After paint, so the modal is in the DOM
    const raf = requestAnimationFrame(focusFirst);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        returnToAttack.current = true;
        onClose();
        return;
      }
      if (e.key !== "Tab") return;
      const root = cardRef.current;
      if (!root) return;
      const focusables = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR))
        .filter((el) => el.offsetParent !== null || el === document.activeElement);
      if (focusables.length === 0) {
        e.preventDefault();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;

      if (e.shiftKey) {
        if (active === first || !root.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (active === last || !root.contains(active)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("keydown", onKeyDown);
      const target = returnToAttack.current ? attackButtonRef.current : previouslyFocused;
      returnToAttack.current = false;
      if (target?.isConnected) target.focus();
    };
  }, [pendingId, delayedItem, mobile, onClose, attackButtonRef]);

  if (!drop || typeof document === "undefined") return null;
  const { item } = drop;
  const tierInfo = TIER_INFO[item.tier];
  const isLegendary = item.tier === "duck";
  const isEpic = item.tier === "epic";
  const isRarePlus = item.tier !== "common";
  const { label, before, after, delta } = equipmentImpact(state, item);

  function equip() {
    onEquip(item.id);
    closeAndResume();
    if (showEquipToast) {
      toast.success(`Założono ${item.name}`, { description: `${label} · ${before} → ${after}`, duration: 2400 });
    }
  }

  if (mobile) {
    return (
      <section key={item.id} data-tier={item.tier} aria-label="Lepszy łup" className="loot-arrival relative mb-1 flex flex-wrap items-center gap-1 rounded-lg border border-primary/40 bg-background/95 px-2 py-1 text-sm">
        <div className="min-w-0 flex-1 basis-36" role="status">
          <span className="text-xs text-muted-foreground">{TIER_LABEL[item.tier]} </span>
          <strong className={tierInfo.color}><span className="loot-symbol" aria-hidden>{SLOT_INFO[item.slot].emoji}</span> {item.name}</strong>
          <div id={impactId} className="text-xs tabular-nums">
            {label} {before} → {after} <strong className="stat-cmp-better">+{delta}</strong>
          </div>
        </div>
        <div className="grid grow grid-cols-2 gap-2">
          <Button className="min-h-11 px-2" variant="outline" onClick={closeAndResume}>Do plecaka</Button>
          <Button className="min-h-11 px-2" data-equip-loot="" aria-describedby={impactId} onClick={equip}>Załóż</Button>
        </div>
      </section>
    );
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center drop-overlay"
      onClick={isRarePlus ? undefined : closeAndResume}
      role="dialog"
      aria-modal="true"
      aria-labelledby="drop-title"
      aria-describedby="drop-desc"
    >
      <div className={`absolute inset-0 backdrop-blur-sm bg-background/70 ${isLegendary ? "drop-bg-duck" : isEpic ? "drop-bg-epic" : item.tier === "rare" ? "drop-bg-rare" : ""}`} />

      {isRarePlus && (
        <div className={`absolute inset-0 pointer-events-none drop-beams beams-${item.tier}`} aria-hidden />
      )}
      {isLegendary && (
        <>
          <div className="absolute inset-0 pointer-events-none drop-confetti" aria-hidden />
          <div className="absolute inset-0 pointer-events-none drop-sparks" aria-hidden />
        </>
      )}

      <div
        ref={cardRef}
        key={drop.ts}
        className={`relative w-full max-w-sm overflow-y-auto overscroll-contain rounded-xl border-2 p-4 text-center drop-card drop-card-${item.tier} sm:p-6`}
        onClick={(e) => e.stopPropagation()}
        tabIndex={-1}
      >
        <div className={`text-xs font-display tracking-[0.3em] mb-1 ${tierInfo.color}`}>
          ✦ {TIER_LABEL[item.tier]} ✦
        </div>
        <div className={`drop-item-icon text-5xl my-3 inline-block drop-icon-${item.tier}`} aria-hidden>
          {SLOT_INFO[item.slot].emoji}
        </div>
        <h2 id="drop-title" className={`font-display text-2xl tracking-wider ${tierInfo.color}`}>
          {item.name}
        </h2>
        <div id="drop-desc" className="text-sm text-muted-foreground mt-1">
          {SLOT_INFO[item.slot].label} · iLvl {item.itemLevel}
        </div>
        <dl id={impactId} className="mt-3 rounded-lg border border-border bg-background/65 px-3 py-2 text-sm tabular-nums">
          <dt>{label} po założeniu</dt>
          <dd className="flex flex-wrap items-baseline justify-center gap-x-2">
            <span>{before} → <strong>{after}</strong></span>
            <strong className="stat-cmp-better">+{delta}</strong>
          </dd>
        </dl>

        <div className="mt-5 grid grid-cols-2 gap-2">
          <Button className="min-h-[44px]" variant="outline" onClick={closeAndResume} aria-label="Schowaj do plecaka i zamknij">
            Do plecaka
          </Button>
          <Button
            className="min-h-[44px]"
            onClick={equip}
            aria-label="Załóż przedmiot i zamknij"
            aria-describedby={impactId}
          >
            Załóż
          </Button>
        </div>
        <p className="sr-only">Naciśnij Escape, aby zamknąć okno.</p>
      </div>
    </div>,
    document.body,
  );
}
