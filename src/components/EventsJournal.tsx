import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { loadEvents, dayKey, formatDuration, type GameEvent, type GameEventType } from "@/game/events";

const TYPE_META: Record<GameEventType, { icon: string; name: string; cls: string }> = {
  prestige: { icon: "🥚", name: "Odrodzenie", cls: "text-primary" },
  drop_legendary: { icon: "🦆", name: "Legendarny drop", cls: "text-duck" },
  session_length: { icon: "⏱", name: "Sesja gry", cls: "text-gold" },
};

const FILTERS: { key: "all" | GameEventType; label: string }[] = [
  { key: "all", label: "Wszystko" },
  { key: "prestige", label: "🥚 Odrodzenia" },
  { key: "drop_legendary", label: "🦆 Legendarne" },
  { key: "session_length", label: "⏱ Sesje" },
];

function dayLabel(day: string): string {
  const d = new Date(day + "T12:00:00");
  const today = dayKey(Date.now());
  const yesterday = dayKey(Date.now() - 86_400_000);
  if (day === today) return "Dziś";
  if (day === yesterday) return "Wczoraj";
  return d.toLocaleDateString("pl-PL", { weekday: "short", day: "numeric", month: "long" });
}

function timeLabel(ts: number): string {
  return new Date(ts).toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" });
}

function detail(e: GameEvent): string {
  if (e.type === "prestige") return `z poziomu ${e.value}`;
  if (e.type === "session_length") return formatDuration(e.value);
  return e.label ?? `iLvl ${e.value}`;
}

/** Rozwijany dziennik zdarzeń: szczegóły prestiży, legendarnych dropów i sesji po dacie. */
export function EventsJournal() {
  const [events, setEvents] = useState<GameEvent[]>([]);
  const [filter, setFilter] = useState<"all" | GameEventType>("all");
  const [open, setOpen] = useState(false);
  const [openDays, setOpenDays] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const refresh = () => setEvents(loadEvents());
    refresh();
    window.addEventListener("kaczygang:events", refresh);
    return () => window.removeEventListener("kaczygang:events", refresh);
  }, []);

  const groups = useMemo(() => {
    const filtered = filter === "all" ? events : events.filter((e) => e.type === filter);
    const map = new Map<string, GameEvent[]>();
    for (const e of [...filtered].sort((a, b) => b.ts - a.ts)) {
      const k = dayKey(e.ts);
      const arr = map.get(k);
      if (arr) arr.push(e);
      else map.set(k, [e]);
    }
    return [...map.entries()];
  }, [events, filter]);

  return (
    <Card className="p-3 space-y-3">
      <button
        type="button"
        className="w-full flex items-center justify-between gap-2 text-left"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <h3 className="font-display text-lg tracking-wide">📜 Dziennik zdarzeń</h3>
        <span className="text-xs text-muted-foreground">
          {events.length} wpisów {open ? "▲" : "▼"}
        </span>
      </button>

      {open && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1" role="group" aria-label="Filtr zdarzeń">
            {FILTERS.map((f) => (
              <Button
                key={f.key}
                size="sm"
                variant={filter === f.key ? "default" : "outline"}
                aria-pressed={filter === f.key}
                className="text-xs"
                onClick={() => setFilter(f.key)}
              >
                {f.label}
              </Button>
            ))}
          </div>

          {groups.length === 0 ? (
            <p className="text-sm text-muted-foreground py-3 text-center">
              Brak zdarzeń w tym filtrze — zagraj chwilę, aby zapełnić dziennik.
            </p>
          ) : (
            <ul className="space-y-2">
              {groups.map(([day, list]) => {
                const dayOpen = openDays[day] ?? day === dayKey(Date.now());
                const secs = list.filter((e) => e.type === "session_length").reduce((s, e) => s + e.value, 0);
                return (
                  <li key={day} className="rounded-md border border-border/60 overflow-hidden">
                    <button
                      type="button"
                      className="w-full flex items-center justify-between gap-2 px-2 py-2 bg-secondary/50 text-left"
                      aria-expanded={dayOpen}
                      onClick={() => setOpenDays((s) => ({ ...s, [day]: !dayOpen }))}
                    >
                      <span className="text-sm font-medium">{dayLabel(day)}</span>
                      <span className="text-[11px] text-muted-foreground tabular-nums">
                        {list.length} zdarz.{secs > 0 ? ` · ${formatDuration(secs)}` : ""} {dayOpen ? "▲" : "▼"}
                      </span>
                    </button>
                    {dayOpen && (
                      <ul className="divide-y divide-border/40">
                        {list.map((e, i) => {
                          const m = TYPE_META[e.type];
                          return (
                            <li key={`${e.ts}-${i}`} className="flex items-center gap-2 px-2 py-1.5 text-sm">
                              <span aria-hidden>{m.icon}</span>
                              <span className={`${m.cls} shrink-0`}>{m.name}</span>
                              <span className="text-muted-foreground truncate">{detail(e)}</span>
                              <span className="ms-auto text-[11px] text-muted-foreground tabular-nums shrink-0">
                                {timeLabel(e.ts)}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </Card>
  );
}
