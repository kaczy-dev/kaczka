import { AFFIX_BY_ID, type AffixId } from "@/game/data";

/** Plakietka wariantu moba (afiks / elita). */
export function MobAffixChip({ affix, className = "" }: { affix: AffixId | null; className?: string }) {
  if (!affix) return null;
  const a = AFFIX_BY_ID[affix];
  return (
    <span
      className={`affix-chip affix-${a.id} ${className}`}
      title={a.desc}
      aria-label={`Wariant moba: ${a.label}. ${a.desc}`}
    >
      <span aria-hidden>{a.emoji}</span> {a.label}
    </span>
  );
}
