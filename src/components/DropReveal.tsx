import { useEffect } from "react";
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

export function DropReveal({ drop, onClose, onEquip }: Props) {
  // Auto-dismiss common drops after 1.6s; keep rare+ until clicked
  useEffect(() => {
    if (!drop) return;
    if (drop.item.tier === "common") {
      const id = setTimeout(onClose, 1600);
      return () => clearTimeout(id);
    }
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
    >
      <div className={`absolute inset-0 backdrop-blur-sm bg-background/70 ${isLegendary ? "drop-bg-duck" : isEpic ? "drop-bg-epic" : item.tier === "rare" ? "drop-bg-rare" : ""}`} />

      {/* Beams of light for epic+ */}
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
        key={drop.ts}
        className={`relative w-full max-w-sm rounded-xl border-2 p-6 text-center drop-card drop-card-${item.tier}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`text-xs font-display tracking-[0.3em] mb-1 ${tierInfo.color}`}>
          ✦ {TIER_LABEL[item.tier]} ✦
        </div>
        <div className={`text-7xl my-4 inline-block drop-icon-${item.tier}`}>
          {SLOT_INFO[item.slot].emoji}
        </div>
        <h2 className={`font-display text-2xl tracking-wider ${tierInfo.color}`}>
          {item.name}
        </h2>
        <div className="text-sm text-muted-foreground mt-1">
          {SLOT_INFO[item.slot].label} · iLvl {item.itemLevel}
        </div>
        <div className="mt-3 inline-block px-4 py-1.5 rounded-md bg-secondary/60 border border-border font-semibold">
          +{itemStat(item)} {item.slot === "weapon" ? "obrażeń" : "DPS"}
        </div>

        <div className="grid grid-cols-2 gap-2 mt-5">
          <Button variant="outline" onClick={onClose}>Do plecaka</Button>
          <Button onClick={() => { onEquip(item.id); onClose(); }}>Załóż</Button>
        </div>
      </div>
    </div>
  );
}
