import { useCallback, useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { dayKey } from "@/game/events";
import {
  loadRewardHistory,
  REWARD_HISTORY_EVENT,
  type RewardHistoryEntry,
  type RewardKind,
} from "@/game/rewardHistory";

type Filter = "all" | RewardKind;

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "Wszystko" },
  { id: "achievement", label: "🏅 Osiągnięcia" },
  { id: "challenge", label: "🎯 Wyzwania" },
];

function dayLabel(key: string): string {
  const today = dayKey(Date.now());
  const yesterday = dayKey(Date.now() - 86_400_000);
  if (key === today) return "Dzisiaj";
  if (key === yesterday) return "Wczoraj";
  return new Date(key + "T12:00:00").toLocaleDateString("pl-PL", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Historia odblokowanych osiągnięć i odebranych nagród, grupowana po dniach. */
export function RewardHistory() {
  const [entries, setEntries] = useState<RewardHistoryEntry[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [openDays, setOpenDays] = useState<Set<string>>(new Set());

  const refresh = useCallback(() => setEntries(loadRewardHistory()), []);

  useEffect(() => {
    refresh();
    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key.startsWith("kaczygang.")) refresh();
    };
    window.addEventListener(REWARD_HISTORY_EVENT, refresh);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(REWARD_HISTORY_EVENT, refresh);
      window.removeEventListener("storage", onStorage);
    };
  }, [refresh]);

  const filtered = useMemo(
    () => (filter === "all" ? entries : entries.filter((e) => e.kind === filter)),
    [entries, filter],
  );

  const days = useMemo(() => {
    const map = new Map<string, RewardHistoryEntry[]>();
    for (const e of filtered) {
      const k = dayKey(e.ts);
      const arr = map.get(k) ?? [];
      arr.push(e);
      map.set(k, arr);
    }
    return [...map.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [filtered]);

  // Pierwszy (najnowszy) dzień domyślnie rozwinięty.
  useEffect(() => {
    if (days.length > 0 && openDays.size === 0) {
      setOpenDays(new Set([days[0][0]]));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days.length]);

  const totals = useMemo(
    () =>
      filtered.reduce(
        (acc, e) => ({ gold: acc.gold + e.gold, xp: acc.xp + e.xp }),
        { gold: 0, xp: 0 },
      ),
    [filtered],
  );

  const toggleDay = (k: string) =>
    setOpenDays((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });

  return (
    <Card className="p-3 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h3 className="font-display text-lg tracking-wide">📜 Historia nagród</h3>
        <div className="flex gap-1" role="group" aria-label="Filtr historii nagród">
          {FILTERS.map((f) => (
            <Button
              key={f.id}
              size="sm"
              variant={filter === f.id ? "default" : "outline"}
              className="text-xs"
              onClick={() => setFilter(f.id)}
            >
              {f.label}
            </Button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Brak odebranych nagród. Ukończ osiągnięcie lub wyzwanie i kliknij „Odbierz”, a wpis
          pojawi się tutaj — także po ponownym uruchomieniu gry.
        </p>
      ) : (
        <>
          <p className="text-xs text-muted-foreground tabular-nums">
            Łącznie: {filtered.length} nagród · {totals.gold}🪙 · {totals.xp}xp
          </p>
          <ul className="space-y-2">
            {days.map(([day, list]) => {
              const open = openDays.has(day);
              const dayGold = list.reduce((s, e) => s + e.gold, 0);
              const dayXp = list.reduce((s, e) => s + e.xp, 0);
              return (
                <li key={day} className="rounded-md border border-border/60 overflow-hidden">
                  <button
                    type="button"
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-2 text-left hover:bg-secondary/40 transition-colors"
                    aria-expanded={open}
                    onClick={() => toggleDay(day)}
                  >
                    <span className="text-sm font-medium">
                      <span aria-hidden className="mr-1.5 inline-block w-4 text-center">
                        {open ? "▾" : "▸"}
                      </span>
                      {dayLabel(day)}
                    </span>
                    <span className="text-[11px] text-muted-foreground tabular-nums shrink-0">
                      {list.length}× · {dayGold}🪙 · {dayXp}xp
                    </span>
                  </button>
                  {open && (
                    <ul className="border-t border-border/60 divide-y divide-border/40">
                      {list.map((e, i) => (
                        <li
                          key={`${e.id}-${e.ts}-${i}`}
                          className="flex items-center gap-2 px-2.5 py-1.5"
                        >
                          <span className="text-base leading-none" aria-hidden>
                            {e.icon}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="text-sm truncate">{e.title}</div>
                            <div className="text-[11px] text-muted-foreground">
                              {new Date(e.ts).toLocaleTimeString("pl-PL", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}{" "}
                              · {e.kind === "achievement" ? "Osiągnięcie" : "Wyzwanie"}
                            </div>
                          </div>
                          <span className="text-[11px] tabular-nums shrink-0">
                            +{e.gold}🪙 +{e.xp}xp
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Card>
  );
}
