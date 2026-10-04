import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  fetchLeaderboard,
  submitScore,
  getNick,
  setNick as persistNick,
  getClientId,
  isValidNick,
  weekStart,
  type LeaderRow,
  type RankCategory,
  CATEGORY_LABEL,
  PLACE_PRIZES,
  prizeFor,
  loadClaimedPrizes,
  saveClaimedPrize,
  type RangeFilter,
} from "@/game/leaderboard";
import type { GameState } from "@/game/useGameState";

interface Props {
  state: GameState;
  clickDmg: number;
  dps: number;
  onReward: (gold: number, xp: number, label: string) => void;
}

const MEDALS = ["🥇", "🥈", "🥉"];

/** Globalna tabela wyników — najwyższy poziom i DPS, z filtrem tygodniowym. */
export function Leaderboard({ state, clickDmg, dps, onReward }: Props) {
  const [category, setCategory] = useState<RankCategory>("level");
  const [lastWeek, setLastWeek] = useState<Record<RankCategory, number>>({ level: 0, dps: 0, prestige: 0 });
  const [claimed, setClaimed] = useState<string[]>([]);
  const [range, setRange] = useState<RangeFilter>("week");
  const [rows, setRows] = useState<LeaderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nick, setNickState] = useState("");
  const [sending, setSending] = useState(false);
  const cid = typeof window === "undefined" ? "" : getClientId();

  useEffect(() => { setNickState(getNick()); setClaimed(loadClaimedPrizes()); }, []);

  // Miejsca gracza w zeszłym tygodniu — podstawa do odebrania nagród.
  useEffect(() => {
    const me = getClientId();
    void Promise.all(
      (["level", "dps", "prestige"] as RankCategory[]).map(async (c) => {
        try {
          const list = await fetchLeaderboard("lastWeek", 25, c);
          return [c, list.findIndex((r) => r.client_id === me) + 1] as const;
        } catch {
          return [c, 0] as const;
        }
      }),
    ).then((res) => setLastWeek(Object.fromEntries(res) as Record<RankCategory, number>));
  }, []);

  const prevWeekKey = new Date(weekStart().getTime() - 7 * 86_400_000).toISOString().slice(0, 10);
  const claimPrize = (c: RankCategory) => {
    const prize = prizeFor(lastWeek[c]);
    const key = `${prevWeekKey}:${c}`;
    if (!prize || claimed.includes(key)) return;
    saveClaimedPrize(key);
    setClaimed((x) => [...x, key]);
    onReward(prize.gold, prize.xp, `${prize.label} w rankingu ${CATEGORY_LABEL[c]}!`);
  };

  const load = useCallback(async (r: RangeFilter, c: RankCategory) => {
    setLoading(true);
    setError(null);
    try {
      setRows(await fetchLeaderboard(r, 50, c));
    } catch {
      setError("Nie udało się pobrać rankingu. Spróbuj ponownie.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(range, category); }, [range, category, load]);

  async function handleSubmit() {
    if (!isValidNick(nick)) {
      toast.error("Nick musi mieć 2–20 znaków");
      return;
    }
    setSending(true);
    try {
      persistNick(nick);
      await submitScore({ nick, level: state.level, dps, clickDmg, prestige: state.prestige.points });
      toast.success(`Wynik zgłoszony: poziom ${state.level}, ${Math.round(dps)} DPS`);
      await load(range, category);
    } catch {
      toast.error("Nie udało się zgłosić wyniku");
    } finally {
      setSending(false);
    }
  }

  const myRank = rows.findIndex((r) => r.client_id === cid);

  return (
    <Card className="p-3 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h3 className="font-display text-lg tracking-wide">🏅 Tabela wyników</h3>
        <div className="flex gap-1" role="group" aria-label="Filtr zakresu rankingu">
          <Button
            size="sm"
            variant={range === "week" ? "default" : "outline"}
            aria-pressed={range === "week"}
            onClick={() => setRange("week")}
            className="text-xs"
          >
            Ten tydzień
          </Button>
          <Button
            size="sm"
            variant={range === "all" ? "default" : "outline"}
            aria-pressed={range === "all"}
            onClick={() => setRange("all")}
            className="text-xs"
          >
            Wszystkie czasy
          </Button>
        </div>
      </div>

      <div className="flex gap-1" role="group" aria-label="Kategoria rankingu">
        {(["level", "dps", "prestige"] as RankCategory[]).map((c) => (
          <Button key={c} size="sm" className="text-xs flex-1" variant={category === c ? "default" : "outline"} aria-pressed={category === c} onClick={() => setCategory(c)}>
            {CATEGORY_LABEL[c]}
          </Button>
        ))}
      </div>

      <section className="rounded-md border border-border/60 p-2 space-y-2" aria-label="Nagrody za miejsce">
        <h4 className="font-display text-base">🏆 Wygrane za zeszły tydzień</h4>
        <ul className="space-y-1">
          {(["level", "dps", "prestige"] as RankCategory[]).map((c) => {
            const place = lastWeek[c];
            const prize = prizeFor(place);
            const done = claimed.includes(`${prevWeekKey}:${c}`);
            return (
              <li key={c} className="flex items-center justify-between gap-2 text-xs">
                <span>
                  <strong>{CATEGORY_LABEL[c]}:</strong>{" "}
                  {place ? `#${place}` : "brak w top 25"}
                  {prize && <span className="text-gold"> · {prize.label}: +{prize.gold} 🪙, +{prize.xp} XP</span>}
                </span>
                {prize && (done ? (
                  <span className="text-primary font-semibold">✔ Odebrane</span>
                ) : (
                  <Button size="sm" className="h-7 text-xs" onClick={() => claimPrize(c)}>Odbierz</Button>
                ))}
              </li>
            );
          })}
        </ul>
        <p className="text-[11px] text-muted-foreground">
          Nagrody: {PLACE_PRIZES.map((p) => `${p.label} ${p.gold} 🪙`).join(" · ")}. Zgłaszaj wynik w tygodniu, by walczyć o miejsce — nagrody odbierasz od poniedziałku.
        </p>
      </section>

      <p className="text-xs text-muted-foreground">
        {range === "week"
          ? `Wyniki zgłoszone od poniedziałku (${weekStart().toLocaleDateString("pl-PL")}).`
          : "Najlepsze wyniki wszystkich kaczek od początku istnienia bagna."}
      </p>

      <div className="flex gap-2 items-center lefty-swap">
        <Input
          value={nick}
          onChange={(e) => setNickState(e.target.value.slice(0, 20))}
          placeholder="Twój nick"
          aria-label="Nick w rankingu"
          maxLength={20}
          className="h-9 text-sm"
        />
        <Button className="font-display tracking-wide shrink-0" onClick={handleSubmit} disabled={sending}>
          {sending ? "Wysyłam…" : "Zgłoś wynik"}
        </Button>
      </div>
      <p className="text-[11px] text-muted-foreground">
        Zgłaszasz: poziom <strong className="text-gold">{state.level}</strong>, DPS{" "}
        <strong className="text-gold tabular-nums">{Math.round(dps)}</strong>, klik{" "}
        <strong className="tabular-nums">{Math.round(clickDmg)}</strong>
        {state.prestige.points > 0 && <> , prestiż <strong className="tabular-nums">{state.prestige.points}</strong></>}
      </p>

      {loading && <p className="text-sm text-muted-foreground py-4 text-center">Ładowanie rankingu…</p>}
      {error && !loading && (
        <div className="text-center py-3 space-y-2">
          <p className="text-sm text-destructive">{error}</p>
          <Button size="sm" variant="outline" onClick={() => void load(range, category)}>Ponów</Button>
        </div>
      )}

      {!loading && !error && rows.length === 0 && (
        <p className="text-sm text-muted-foreground py-4 text-center">
          Brak wyników w tym zakresie — bądź pierwszą kaczką!
        </p>
      )}

      {!loading && !error && rows.length > 0 && (
        <div className="overflow-hidden rounded-md border border-border/60">
          <table className="w-full text-sm">
            <caption className="sr-only">
              Ranking graczy: {range === "week" ? "ten tydzień" : "wszystkie czasy"}
            </caption>
            <thead>
              <tr className="bg-secondary/60 text-xs uppercase tracking-wide">
                <th scope="col" className="text-left px-2 py-1.5 w-10">#</th>
                <th scope="col" className="text-left px-2 py-1.5">Gracz</th>
                <th scope="col" className="text-right px-2 py-1.5">Lvl</th>
                <th scope="col" className="text-right px-2 py-1.5">DPS</th>
                <th scope="col" className="text-right px-2 py-1.5">Prestiż</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr
                  key={r.client_id + r.created_at}
                  className={`border-t border-border/40 ${r.client_id === cid ? "bg-primary/10 font-medium" : ""}`}
                >
                  <td className="px-2 py-1.5 tabular-nums">{MEDALS[i] ?? i + 1}</td>
                  <td className="px-2 py-1.5 truncate max-w-[10rem]">
                    {r.nick}
                    {r.prestige > 0 && <span className="ml-1 text-gold text-xs">✨{r.prestige}</span>}
                    {r.client_id === cid && <span className="ml-1 text-primary text-[11px]">(Ty)</span>}
                  </td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{r.level}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{r.dps}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{r.prestige}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && !error && myRank >= 0 && (
        <p className="text-xs text-muted-foreground">
          Twoje miejsce ({CATEGORY_LABEL[category]}): <strong className="text-gold">#{myRank + 1}</strong> z {rows.length}.
          {range === "week" && prizeFor(myRank + 1) && (
            <> Jeśli utrzymasz je do niedzieli: <strong className="text-gold">{prizeFor(myRank + 1)!.label}</strong> (+{prizeFor(myRank + 1)!.gold} 🪙).</>
          )}
        </p>
      )}
    </Card>
  );
}
