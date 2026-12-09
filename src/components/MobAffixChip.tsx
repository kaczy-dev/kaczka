import { AFFIX_BY_ID, GILDED_BOSS_AFFIX, type AffixId } from "@/game/data";

/** Plakietka wariantu moba (afiks / elita). */
export function MobAffixChip({ affix, className = "" }: { affix: AffixId | null; className?: string }) {
  if (!affix) return null;
  const a = AFFIX_BY_ID[affix];
  if (affix === GILDED_BOSS_AFFIX.id) {
    return (
      <div className={`text-center ${className}`}>
        <span className="affix-chip affix-golden">
          <span aria-hidden>{a.emoji}</span> {a.label}
        </span>
        <p className="mt-1 text-xs text-foreground">{a.desc}</p>
      </div>
    );
  }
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
