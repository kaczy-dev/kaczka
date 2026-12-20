import { combatNumber } from "@/game/combatNumber";

export function CombatDamage({
  value,
  kind,
  count,
  counter,
}: {
  value: number;
  kind: "hit" | "crit";
  count: number;
  counter?: boolean;
}) {
  return (
    <span className="combat-damage" data-kind={kind} data-combo={count > 1 || undefined}
      data-counter={counter || undefined} aria-hidden="true">
      {(counter || kind === "crit" || count > 1) && (
        <span className="combat-damage-label">
          {count > 1 && count + "× "}{counter ? "Kontra" : kind === "crit" && "Krytyk"}
        </span>
      )}
      <span>−{combatNumber(value)}</span>
    </span>
  );
}
