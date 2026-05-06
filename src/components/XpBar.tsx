import { useEffect, useRef, useState } from "react";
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
  const targetPct = Math.min(100, (xp / xpNeed) * 100);

  const [displayPct, setDisplayPct] = useState(targetPct);
  const [flash, setFlash] = useState(false);
  const lastLevelRef = useRef(level);
  const rafRef = useRef<number | null>(null);
  const animatingRef = useRef(false);

  // Smooth tween toward a value
  function tweenTo(target: number, duration: number, onDone?: () => void) {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    const start = performance.now();
    const from = displayPctRef.current;
    animatingRef.current = true;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - t, 3);
      const value = from + (target - from) * eased;
      displayPctRef.current = value;
      setDisplayPct(value);
      if (t < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        animatingRef.current = false;
        onDone?.();
      }
    };
    rafRef.current = requestAnimationFrame(step);
  }

  // Mirror displayPct in a ref so tween reads latest
  const displayPctRef = useRef(targetPct);

  // Handle level changes (one or many) and incremental gains
  useEffect(() => {
    const prevLevel = lastLevelRef.current;
    if (level > prevLevel) {
      // Level up sequence: sweep to 100, flash, snap to 0, continue to target
      lastLevelRef.current = level;
      setFlash(true);
      tweenTo(100, 350, () => {
        // brief snap, then reset to 0 and continue
        setTimeout(() => {
          displayPctRef.current = 0;
          setDisplayPct(0);
          tweenTo(targetPct, 600, () => setFlash(false));
        }, 120);
      });
    } else {
      tweenTo(targetPct, 450);
    }
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level, xp]);

  const label = `LVL ${level} • ${Math.floor(xp).toLocaleString()} / ${xpNeed.toLocaleString()} XP`;

  return (
    <div
      className={`relative h-3 rounded-full overflow-hidden xp-track ${flash ? "xp-flash" : ""} ${className}`}
      data-xp-label={label}
      aria-label={label}
    >
      <div
        className="xp-fill rounded-full h-full"
        style={{ width: `${displayPct}%` }}
      />
      {flash && <div className="absolute inset-0 xp-levelup-burst pointer-events-none" />}
    </div>
  );
}
