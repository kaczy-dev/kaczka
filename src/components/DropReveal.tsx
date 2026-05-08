import { useEffect, useRef } from "react";
import type { Item } from "@/game/data";
import { TIER_INFO, SLOT_INFO, itemStat } from "@/game/data";
import { Button } from "@/components/ui/button";

interface Props {
  drop: { item: Item; ts: number } | null;
  onClose: () => void;
  onEquip: (id: string) => void;
}

const TIER_LABEL = {
  common: "POSPOLITY",
  rare: "RZADKI",
  epic: "EPICKI",
  duck: "LEGENDARNY",
} as const;

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function DropReveal({ drop, onClose, onEquip }: Props) {
  const cardRef = useRef<HTMLDivElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  // Auto-dismiss common drops after 1.6s; keep rare+ until clicked
  useEffect(() => {
    if (!drop) return;
    if (drop.item.tier === "common") {
      const id = setTimeout(onClose, 1600);
      return () => clearTimeout(id);
    }
  }, [drop, onClose]);

  // Focus trap + restore focus on close
  useEffect(() => {
    if (!drop) return;
    previouslyFocusedRef.current = (document.activeElement as HTMLElement) ?? null;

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
      // Restore focus to the element that opened the modal
      const prev = previouslyFocusedRef.current;
      if (prev && document.contains(prev)) {
        try { prev.focus(); } catch { /* noop */ }
      }
    };
  }, [drop, onClose]);

  if (!drop) return null;
  const { item } = drop;
  const tierInfo = TIER_INFO[item.tier];
  const isLegendary = item.tier === "duck";
  const isEpic = item.tier === "epic";
  const isRarePlus = item.tier !== "common";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-4 drop-overlay"
      onClick={isRarePlus ? undefined : onClose}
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
        className={`relative w-full max-w-sm rounded-xl border-2 p-6 text-center drop-card drop-card-${item.tier}`}
        onClick={(e) => e.stopPropagation()}
        tabIndex={-1}
      >
        <div className={`text-xs font-display tracking-[0.3em] mb-1 ${tierInfo.color}`}>
          ✦ {TIER_LABEL[item.tier]} ✦
        </div>
        <div className={`text-7xl my-4 inline-block drop-icon-${item.tier}`} aria-hidden>
          {SLOT_INFO[item.slot].emoji}
        </div>
        <h2 id="drop-title" className={`font-display text-2xl tracking-wider ${tierInfo.color}`}>
          {item.name}
        </h2>
        <div id="drop-desc" className="text-sm text-muted-foreground mt-1">
          {SLOT_INFO[item.slot].label} · iLvl {item.itemLevel}
        </div>
        <div className="mt-3 inline-block px-4 py-1.5 rounded-md bg-secondary/60 border border-border font-semibold">
          +{itemStat(item)} {item.slot === "weapon" ? "obrażeń" : "DPS"}
        </div>

        <div className="grid grid-cols-2 gap-2 mt-5">
          <Button variant="outline" onClick={onClose} aria-label="Schowaj do plecaka i zamknij">Do plecaka</Button>
          <Button onClick={() => { onEquip(item.id); onClose(); }} aria-label="Załóż przedmiot i zamknij">Załóż</Button>
        </div>
        <p className="sr-only">Naciśnij Escape, aby zamknąć okno.</p>
      </div>
    </div>
  );
}
