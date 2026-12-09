export function CombatDamage({
  value,
  kind,
  x,
  y,
  text,
}: {
  value: number;
  kind: "hit" | "crit" | "combo";
  x: number;
  y: string;
  text?: string;
}) {
  return (
    <span className="combat-damage" data-kind={kind} style={{ left: `${x}%`, top: y }} aria-hidden="true">
      {kind === "crit" && <span className="combat-damage-label">Krytyk</span>}
      <span>{text ?? `−${value.toLocaleString("pl-PL")}`}</span>
    </span>
  );
}
