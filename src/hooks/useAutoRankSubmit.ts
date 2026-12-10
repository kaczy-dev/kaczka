import { useEffect, useRef, useState } from "react";
import { hasPublicSupabaseConfig } from "@/integrations/supabase/publicConfig";
import { autoDps, clickDamage, type GameState } from "@/game/useGameState";

const KEY = "kaczygang.autoRank.v1";

/** Zalogowany gracz: po każdym nowym poziomie, prestiżu i wygranej rundzie wynik sam trafia do rankingu na jego konto Google. */
export function useAutoRankSubmit(state: GameState) {
  const stateRef = useRef(state);
  stateRef.current = state;
  const won = state.totals.roundsWon ?? 0;
  const sig = `${state.level}|${state.prestige.points}|${won}`;
  const [authTick, setAuthTick] = useState(0);
  useEffect(() => {
    if (!hasPublicSupabaseConfig()) return;
    let active = true;
    let unsubscribe: (() => void) | undefined;
    void (async () => {
      const { supabase } = await import("@/integrations/supabase/client");
      if (!active) return;
      const { data } = supabase.auth.onAuthStateChange(event => {
        if (event === "SIGNED_IN") setAuthTick(tick => tick + 1);
      });
      unsubscribe = () => data.subscription.unsubscribe();
    })().catch(() => { /* Online services may be unavailable. */ });
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  useEffect(() => {
    if (!hasPublicSupabaseConfig()) return;
    let alive = true;
    void (async () => {
      const { supabase } = await import("@/integrations/supabase/client");
      if (!alive) return;
      const { data } = await supabase.auth.getUser();
      const uid = data.user?.id;
      if (!uid || !alive) return;
      const sent = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, string>;
      if (sent[uid] === sig) return;
      const s = stateRef.current;
      const [{ submitScore }, { fetchMyProfile }] = await Promise.all([
        import("@/game/leaderboard"),
        import("@/game/profile"),
      ]);
      const profile = await fetchMyProfile().catch(() => null);
      if (!alive) return;
      try {
        await submitScore({
          nick: profile?.nick ?? "Kaczor",
          level: s.level,
          dps: autoDps(s),
          clickDmg: clickDamage(s),
          prestige: s.prestige.points,
          roundsWon: s.totals.roundsWon,
          userId: uid,
          avatar: profile?.avatar ?? null,
        });
        localStorage.setItem(KEY, JSON.stringify({ ...sent, [uid]: sig }));
      } catch { /* spróbujemy przy następnej rundzie */ }
    })().catch(() => { /* spróbujemy przy następnej rundzie */ });
    return () => { alive = false; };
  }, [sig, authTick]);
}
