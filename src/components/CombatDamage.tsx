import { combatNumber } from "@/game/combatNumber";

export function CombatDamage({
  value,
  kind,
  count,
}: {
  value: number;
  kind: "hit" | "crit";
  count: number;
}) {
  return (
    <span className="combat-damage" data-kind={kind} data-combo={count > 1 || undefined} aria-hidden="true">
      {(kind === "crit" || count > 1) && (
        <span className="combat-damage-label">
          {count > 1 && count + "× "}{kind === "crit" && "Krytyk"}
        </span>
      )}
      <span>−{combatNumber(value)}</span>
    </span>
  );
}
