import { createLazyFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { StadiumPanorama } from "@/components/StadiumPanorama";
import { Card } from "@/components/ui/card";
import { signInWithGoogle } from "@/integrations/supabase/googleAuth";
import { hasPublicSupabaseConfig, supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type Functions = Database["public"]["Functions"];
type ArenaState = Functions["ranked_arena_event_turn"]["Returns"][number];
type Standing = Functions["ranked_arena_standings"]["Returns"][number];

const arenaEvents = [
  {
    name: "Sztorm nad Odrą",
    effect: "Odsłonięty boss otrzyma podwójne obrażenia od kolejnego trafienia.",
    attack: "Atakuj osłabionego bossa · 20 obrażeń",
    theme: "border-[#81bddb] bg-[#193348]",
  },
  {
    name: "Ryk trybun Pogoni",
    effect: "Następne trafienie zada 20 obrażeń.",
    attack: "Atakuj · 20 obrażeń",
    theme: "border-[#da7d9d] bg-[#242846]",
  },
  {
    name: "Ekspres Niebuszewo",
    effect: "Następny atak to dwa uderzenia po 10 obrażeń w ten sam cel.",
    attack: "Atakuj · 2 × 10 obrażeń",
    theme: "border-[#e8bd73] bg-[#48382d]",
  },
] as const;

export const Route = createLazyFileRoute("/ranked")({
  component: RankedArenaPage,
});

function RankedArenaPage() {
  if (hasPublicSupabaseConfig()) return <ConnectedRankedArena />;
  return (
    <main id="main-content" className="mx-auto max-w-2xl space-y-3 px-3 py-4">
      <Button asChild variant="outline" className="min-h-11"><Link to="/">← Wróć do gry</Link></Button>
      <StadiumPanorama hero />
      <p className="text-sm text-muted-foreground">Arena rankingowa jest niedostępna w tym środowisku.</p>
    </main>
  );
}

function ConnectedRankedArena() {
  const [userId, setUserId] = useState<string | null | undefined>();
  const [loginError, setLoginError] = useState(false);
  const [wins, setWins] = useState(0);

  useEffect(() => {
    let active = true;
    let observedAuthEvent = false;
    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      observedAuthEvent = true;
      setUserId(session?.user.id ?? null);
    });
    void supabase.auth.getSession().then(({ data }) => {
      if (active && !observedAuthEvent) setUserId(data.session?.user.id ?? null);
    });
    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  async function signIn() {
    setLoginError(false);
    try {
      const { error } = await signInWithGoogle("/ranked");
      if (error) setLoginError(true);
    } catch {
      setLoginError(true);
    }
  }

  return (
    <main
      id="main-content"
      className="mobile-battle-shell mx-auto min-h-screen max-w-2xl space-y-3 px-3 py-4"
    >
      <Button asChild variant="outline" className="min-h-[44px]">
        <Link to="/">← Wróć do gry</Link>
      </Button>
      <StadiumPanorama hero />
      <p className="text-sm text-muted-foreground">
        Zbierz 1000 pkt i pokonaj bossa. Premie Areny działają według tych samych zasad dla wszystkich. Każde zwycięstwo zapisuje
        serwer.
      </p>
      {userId === undefined ? (
        <p role="status" className="text-sm">
          Sprawdzam logowanie…
        </p>
      ) : userId ? (
        <RankedFight key={userId} userId={userId} onWins={setWins} />
      ) : (
        <div className="space-y-2">
          <Button className="min-h-[44px]" onClick={() => void signIn()}>
            Zaloguj się przez Google
          </Button>
          {loginError && (
            <p role="alert" className="text-sm text-destructive">
              Nie udało się rozpocząć logowania.
            </p>
          )}
        </div>
      )}
      <RankedStandings key={userId ?? "guest"} winsRevision={wins} />
    </main>
  );
}

function RankedFight({ userId, onWins }: { userId: string; onWins: (wins: number) => void }) {
  const [state, setState] = useState<ArenaState | null>(null);
  const [busy, setBusy] = useState(true);
  const [cooldown, setCooldown] = useState(false);
  const [error, setError] = useState(false);
  const requestInFlight = useRef(false);
  const [boostDeadline, setBoostDeadline] = useState(0);
  const [boostSeconds, setBoostSeconds] = useState(0);
  const active = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const turn = useCallback(
    async (expectedAction?: number, activateBoost = false) => {
      if (requestInFlight.current) return;
      requestInFlight.current = true;
      setBusy(true);
      setError(false);
      try {
        const args = { arena_user: userId, expected_action: expectedAction };
        const result = await supabase.rpc("ranked_arena_event_turn", { ...args, activate_boost: activateBoost });
        let next: ArenaState | undefined = result.data?.[0];
        if (result.error?.code === "PGRST202" && !activateBoost) {
          const legacy = await supabase.rpc("ranked_arena_turn", args);
          if (legacy.data?.[0]) next = { ...legacy.data[0], boost_status: "none", boost_wait_ms: 0 };
        }
        if (!next) throw result.error ?? new Error("Missing arena state");
        if (!active.current) return;
        setBoostDeadline(next.boost_status === "pending" ? performance.now() + next.boost_wait_ms : 0);
        setBoostSeconds(Math.ceil(next.boost_wait_ms / 1000));
        setState(next);
        onWins(next.round_no - 1);
        if (timer.current !== null) clearTimeout(timer.current);
        setCooldown(next.retry_after_ms > 0);
        timer.current = setTimeout(() => setCooldown(false), next.retry_after_ms);
      } catch {
        if (active.current) setError(true);
      } finally {
        requestInFlight.current = false;
        if (active.current) setBusy(false);
      }
    },
    [onWins, userId],
  );

  useEffect(() => {
    active.current = true;
    void turn();
    return () => {
      active.current = false;
      if (timer.current !== null) clearTimeout(timer.current);
    };
  }, [turn]);

  useEffect(() => {
    if (!boostDeadline) return;
    const timerId = window.setInterval(() => {
      const seconds = Math.max(0, Math.ceil((boostDeadline - performance.now()) / 1000));
      setBoostSeconds(seconds);
      if (seconds === 0) window.clearInterval(timerId);
    }, 200);
    return () => window.clearInterval(timerId);
  }, [boostDeadline]);

  const isBoss = state?.points === 1000;
  const boostReady = state?.boost_status === "active" || (state?.boost_status === "pending" && boostSeconds === 0);
  const event = arenaEvents[(state?.round_no ?? 1) % arenaEvents.length];
  const name = isBoss
    ? state.round_no % 3 === 0
      ? "Pozłacany boss"
      : "Boss Areny"
    : "Strażnik Areny";

  return (
    <Card className="space-y-3 p-3 sm:p-4">
      {state && (
        <>
          <div className="flex flex-wrap justify-between gap-2 text-sm tabular-nums">
            <span>
              Runda {state.round_no} · {state.points}/1000 pkt
            </span>
            <span>Wygrane {state.round_no - 1}</span>
          </div>
          <h2 className="font-display text-lg">{name}</h2>
          <div className="flex items-center gap-2">
            <progress
              className="h-3 w-full accent-primary"
              aria-label="Życie przeciwnika"
              value={state.hp}
              max={state.max_hp}
            />
            <span className="whitespace-nowrap text-xs tabular-nums">
              {state.hp}/{state.max_hp} HP
            </span>
          </div>
          {(state.boost_status === "pending" || state.boost_status === "active") && (
            <section aria-label="Wydarzenie rankingowe" className={`space-y-2 rounded-lg border p-3 text-white ${event.theme}`}>
              <p className="font-display">{event.name}</p>
              <p className="text-sm">{event.effect}</p>
              {!boostReady && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <Button type="button" className="min-h-11" disabled={busy || error} onClick={() => void turn(state.next_action, true)}>
                    Użyj teraz
                  </Button>
                  <span className="text-sm tabular-nums">Aktywacja za {boostSeconds} s</span>
                </div>
              )}
            </section>
          )}
          <Button
            className="min-h-[48px] w-full touch-manipulation"
            disabled={busy || cooldown || error}
            onClick={() => void turn(state.next_action)}
          >
            {boostReady ? event.attack : "Atakuj · 10 obrażeń"}
          </Button>
        </>
      )}
      {!state && busy && <p role="status">Ładowanie walki…</p>}
      {error && (
        <div className="space-y-2">
          <p role="alert" className="text-sm text-destructive">
            Nie udało się połączyć z Areną.
          </p>
          <Button variant="outline" className="min-h-[44px]" onClick={() => void turn()}>
            Wznów sesję
          </Button>
        </div>
      )}
    </Card>
  );
}

function RankedStandings({ winsRevision }: { winsRevision: number }) {
  const [week, setWeek] = useState(false);
  const [rows, setRows] = useState<Standing[] | null>(null);
  const [request, setRequest] = useState(0);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    setRows(null);
    setError(false);
    void supabase.rpc("ranked_arena_standings", { this_week: week }).then(({ data, error }) => {
      if (!active) return;
      if (error) setError(true);
      else setRows(data ?? []);
    });
    return () => {
      active = false;
    };
  }, [week, request, winsRevision]);

  return (
    <Card className="space-y-3 p-3 sm:p-4">
      <h2 className="font-display text-lg">Potwierdzone zwycięstwa</h2>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Okres rankingu">
        <Button
          className="min-h-[44px]"
          aria-pressed={!week}
          variant={week ? "outline" : "default"}
          onClick={() => setWeek(false)}
        >
          Wszystkie czasy
        </Button>
        <Button
          className="min-h-[44px]"
          aria-pressed={week}
          variant={week ? "default" : "outline"}
          onClick={() => setWeek(true)}
        >
          Ten tydzień
        </Button>
      </div>
      {week && (
        <p className="text-xs text-muted-foreground">
          Tydzień zaczyna się w poniedziałek o 00:00 UTC.
        </p>
      )}
      {error ? (
        <div className="space-y-2">
          <p role="alert" className="text-sm">
            Tabela jest chwilowo niedostępna.
          </p>
          <Button
            className="min-h-[44px]"
            variant="outline"
            onClick={() => setRequest((value) => value + 1)}
          >
            Odśwież tabelę
          </Button>
        </div>
      ) : rows === null ? (
        <p role="status" className="text-sm">
          Ładowanie tabeli…
        </p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">Brak zwycięstw w tym okresie.</p>
      ) : (
        <ol className="divide-y divide-border/60">
          {rows.map((row) => (
            <li key={row.place} className="flex items-center justify-between gap-2 py-2 text-sm">
              <span className="min-w-0 break-words">
                <span className="tabular-nums">#{row.place}</span> {row.avatar} {row.nick}
                {row.is_me && " (Ty)"}
              </span>
              <strong className="shrink-0 tabular-nums text-gold">{row.wins}</strong>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
