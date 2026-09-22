import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { loadEvents, summarizeByDay, formatDuration, type GameEvent } from "@/game/events";

const RANGES = [7, 14, 30] as const;

function shortDay(day: string): string {
  const d = new Date(day + "T12:00:00");
  return `${d.getDate()}.${d.getMonth() + 1}`;
}

/** Wykresy trendów: czas gry (słupki) i legendarne dropy (linia) dla 7/14/30 dni. */
export function EventsCharts() {
  const [events, setEvents] = useState<GameEvent[]>([]);
  const [days, setDays] = useState<number>(7);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const refresh = () => setEvents(loadEvents());
    refresh();
    window.addEventListener("kaczygang:events", refresh);
    return () => window.removeEventListener("kaczygang:events", refresh);
  }, []);

  const data = useMemo(() => {
    const rows = summarizeByDay(events, days).slice().reverse();
    return rows.map((r) => ({
      day: shortDay(r.day),
      minutes: Math.round((r.seconds / 60) * 10) / 10,
      seconds: r.seconds,
      legendaries: r.legendaries,
    }));
  }, [events, days]);

  const hasData = data.some((d) => d.seconds > 0 || d.legendaries > 0);
  const totalMin = data.reduce((s, d) => s + d.seconds, 0);
  const totalLeg = data.reduce((s, d) => s + d.legendaries, 0);
  const avgMin = data.length ? totalMin / data.length : 0;

  const axis = {
    stroke: "currentColor",
    tick: { fontSize: 11, fill: "currentColor" },
    className: "text-muted-foreground",
  } as const;

  return (
    <Card className="stats-charts-panel p-3 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h3 className="font-display text-lg tracking-wide">📊 Centrum analityki 2D</h3>
            <p className="text-xs text-muted-foreground">Czas gry i legendarne dropy dzień po dniu</p>
          </div>
        <div className="flex gap-1" role="group" aria-label="Zakres wykresów">
          {RANGES.map((d) => (
            <Button
              key={d}
              size="sm"
              variant={days === d ? "default" : "outline"}
              aria-pressed={days === d}
              className="text-xs"
              onClick={() => setDays(d)}
            >
              {d} dni
            </Button>
          ))}
        </div>
      </div>

      {!hasData ? (
        <p className="text-sm text-muted-foreground py-4 text-center">
          Brak danych do wykresów — zagraj chwilę, żeby zobaczyć trendy.
        </p>
      ) : (
        <div className="space-y-4">
          <section aria-label="Czas gry na przestrzeni dni" className="space-y-1">
            <div className="flex items-baseline justify-between text-xs">
              <span className="text-muted-foreground">Czas gry (minuty / dzień)</span>
              <span className="tabular-nums text-gold">
                łącznie {formatDuration(totalMin)} · średnio {formatDuration(avgMin)}
              </span>
            </div>
            <div className="h-40">
              {mounted && (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-border" vertical={false} />
                    <XAxis dataKey="day" interval="preserveStartEnd" {...axis} />
                    <YAxis allowDecimals={false} {...axis} />
                    <Tooltip
                      contentStyle={{
                        background: "var(--card)",
                        border: "1px solid var(--border)",
                        borderRadius: 8,
                        fontSize: 12,
                        color: "var(--foreground)",
                      }}
                      formatter={(v: number) => [formatDuration(v * 60), "Czas gry"]}
                      labelFormatter={(l) => `Dzień ${l}`}
                    />
                    <Bar dataKey="minutes" fill="var(--gold)" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </section>

          <section aria-label="Legendarne dropy na przestrzeni dni" className="space-y-1">
            <div className="flex items-baseline justify-between text-xs">
              <span className="text-muted-foreground">Legendarne dropy / dzień</span>
              <span className="tabular-nums text-duck">łącznie {totalLeg}</span>
            </div>
            <div className="h-36">
              {mounted && (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-border" vertical={false} />
                    <XAxis dataKey="day" interval="preserveStartEnd" {...axis} />
                    <YAxis allowDecimals={false} {...axis} />
                    <Tooltip
                      contentStyle={{
                        background: "var(--card)",
                        border: "1px solid var(--border)",
                        borderRadius: 8,
                        fontSize: 12,
                        color: "var(--foreground)",
                      }}
                      formatter={(v: number) => [v, "Legendarne"]}
                      labelFormatter={(l) => `Dzień ${l}`}
                    />
                    <Line
                      type="monotone"
                      dataKey="legendaries"
                      stroke="var(--duck)"
                      strokeWidth={2.5}
                      dot={{ r: 3, fill: "var(--duck)" }}
                      activeDot={{ r: 5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </section>

          <table className="sr-only">
            <caption>Dane wykresów z ostatnich {days} dni</caption>
            <thead>
              <tr>
                <th scope="col">Dzień</th>
                <th scope="col">Czas gry</th>
                <th scope="col">Legendarne</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.day}>
                  <td>{d.day}</td>
                  <td>{formatDuration(d.seconds)}</td>
                  <td>{d.legendaries}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
