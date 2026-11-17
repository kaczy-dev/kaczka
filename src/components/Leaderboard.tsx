import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  fetchLeaderboard,
  fetchGlobalRoundsRank,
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
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { AVATARS, fetchMyProfile, updateMyProfile, type Profile } from "@/game/profile";

interface Props {
  state: GameState;
  clickDmg: number;
  dps: number;
  onReward: (gold: number, xp: number, label: string) => void;
}

const MEDALS = ["🥇", "🥈", "🥉"];
const CATEGORIES: RankCategory[] = ["level", "dps", "prestige", "rounds"];

/** Globalna tabela wyników — najwyższy poziom i DPS, z filtrem tygodniowym. */
export function Leaderboard({ state, clickDmg, dps, onReward }: Props) {
  const [category, setCategory] = useState<RankCategory>("level");
  const [lastWeek, setLastWeek] = useState<Record<RankCategory, number>>({ level: 0, dps: 0, prestige: 0, rounds: 0 });
  const [claimed, setClaimed] = useState<string[]>([]);
  const [range, setRange] = useState<RangeFilter>("week");
  const [rows, setRows] = useState<LeaderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nick, setNickState] = useState("");
  const [sending, setSending] = useState(false);
  const cid = typeof window === "undefined" ? "" : getClientId();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [nickDraft, setNickDraft] = useState("");
  const isMe = (r: LeaderRow) => r.client_id === cid || (!!profile && r.user_id === profile.user_id);

  // Profil zalogowanego gracza (nick + awatar w rankingu).
  useEffect(() => {
    const loadProfile = () => {
      fetchMyProfile()
        .then((p) => { setProfile(p); setNickDraft(p?.nick ?? ""); })
        .catch(() => setProfile(null));
    };
    loadProfile();
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") loadProfile();
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  async function saveProfile(patch: { nick?: string; avatar?: string }) {
    if (patch.nick !== undefined && !isValidNick(patch.nick)) {
      toast.error("Nick musi mieć 2–20 znaków");
      return;
    }
    try {
      const p = await updateMyProfile(patch);
      setProfile(p);
      setNickDraft(p.nick);
      toast.success("Zapisano profil");
    } catch {
      toast.error("Nie udało się zapisać profilu");
    }
  }

  useEffect(() => { setNickState(getNick()); setClaimed(loadClaimedPrizes()); }, []);

  // Miejsca gracza w zeszłym tygodniu — podstawa do odebrania nagród.
  useEffect(() => {
    const me = getClientId();
    const uid = profile?.user_id ?? null;
    void Promise.all(
      CATEGORIES.map(async (c) => {
        try {
          const list = await fetchLeaderboard("lastWeek", 25, c);
          return [c, list.findIndex((r) => r.client_id === me || (!!uid && r.user_id === uid)) + 1] as const;
        } catch {
          return [c, 0] as const;
        }
      }),
    ).then((res) => setLastWeek(Object.fromEntries(res) as Record<RankCategory, number>));
  }, [profile?.user_id]);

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
    const useNick = profile?.nick ?? nick;
    if (!isValidNick(useNick)) {
      toast.error("Nick musi mieć 2–20 znaków");
      return;
    }
    setSending(true);
    try {
      if (!profile) persistNick(nick);
      await submitScore({
        nick: useNick,
        level: state.level,
        dps,
        clickDmg,
        prestige: state.prestige.points,
        roundsWon: state.totals.roundsWon,
        userId: profile?.user_id ?? null,
        avatar: profile?.avatar ?? null,
      });
      toast.success(`Wynik zgłoszony: poziom ${state.level}, ${Math.round(dps)} DPS`);
      await load(range, category);
    } catch {
      toast.error("Nie udało się zgłosić wyniku");
    } finally {
      setSending(false);
    }
  }

  const myRank = rows.findIndex(isMe);
  const [globalRank, setGlobalRank] = useState<{ rank: number; total: number; roundsWon: number } | null>(null);
  useEffect(() => {
    if (!profile?.user_id || category !== "rounds") { setGlobalRank(null); return; }
    let alive = true;
    fetchGlobalRoundsRank(profile.user_id).then((r) => alive && setGlobalRank(r)).catch(() => alive && setGlobalRank(null));
    return () => { alive = false; };
  }, [profile?.user_id, category, rows]);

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
        {CATEGORIES.map((c) => (
          <Button key={c} size="sm" className="text-xs flex-1 px-1" variant={category === c ? "default" : "outline"} aria-pressed={category === c} onClick={() => setCategory(c)}>
            {CATEGORY_LABEL[c]}
          </Button>
        ))}
      </div>

      <section className="rounded-md border border-border/60 p-2 space-y-2" aria-label="Nagrody za miejsce">
        <h4 className="font-display text-base">🏆 Wygrane za zeszły tydzień</h4>
        <ul className="space-y-1">
          {CATEGORIES.map((c) => {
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

      {profile ? (
        <section className="rounded-md border border-primary/40 p-2 space-y-2" aria-label="Twój profil">
          <div className="flex items-center gap-2">
            <span className="text-3xl" aria-hidden>{profile.avatar}</span>
            <div className="flex-1 min-w-0">
              <div className="font-display text-base truncate">{profile.nick} <span className="text-primary text-xs">✔ konto</span></div>
              <div className="text-[11px] text-muted-foreground">Twoje wyniki w rankingu są przypisane do konta Google.</div>
            </div>
          </div>
          <div className="flex gap-2 lefty-swap">
            <Input value={nickDraft} onChange={(e) => setNickDraft(e.target.value.slice(0, 20))} aria-label="Nick w profilu" maxLength={20} className="h-9 text-sm" />
            <Button variant="secondary" className="shrink-0" onClick={() => void saveProfile({ nick: nickDraft })} disabled={nickDraft.trim() === profile.nick}>Zapisz nick</Button>
          </div>
          <div className="flex flex-wrap gap-1" role="group" aria-label="Wybierz awatar">
            {AVATARS.map((a) => (
              <button key={a} type="button" className="a11y-preset-chip text-lg" data-active={profile.avatar === a} aria-pressed={profile.avatar === a} aria-label={`Awatar ${a}`} onClick={() => void saveProfile({ avatar: a })}>{a}</button>
            ))}
          </div>
          <Button className="w-full font-display tracking-wide" onClick={handleSubmit} disabled={sending}>
            {sending ? "Wysyłam…" : "Zgłoś wynik"}
          </Button>
        </section>
      ) : (
        <>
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
          <Button
            variant="outline"
            size="sm"
            className="w-full text-xs"
            onClick={async () => {
              const res = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
              if (res.error) toast.error("Nie udało się zalogować", { description: res.error.message });
            }}
          >
            Zaloguj się przez Google — własny nick, awatar i zweryfikowane wyniki
          </Button>
        </>
      )}
      <p className="text-[11px] text-muted-foreground">
        Zgłaszasz: poziom <strong className="text-gold">{state.level}</strong>, DPS{" "}
        <strong className="text-gold tabular-nums">{Math.round(dps)}</strong>, klik{" "}
        <strong className="tabular-nums">{Math.round(clickDmg)}</strong>, wygrane rundy{" "}
        <strong className="text-gold tabular-nums">{state.totals.roundsWon}</strong>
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
                <th scope="col" className="text-right px-2 py-1.5" title="Wygrane rundy">🏆</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr
                  key={r.client_id + r.created_at}
                  className={`border-t border-border/40 ${isMe(r) ? "bg-primary/10 font-medium" : ""}`}
                >
                  <td className="px-2 py-1.5 tabular-nums">{MEDALS[i] ?? i + 1}</td>
                  <td className="px-2 py-1.5 truncate max-w-[10rem]">
                    <span aria-hidden className="mr-1">{r.avatar ?? "🦆"}</span>
                    {r.nick}
                    {r.user_id && <span className="ml-1 text-primary text-[11px]" title="Gracz z kontem">✔</span>}
                    {r.prestige > 0 && <span className="ml-1 text-gold text-xs">✨{r.prestige}</span>}
                    {isMe(r) && <span className="ml-1 text-primary text-[11px]">(Ty)</span>}
                  </td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{r.level}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{r.dps}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{r.prestige}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{r.rounds_won}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {category === "rounds" && (
        <div className="rounded-md border border-primary/40 bg-primary/10 p-2 text-sm" role="status">
          {!profile ? (
            <>🔐 Ranking wygranych rund jest tylko dla graczy z kontem Google. Zaloguj się i zgłoś wynik, żeby dostać globalne miejsce.</>
          ) : globalRank ? (
            <>🌍 Globalne miejsce: <strong className="text-gold font-display text-base">#{globalRank.rank}</strong> z {globalRank.total} graczy · {globalRank.roundsWon} 🏆 wygranych rund</>
          ) : (
            <>🌍 Zgłoś wynik, żeby zająć globalne miejsce w rankingu wygranych rund.</>
          )}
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
