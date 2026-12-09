import { useEffect, useRef, useState } from "react";
import { hasPublicSupabaseConfig, supabase } from "@/integrations/supabase/client";
import { submitScore } from "@/game/leaderboard";
import { fetchMyProfile } from "@/game/profile";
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
    const { data: sub } = supabase.auth.onAuthStateChange((e) => { if (e === "SIGNED_IN") setAuthTick((t) => t + 1); });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!hasPublicSupabaseConfig()) return;
    let alive = true;
    void (async () => {
      const { data } = await supabase.auth.getUser();
      const uid = data.user?.id;
      if (!uid || !alive) return;
      const sent = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, string>;
      if (sent[uid] === sig) return;
      const s = stateRef.current;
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
    })();
    return () => { alive = false; };
  }, [sig, authTick]);
}
