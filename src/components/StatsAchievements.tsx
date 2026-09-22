import { useCallback, useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { loadEvents, formatDuration, type GameEvent } from "@/game/events";
import { recordRewards } from "@/game/rewardHistory";
import {
  STATS_ACHIEVEMENTS,
  computeMetrics,
  isComplete,
  loadClaimed,
  persistPeakMetrics,
  progressOf,
  saveClaimed,
  type StatsAchievement,
  type StatsMetrics,
} from "@/game/statsAchievements";

function progressLabel(a: StatsAchievement, value: number): string {
  if (a.metric === "hours") return `${formatDuration(value * 3600)} / ${a.goal}h`;
  return `${Math.floor(value)} / ${a.goal}`;
}

interface Props {
  /** Wypłata nagrody do stanu gry. */
  onReward: (gold: number, xp: number, label: string) => void;
  lifetimeLegendaries?: number;
}

/** Osiągnięcia oparte na statystykach zdarzeń, z odbieraniem nagród (złoto + XP). */
export function StatsAchievements({ onReward, lifetimeLegendaries = 0 }: Props) {
  const [metrics, setMetrics] = useState<StatsMetrics | null>(null);
  const [claimed, setClaimed] = useState<string[]>([]);

  // Metryki liczymy ze zdarzeń, ale utrwalamy najwyższe wartości — postęp
  // i odebrane nagrody przetrwają odświeżenie oraz retencję zdarzeń.
  const refresh = useCallback((events?: GameEvent[]) => {
    const computed = computeMetrics(events ?? loadEvents());
    setMetrics(persistPeakMetrics({
      ...computed,
      legendaries: Math.max(computed.legendaries, lifetimeLegendaries),
    }));
  }, [lifetimeLegendaries]);

  useEffect(() => {
    refresh();
    setClaimed(loadClaimed());
    const onEvents = () => refresh();
    const onClaims = () => setClaimed(loadClaimed());
    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key.startsWith("kaczygang.")) {
        refresh();
        setClaimed(loadClaimed());
      }
    };
    window.addEventListener("kaczygang:events", onEvents);
    window.addEventListener("kaczygang:statsAch", onClaims);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("kaczygang:events", onEvents);
      window.removeEventListener("kaczygang:statsAch", onClaims);
      window.removeEventListener("storage", onStorage);
    };
  }, [refresh]);

  const claimedSet = useMemo(() => new Set(claimed), [claimed]);

  const rows = useMemo(() => {
    if (!metrics) return [];
    return STATS_ACHIEVEMENTS.map((a) => {
      const value = progressOf(a, metrics);
      return { a, value, done: isComplete(a, metrics), claimed: claimedSet.has(a.id) };
    }).sort((x, y) => {
      const rank = (r: typeof x) => (r.done && !r.claimed ? 0 : r.claimed ? 2 : 1);
      return rank(x) - rank(y) || y.value / y.a.goal - x.value / x.a.goal;
    });
  }, [metrics, claimedSet]);


  const ready = rows.filter((r) => r.done && !r.claimed);
  const doneCount = rows.filter((r) => r.claimed).length;

  const claim = (a: StatsAchievement) => {
    if (claimedSet.has(a.id)) return;
    const next = [...claimed, a.id];
    setClaimed(next);
    saveClaimed(next);
    recordRewards([
      { id: a.id, kind: "achievement", icon: a.icon, title: a.title, gold: a.rewardGold, xp: a.rewardXp },
    ]);
    onReward(a.rewardGold, a.rewardXp, `${a.icon} ${a.title}!`);
  };

  const claimAll = () => {
    if (ready.length === 0) return;
    const next = [...claimed, ...ready.map((r) => r.a.id)];
    setClaimed(next);
    saveClaimed(next);
    recordRewards(
      ready.map((r) => ({
        id: r.a.id,
        kind: "achievement" as const,
        icon: r.a.icon,
        title: r.a.title,
        gold: r.a.rewardGold,
        xp: r.a.rewardXp,
      })),
    );
    const gold = ready.reduce((s, r) => s + r.a.rewardGold, 0);
    const xp = ready.reduce((s, r) => s + r.a.rewardXp, 0);
    onReward(gold, xp, `🏅 Osiągnięcia statystyk (${ready.length})`);
  };

  return (
    <Card className="p-3 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h3 className="font-display text-lg tracking-wide">
          🏅 Osiągnięcia statystyk{" "}
          <span className="text-sm text-muted-foreground tabular-nums">
            {doneCount}/{STATS_ACHIEVEMENTS.length}
          </span>
        </h3>
        <Button size="sm" className="text-xs" disabled={ready.length === 0} onClick={claimAll}>
          Odbierz wszystkie ({ready.length})
        </Button>
      </div>

      <ul className="space-y-2">
        {rows.map(({ a, value, done, claimed: isClaimed }) => {
          const pct = Math.min(100, Math.round((value / a.goal) * 100));
          return (
            <li
              key={a.id}
              className={`stats-achievement-row rounded-md border p-2 space-y-1.5 ${
                done && !isClaimed ? "border-gold/70 bg-gold/10" : "border-border/60"
              } ${done && !isClaimed ? "is-ready" : ""} ${isClaimed ? "opacity-70" : ""}`}
            >
              <div className="flex items-start gap-2">
                <span className="text-lg leading-none" aria-hidden>
                  {a.icon}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium">{a.title}</div>
                  <div className="text-[11px] text-muted-foreground">{a.desc}</div>
                </div>
                {isClaimed ? (
                  <span className="text-[11px] text-moss shrink-0">✔ Odebrane</span>
                ) : done ? (
                  <Button size="sm" className="text-xs shrink-0" onClick={() => claim(a)}>
                    Odbierz
                  </Button>
                ) : (
                  <span className="text-[11px] text-muted-foreground tabular-nums shrink-0">{pct}%</span>
                )}
              </div>
              <div
                className="h-1.5 rounded-full bg-secondary overflow-hidden"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={pct}
                aria-label={`${a.title}: ${progressLabel(a, value)}`}
              >
                <div
                  className="achievement-progress-fill h-full rounded-full bg-gradient-to-r from-moss to-gold"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                <span className="tabular-nums">{progressLabel(a, value)}</span>
                <span className="tabular-nums">
                  Nagroda: {a.rewardGold}🪙 · {a.rewardXp}xp
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
