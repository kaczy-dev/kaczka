import { useEffect, useRef, useState, type CSSProperties } from "react";
import { xpForLevel } from "@/game/data";

interface Props {
  level: number;
  xp: number;
  className?: string;
}

/**
 * Smoothly animates the XP fill width.
 * Handles level-ups by sweeping to 100%, flashing, snapping to 0%, then
 * continuing toward the new XP value.
 */
export function XpBar({ level, xp, className = "" }: Props) {
  const xpNeed = xpForLevel(level);
  const targetPct = Math.max(0, Math.min(100, (xp / xpNeed) * 100));
  const previous = useRef({ level, targetPct });
  const [levelUp, setLevelUp] = useState<{ level: number; from: number } | null>(null);

  useEffect(() => {
    const before = previous.current;
    previous.current = { level, targetPct };
    if (level > before.level) setLevelUp({ level, from: before.targetPct });
  }, [level, targetPct]);

  useEffect(() => {
    if (!levelUp) return;
    const timer = window.setTimeout(() => setLevelUp(null), 1100);
    return () => window.clearTimeout(timer);
  }, [levelUp]);

  const flash = levelUp?.level === level;
  const fillStyle = {
    width: `${targetPct}%`,
    "--xp-from": `${flash ? levelUp.from : targetPct}%`,
    "--xp-target": `${targetPct}%`,
  } as CSSProperties;
  const label = `LVL ${level} • ${Math.floor(xp).toLocaleString()} / ${xpNeed.toLocaleString()} XP`;

  return (
    <span
      className={`relative block h-3 rounded-full overflow-hidden xp-track ${flash ? "xp-flash" : ""} ${className}`}
      data-xp-label={label}
      aria-hidden="true"
    >
      <span
        key={level}
        className="xp-fill block rounded-full h-full"
        style={fillStyle}
      />
      {flash && <span className="absolute inset-0 xp-levelup-burst pointer-events-none" />}
    </span>
  );
}
