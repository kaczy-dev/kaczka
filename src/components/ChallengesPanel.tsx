import { useCallback, useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { loadEvents, formatDuration, type GameEvent } from "@/game/events";
import { recordRewards, loadRewardHistory, REWARD_HISTORY_EVENT, type RewardHistoryEntry } from "@/game/rewardHistory";
import {
  CHALLENGES_EVENT,
  CHALLENGE_POOL,
  challengesFor,
  currentPeriods,
  isComplete,
  loadClaimedChallenges,
  metricsForPeriod,
  progressOf,
  rerollChallenge,
  rerollOptions,
  loadRerolls,
  REROLL_COST,
  saveClaimedChallenges,
  timeLeft,
  type ActiveChallenge,
  type ChallengeScope,
} from "@/game/challenges";

function label(ch: ActiveChallenge, value: number): string {
  if (ch.def.metric === "hours") return `${formatDuration(value * 3600)} / ${ch.goal}h`;
  return `${Math.floor(value)} / ${ch.goal}`;
}

/** Historia wszystkich okresów wyzwań z odebranymi nagrodami. */
function ChallengeHistory({ history, currentKeys }: { history: RewardHistoryEntry[]; currentKeys: string[] }) {
  const groups = new Map<string, RewardHistoryEntry[]>();
  for (const e of history) {
    if (e.kind !== "challenge") continue;
    const key = e.id.split(":")[0];
    groups.set(key, [...(groups.get(key) ?? []), e]);
  }
  const list = [...groups.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  const name = (k: string) => {
    const [y, p] = k.split("-");
    return p.startsWith("W") ? `Tydzień ${Number(p.slice(1))}, ${y}` : `Sezon ${p.slice(1)}, ${y}`;
  };
  return (
    <section className="rounded-lg border border-border/60 p-3 space-y-2" aria-label="Historia wyzwań">
      <h4 className="font-display text-lg">📚 Historia wyzwań</h4>
      {!list.length ? (
        <p className="text-xs text-muted-foreground">Brak odebranych wyzwań — ukończ pierwsze, by zacząć historię.</p>
      ) : (
        <ul className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {list.map(([key, items]) => {
            const season = key.includes("-S");
            const total = season ? CHALLENGE_POOL.length : 3;
            const full = items.length >= total;
            return (
              <li key={key} className="rounded-md bg-muted/40 p-2 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold">
                    {season ? "🌿" : "📅"} {name(key)}
                    {currentKeys.includes(key) && <span className="text-muted-foreground"> · trwa</span>}
                  </span>
                  <span className={full ? "text-primary font-semibold" : "text-muted-foreground"}>
                    {full ? "✔ Ukończony w całości" : `${items.length}/${total} wyzwań`}
                  </span>
                </div>
                <p className="text-sm">
                  <span className="text-amber-400">+{items.reduce((s, e) => s + e.gold, 0)} 🪙</span> ·{" "}
                  <span className="text-primary">+{items.reduce((s, e) => s + e.xp, 0)} XP</span>
                </p>
                <ul className="text-xs text-muted-foreground">
                  {items.map((e) => (
                    <li key={e.id + e.ts}>
                      {e.icon} {e.title} — +{e.gold} 🪙, +{e.xp} XP ({new Date(e.ts).toLocaleDateString("pl-PL")})
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

interface Props {
  gold: number;
  onSpend: (amount: number, label: string) => void;
  onReward: (gold: number, xp: number, label: string) => void;
}

/** Tygodniowe i sezonowe wyzwania statystyczne z nagrodami. */
export function ChallengesPanel({ gold, onSpend, onReward }: Props) {
  const [history, setHistory] = useState<RewardHistoryEntry[]>([]);
  const [rerollTick, setRerollTick] = useState(0);
  const [perm, setPerm] = useState<string>("default");
  useEffect(() => {
    const h = () => setHistory(loadRewardHistory());
    h();
    if ("Notification" in window) setPerm(Notification.permission);
    window.addEventListener(REWARD_HISTORY_EVENT, h);
    return () => window.removeEventListener(REWARD_HISTORY_EVENT, h);
  }, []);
  const [tab, setTab] = useState<ChallengeScope>("week");
  const [events, setEvents] = useState<GameEvent[] | null>(null);
  const [claimed, setClaimed] = useState<string[]>([]);
  const [now, setNow] = useState(() => Date.now());

  const refresh = useCallback(() => setEvents(loadEvents()), []);

  useEffect(() => {
    refresh();
    setClaimed(loadClaimedChallenges());
    const onClaims = () => {
      setClaimed(loadClaimedChallenges());
      setRerollTick((n) => n + 1);
    };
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
    return challengesFor(period, loadRerolls()).map((ch) => ({
      ch,
      value: progressOf(ch, m),
      done: isComplete(ch, m),
      claimed: claimedSet.has(ch.uid),
    }));
  }, [events, period, claimedSet, rerollTick]);

  const ready = rows.filter((r) => r.done && !r.claimed);
  const rerollUsed = !!loadRerolls()[period.key] || rerollTick < 0;
  const options = rerollOptions(period, rows.map((r) => r.ch));
  const canReroll = tab === "week" && !rerollUsed && options.length > 0;

  const reroll = (ch: ActiveChallenge) => {
    if (!canReroll || gold < REROLL_COST) return;
    const to = options[Math.floor(Math.random() * options.length)];
    onSpend(REROLL_COST, `🔀 Zmiana wyzwania: ${ch.def.title} → ${to.title}`);
    rerollChallenge(period, ch.def.id, to.id);
  };

  const summary = periods.map((p) => {
    const items = history.filter((e) => e.kind === "challenge" && e.id.startsWith(`${p.key}:`));
    return {
      p,
      items,
      gold: items.reduce((s2, e) => s2 + e.gold, 0),
      xp: items.reduce((s2, e) => s2 + e.xp, 0),
      total: challengesFor(p).length,
    };
  });

  const askPerm = async () => {
    if (!("Notification" in window)) return;
    setPerm(await Notification.requestPermission());
  };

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
                {!isClaimed && !done && canReroll && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={gold < REROLL_COST}
                    onClick={() => reroll(ch)}
                    title="Zamień na inne losowe wyzwanie (raz w tygodniu)"
                  >
                    🔀 {REROLL_COST} 🪙
                  </Button>
                )}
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

      <section className="rounded-lg border border-border/60 p-3 space-y-2" aria-label="Podsumowanie nagród z wyzwań">
        <h4 className="font-display text-lg">🏆 Podsumowanie nagród</h4>
        <div className="grid gap-2 sm:grid-cols-2">
          {summary.map(({ p, items, gold: g, xp, total }) => (
            <div key={p.key} className="rounded-md bg-muted/40 p-2 space-y-1">
              <p className="text-xs font-semibold">
                {p.scope === "week" ? "Tydzień" : "Sezon"}: {items.length}/{total} odebranych
              </p>
              <p className="text-sm">
                <span className="text-amber-400">+{g} 🪙</span> · <span className="text-primary">+{xp} XP</span>
              </p>
              {items.length ? (
                <ul className="text-xs text-muted-foreground space-y-0.5">
                  {items.map((e) => (
                    <li key={e.id + e.ts}>
                      {e.icon} {e.title} — {new Date(e.ts).toLocaleDateString("pl-PL")}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-muted-foreground">Jeszcze nic nie odebrano.</p>
              )}
            </div>
          ))}
        </div>
      </section>

      <ChallengeHistory history={history} currentKeys={periods.map((p) => p.key)} />

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-muted-foreground">🔔 Przypomnienia 1 dzień i 1 h przed końcem są włączone.</span>
        {perm !== "granted" && perm !== "denied" && (
          <Button size="sm" variant="outline" onClick={askPerm}>
            Włącz też powiadomienia systemowe
          </Button>
        )}
      </div>

      <p className="text-[11px] text-muted-foreground">
        Jedno tygodniowe wyzwanie możesz raz zamienić za {REROLL_COST} 🪙.
        Wyzwania tygodniowe rotują co poniedziałek, sezonowe co 4 tygodnie. Postęp liczony jest z Twoich
        lokalnych statystyk.
      </p>
    </Card>
  );
}
