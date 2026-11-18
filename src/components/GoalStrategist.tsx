import { useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ZONES } from "@/game/data";
import { ACHIEVEMENTS } from "@/game/achievements";
import { STATS_ACHIEVEMENTS } from "@/game/statsAchievements";
import { loadEvents } from "@/game/events";
import type { GameState } from "@/game/useGameState";
import { saveStrategy } from "@/game/strategyStore";

const GOALS = [
  { id: "boss", label: "👑 Bossowie i rundy" },
  { id: "level", label: "⬆️ Szybki poziom" },
  { id: "gold", label: "🪙 Złoto i ekwipunek" },
  { id: "legendary", label: "🌟 Legendarne dropy" },
  { id: "prestige", label: "🥚 Odrodzenia" },
  { id: "rank", label: "🏆 Ranking" },
  { id: "idle", label: "💤 Gra offline" },
] as const;

function readStatsAch(): string[] {
  try { const v = JSON.parse(localStorage.getItem("kaczygang.statsAch.v1") ?? "[]"); return Array.isArray(v) ? v : []; } catch { return []; }
}

/** Gracz wybiera cel, a AI układa strategię z jego statystyk, osiągnięć i dziennika zdarzeń. */
export function GoalStrategist({ state, dps, clickDmg }: { state: GameState; dps: number; clickDmg: number }) {
  const [goal, setGoal] = useState<(typeof GOALS)[number]["id"] | null>(null);
  const [note, setNote] = useState("");
  const [plan, setPlan] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  async function ask() {
    if (!goal) { setError("Najpierw wybierz cel."); return; }
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    setLoading(true); setError(null); setPlan("");
    const since = Date.now() - 14 * 86_400_000;
    const ev = loadEvents().filter((e) => e.ts >= since);
    const sessions = ev.filter((e) => e.type === "session_length");
    const statsAch = readStatsAch();
    const unlockedTitles = [
      ...ACHIEVEMENTS.filter((a) => state.achievements.includes(a.id)).map((a) => a.title),
      ...STATS_ACHIEVEMENTS.filter((a) => statsAch.includes(a.id)).map((a) => a.title),
    ];
    const last = ev.length ? new Date(Math.max(...ev.map((e) => e.ts))).toLocaleDateString("pl-PL") : null;
    try {
      const res = await fetch("/api/strategy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: ac.signal,
        body: JSON.stringify({
          goal,
          note: note.trim() || undefined,
          stats: {
            poziom: state.level, zloto: Math.round(state.gold), dps: Math.round(dps), obrazeniaKlik: Math.round(clickDmg),
            sila: state.stats.strength, zrecznosc: state.stats.dexterity, witalnosc: state.stats.vitality,
            wolnePunkty: state.unspentPoints, odrodzenia: state.prestige.resets, punktyPrestizu: state.prestige.points,
            wygraneRundy: state.totals.roundsWon, zabojstwa: state.totals.kills, bossowie: state.totals.bossKills,
            legendarneLacznie: state.totals.legendaryDrops, godzinyGry: Math.round(state.totals.playSeconds / 360) / 10,
            strefa: ZONES[state.zoneId]?.name ?? "",
            ekwipunek: Object.values(state.equipped).filter(Boolean).map((i) => `${i!.name} +${i!.level}`).join(", ").slice(0, 120) || "brak",
          },
          achievements: {
            unlocked: unlockedTitles.length,
            total: ACHIEVEMENTS.length + STATS_ACHIEVEMENTS.length,
            recent: unlockedTitles.slice(-10).map((t) => t.slice(0, 80)),
          },
          events: {
            days: 14,
            playMinutes: Math.round(sessions.reduce((s, e) => s + e.value, 0) / 60),
            sessions: sessions.length,
            legendaryDrops: ev.filter((e) => e.type === "drop_legendary").length,
            prestiges: ev.filter((e) => e.type === "prestige").length,
            lastActive: last,
          },
        }),
      });
      if (!res.ok || !res.body) {
        const body = await res.json().catch(() => null);
        setError(body?.error ?? (res.status === 429 ? "Za dużo pytań naraz — spróbuj za chwilę." : res.status === 402 ? "Skończyły się środki na porady AI." : "Strateg nie odpowiedział. Spróbuj ponownie."));
        return;
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let text = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        text += dec.decode(value, { stream: true });
        setPlan(text);
      }
      if (!text.trim()) setError("Strateg nie przygotował planu. Spróbuj ponownie.");
      else saveStrategy({ goal: GOALS.find((g) => g.id === goal)?.label ?? "Strategia", plan: text.trim(), ts: Date.now(), done: [] });
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError("Brak połączenia ze strategiem.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="p-3 space-y-2 border-primary/30">
      <h3 className="font-display text-base">🗺️ Strateg gangu (AI)</h3>
      <p className="text-xs text-muted-foreground">Wybierz cel — strateg przejrzy Twoje statystyki, osiągnięcia i dziennik z 14 dni i ułoży plan.</p>
      <div className="flex flex-wrap gap-1" role="radiogroup" aria-label="Cel rozgrywki">
        {GOALS.map((g) => (
          <button key={g.id} type="button" role="radio" aria-checked={goal === g.id} onClick={() => setGoal(g.id)}
            className={`a11y-preset-chip text-[11px] ${goal === g.id ? "ring-2 ring-primary bg-primary/20" : ""}`}>
            {g.label}
          </button>
        ))}
      </div>
      <input value={note} onChange={(e) => setNote(e.target.value.slice(0, 300))} placeholder="Opcjonalnie: np. gram 15 min dziennie"
        aria-label="Dodatkowa uwaga do strategii" className="w-full rounded bg-muted/40 px-2 py-1 text-sm" />
      <div className="flex gap-2">
        <Button className="flex-1 font-display tracking-wide" onClick={() => void ask()} disabled={loading || !goal}>
          {loading ? "Strateg planuje…" : "Przygotuj strategię"}
        </Button>
        {loading && <Button variant="outline" onClick={() => abortRef.current?.abort()}>Stop</Button>}
      </div>
      {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
      {plan && <div className="rounded-md border border-border/60 bg-secondary/40 p-2 text-sm whitespace-pre-wrap" aria-live="polite">{plan}</div>}
      {plan && !loading && <p className="text-xs text-muted-foreground">📌 Plan jest teraz widoczny na ekranie walki.</p>}
    </Card>
  );
}
