import { combatNumber } from "@/game/combatNumber";

export function EnemyHealth({ current, max, boss }: { current: number; max: number; boss: boolean }) {
  const percent = max > 0 ? Math.min(100, Math.max(0, current / max * 100)) : 0;
  const low = percent > 0 && percent < 25;
  const label = max >= 100_000
    ? `${combatNumber(current)} HP · ${percent > 0 && percent < 1 ? "<1" : Math.floor(percent)}%`
    : `${current.toLocaleString("pl-PL")} / ${max.toLocaleString("pl-PL")} HP`;
  return (
    <span aria-hidden="true" className={`relative block rounded-full overflow-hidden border border-border/80 hp-track ${low ? "hp-alert" : ""}`}>
      <span
        className={`absolute inset-y-0 left-0 rounded-full transition-[width] duration-300 ease-out ${boss ? "hp-bar-boss" : "hp-bar-normal"} ${low ? "hp-bar-low" : ""}`}
        style={{ width: `${percent}%` }}
      />
      <span className="absolute inset-0 hp-shine pointer-events-none rounded-full" />
      <span className="absolute inset-0 grid place-items-center">
        <span className="enemy-hp-value tabular-nums">{low && "⚠ "}{label}</span>
      </span>
    </span>
  );
}
