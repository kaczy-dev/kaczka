import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  loadEvents,
  summarizeByDay,
  formatDuration,
  clearEvents,
  type GameEvent,
} from "@/game/events";

const WEEK_DAY = ["Nd", "Pn", "Wt", "Śr", "Cz", "Pt", "Sb"];

function label(day: string): string {
  const d = new Date(day + "T12:00:00");
  const today = new Date();
  const diff = Math.round((+new Date(today.toDateString()) - +new Date(d.toDateString())) / 86_400_000);
  if (diff === 0) return "Dziś";
  if (diff === 1) return "Wczoraj";
  return `${WEEK_DAY[d.getDay()]} ${d.getDate()}.${d.getMonth() + 1}`;
}

/** Podsumowanie wyników z ostatnich dni: odrodzenia, legendarne dropy i czas gry. */
export function EventsSummary() {
  const [events, setEvents] = useState<GameEvent[]>([]);
  const [days, setDays] = useState(7);

  useEffect(() => {
    const refresh = () => setEvents(loadEvents());
    refresh();
    window.addEventListener("kaczygang:events", refresh);
    return () => window.removeEventListener("kaczygang:events", refresh);
  }, []);

  const rows = summarizeByDay(events, days);
  const total = rows.reduce(
    (a, r) => ({
      prestiges: a.prestiges + r.prestiges,
      legendaries: a.legendaries + r.legendaries,
      seconds: a.seconds + r.seconds,
    }),
    { prestiges: 0, legendaries: 0, seconds: 0 },
  );
  const maxSec = Math.max(60, ...rows.map((r) => r.seconds));
  const active = rows.filter((r) => r.seconds > 0 || r.prestiges > 0 || r.legendaries > 0).length;

  return (
    <Card className="p-3 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h3 className="font-display text-lg tracking-wide">📈 Twoje ostatnie dni</h3>
        <div className="flex gap-1" role="group" aria-label="Zakres podsumowania">
          {[7, 14, 30].map((d) => (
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

      <div className="grid grid-cols-3 gap-2 text-center text-xs">
        <div className="rounded-md border border-border/60 p-2">
          <div className="text-muted-foreground">Odrodzenia</div>
          <div className="font-display text-base text-primary tabular-nums">{total.prestiges}</div>
        </div>
        <div className="rounded-md border border-border/60 p-2">
          <div className="text-muted-foreground">Legendarne</div>
          <div className="font-display text-base text-duck tabular-nums">{total.legendaries}</div>
        </div>
        <div className="rounded-md border border-border/60 p-2">
          <div className="text-muted-foreground">Czas gry</div>
          <div className="font-display text-base text-gold tabular-nums">{formatDuration(total.seconds)}</div>
        </div>
      </div>

      {active === 0 ? (
        <p className="text-sm text-muted-foreground py-3 text-center">
          Brak zdarzeń — zagraj chwilę, odrodź się lub znajdź legendarny przedmiot.
        </p>
      ) : (
        <div className="overflow-hidden rounded-md border border-border/60">
          <table className="w-full text-sm">
            <caption className="sr-only">Podsumowanie zdarzeń z ostatnich {days} dni</caption>
            <thead>
              <tr className="bg-secondary/60 text-xs uppercase tracking-wide">
                <th scope="col" className="text-left px-2 py-1.5">Dzień</th>
                <th scope="col" className="text-left px-2 py-1.5">Czas gry</th>
                <th scope="col" className="text-right px-2 py-1.5">🥚</th>
                <th scope="col" className="text-right px-2 py-1.5">🦆</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.day} className="border-t border-border/40">
                  <td className="px-2 py-1.5 whitespace-nowrap">{label(r.day)}</td>
                  <td className="px-2 py-1.5">
                    <div className="flex items-center gap-2">
                      <span className="h-1.5 rounded-full bg-gradient-to-r from-moss to-gold min-w-[2px]"
                        style={{ width: `${Math.round((r.seconds / maxSec) * 100)}%` }}
                        aria-hidden
                      />
                      <span className="tabular-nums text-xs text-muted-foreground">
                        {r.seconds > 0 ? formatDuration(r.seconds) : "—"}
                      </span>
                    </div>
                  </td>
                  <td className="px-2 py-1.5 text-right tabular-nums">
                    {r.prestiges > 0 ? (
                      <span title={`Najwyższy poziom odrodzenia: ${r.bestPrestigeLevel}`}>
                        {r.prestiges} <span className="text-muted-foreground text-[11px]">(lvl {r.bestPrestigeLevel})</span>
                      </span>
                    ) : "—"}
                  </td>
                  <td className="px-2 py-1.5 text-right tabular-nums text-duck">
                    {r.legendaries > 0 ? r.legendaries : <span className="text-muted-foreground">—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] text-muted-foreground">
          Zdarzenia zapisujemy tylko w tej przeglądarce (30 dni historii).
        </p>
        <Button size="sm" variant="outline" className="text-xs shrink-0" onClick={() => clearEvents()}>
          Wyczyść
        </Button>
      </div>
    </Card>
  );
}
