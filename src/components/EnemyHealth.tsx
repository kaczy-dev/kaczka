import { combatNumber } from "@/game/combatNumber";
import type { goldenWaveWindow } from "@/game/skills";
import { useLayoutEffect, useRef } from "react";
import { shouldReduceMotion } from "@/lib/reducedMotion";

interface Props {
  current: number;
  max: number;
  boss: boolean;
  showPercent?: boolean;
  moves?: readonly { threshold: number }[];
  wave?: ReturnType<typeof goldenWaveWindow>;
}

export function EnemyHealth({ current, max, boss, wave, showPercent, moves }: Props) {
  const percent = max > 0 ? Math.min(100, Math.max(0, current / max * 100)) : 0;
  // Don't show the 10% finisher threshold before the boss actually reaches it.
  const visiblePercent = percent > 0 && percent < 1 ? "<1"
    : showPercent && current > max * .1 && percent < 11 ? ">10" : Math.floor(percent);
  const low = percent > 0 && percent < 25;
  const trail = useRef<HTMLSpanElement>(null);
  const previous = useRef(percent);
  useLayoutEffect(() => {
    const from = previous.current;
    previous.current = percent;
    if (from <= percent || shouldReduceMotion()) return;
    const animation = trail.current?.animate([
      { transform: "scaleX(" + from / 100 + ")", opacity: .95 },
      { transform: "scaleX(" + percent / 100 + ")", opacity: 0 },
    ], { duration: 180, easing: "ease-out" });
    return () => animation?.cancel();
  }, [percent]);
  const label = showPercent || max >= 100_000
    ? `${combatNumber(current)} HP · ${visiblePercent}%`
    : `${current.toLocaleString("pl-PL")} / ${max.toLocaleString("pl-PL")} HP`;
  return (
    <span aria-hidden="true" data-low={low || undefined} className={`relative block rounded-full overflow-hidden border border-border/80 hp-track ${low ? "hp-alert" : ""}`}>
      <span ref={trail} className="absolute inset-0 origin-left bg-amber-100 opacity-0" />
      <span
        className={`absolute inset-y-0 left-0 rounded-full ${boss ? "hp-bar-boss" : "hp-bar-normal"} ${low ? "hp-bar-low" : ""}`}
        style={{ width: `${percent}%` }}
      />
      <span className="absolute inset-0 hp-shine pointer-events-none rounded-full" />
      {wave && (
        <span
          className="boss-wave-range"
          data-timing={wave.timing}
          style={{ insetInlineStart: `${wave.min}%`, inlineSize: `${wave.max - wave.min}%` }}
        />
      )}
      {moves?.map(({ threshold }) => percent > threshold * 100 && (
        <span key={threshold} className="campaign-hp-notch" style={{ left: threshold * 100 + "%" }} />
      ))}
      <span className="absolute inset-0 grid place-items-center">
        <span className="enemy-hp-value tabular-nums">{low && "⚠ "}{label}</span>
      </span>
    </span>
  );
}
