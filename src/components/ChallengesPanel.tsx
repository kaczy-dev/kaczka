import { useCallback, useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { loadEvents, formatDuration, type GameEvent } from "@/game/events";
import { recordRewards } from "@/game/rewardHistory";
import {
  CHALLENGES_EVENT,
  challengesFor,
  currentPeriods,
  isComplete,
  loadClaimedChallenges,
  metricsForPeriod,
  progressOf,
  saveClaimedChallenges,
  timeLeft,
  type ActiveChallenge,
  type ChallengeScope,
} from "@/game/challenges";

function label(ch: ActiveChallenge, value: number): string {
  if (ch.def.metric === "hours") return `${formatDuration(value * 3600)} / ${ch.goal}h`;
  return `${Math.floor(value)} / ${ch.goal}`;
}

interface Props {
  onReward: (gold: number, xp: number, label: string) => void;
}

/** Tygodniowe i sezonowe wyzwania statystyczne z nagrodami. */
export function ChallengesPanel({ onReward }: Props) {
  const [tab, setTab] = useState<ChallengeScope>("week");
  const [events, setEvents] = useState<GameEvent[] | null>(null);
  const [claimed, setClaimed] = useState<string[]>([]);
  const [now, setNow] = useState(() => Date.now());

  const refresh = useCallback(() => setEvents(loadEvents()), []);

  useEffect(() => {
    refresh();
    setClaimed(loadClaimedChallenges());
    const onClaims = () => setClaimed(loadClaimedChallenges());
    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key.startsWith("kaczygang.")) {
        refresh();
        setClaimed(loadClaimedChallenges());
      }
    };
    window.addEventListener("kaczygang:events", refresh);
    window.addEventListener(CHALLENGES_EVENT, onClaims);
    window.addEventListener("storage", onStorage);
    const t = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => {
      window.removeEventListener("kaczygang:events", refresh);
      window.removeEventListener(CHALLENGES_EVENT, onClaims);
      window.removeEventListener("storage", onStorage);
      window.clearInterval(t);
    };
  }, [refresh]);

  const claimedSet = useMemo(() => new Set(claimed), [claimed]);

  const periods = useMemo(() => currentPeriods(now), [now]);
  const period = periods.find((p) => p.scope === tab)!;

  const rows = useMemo(() => {
    if (!events) return [];
    const m = metricsForPeriod(events, period);
    return challengesFor(period).map((ch) => ({
      ch,
      value: progressOf(ch, m),
      done: isComplete(ch, m),
      claimed: claimedSet.has(ch.uid),
    }));
  }, [events, period, claimedSet]);

  const ready = rows.filter((r) => r.done && !r.claimed);

  const claim = (ch: ActiveChallenge) => {
    if (claimedSet.has(ch.uid)) return;
    const next = [...claimed, ch.uid];
    setClaimed(next);
    saveClaimedChallenges(next);
    recordRewards([
      { id: ch.uid, kind: "challenge", icon: ch.def.icon, title: ch.def.title, gold: ch.rewardGold, xp: ch.rewardXp },
    ]);
    onReward(ch.rewardGold, ch.rewardXp, `${ch.def.icon} ${ch.def.title}!`);
  };

  const claimAll = () => {
    if (!ready.length) return;
    const next = [...claimed, ...ready.map((r) => r.ch.uid)];
    setClaimed(next);
    saveClaimedChallenges(next);
    recordRewards(
      ready.map((r) => ({
        id: r.ch.uid,
        kind: "challenge" as const,
        icon: r.ch.def.icon,
        title: r.ch.def.title,
        gold: r.ch.rewardGold,
        xp: r.ch.rewardXp,
      })),
    );
    const gold = ready.reduce((s, r) => s + r.ch.rewardGold, 0);
    const xp = ready.reduce((s, r) => s + r.ch.rewardXp, 0);
    onReward(gold, xp, `${ready.length} wyzwań ukończonych!`);
  };

  return (
    <Card className="p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-xl tracking-wide">🎯 Wyzwania</h3>
        <div className="flex gap-1" role="tablist" aria-label="Zakres wyzwań">
          {(["week", "season"] as ChallengeScope[]).map((s) => (
            <Button
              key={s}
              role="tab"
              aria-selected={tab === s}
              size="sm"
              variant={tab === s ? "default" : "outline"}
              onClick={() => setTab(s)}
            >
              {s === "week" ? "Tygodniowe" : "Sezonowe"}
            </Button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>{period.label}</span>
        <span>⏳ zostało {timeLeft(period, now)}</span>
      </div>

      {ready.length > 1 && (
        <Button size="sm" className="w-full" onClick={claimAll}>
          🎁 Odbierz wszystkie ({ready.length})
        </Button>
      )}

      <ul className="space-y-2">
        {rows.map(({ ch, value, done, claimed: isClaimed }) => {
          const pct = Math.min(100, (value / ch.goal) * 100);
          return (
            <li
              key={ch.uid}
              className={`rounded-lg border p-3 space-y-2 ${
                done && !isClaimed ? "border-primary/60 bg-primary/5" : "border-border/60"
              } ${isClaimed ? "opacity-60" : ""}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold leading-tight">
                    <span aria-hidden="true">{ch.def.icon}</span> {ch.def.title}
                  </p>
                  <p className="text-xs text-muted-foreground">{ch.def.desc(ch.goal)}</p>
                </div>
                <div className="text-right text-xs shrink-0">
                  <p className="text-amber-400">+{ch.rewardGold} 🪙</p>
                  <p className="text-primary">+{ch.rewardXp} XP</p>
                </div>
              </div>

              <div
                className="h-2 rounded-full bg-muted overflow-hidden"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={ch.goal}
                aria-valuenow={Math.floor(value)}
                aria-label={`${ch.def.title}: ${label(ch, value)}`}
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-primary to-amber-400 transition-[width] duration-500"
                  style={{ width: `${pct}%` }}
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-xs tabular-nums text-muted-foreground">{label(ch, value)}</span>
                {isClaimed ? (
                  <span className="text-xs font-semibold text-primary">✔ Odebrane</span>
                ) : (
                  <Button size="sm" disabled={!done} onClick={() => claim(ch)}>
                    {done ? "Odbierz" : "W toku"}
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <p className="text-[11px] text-muted-foreground">
        Wyzwania tygodniowe rotują co poniedziałek, sezonowe co 4 tygodnie. Postęp liczony jest z Twoich
        lokalnych statystyk.
      </p>
    </Card>
  );
}
