import { useEffect } from "react";
import { hasPublicSupabaseConfig, supabase } from "@/integrations/supabase/client";
import { initialCloudSync, pushCloudSync, markSignedOut } from "@/game/cloudSync";

const PUSH_EVERY_MS = 60_000;

/**
 * Bezwizualny komponent synchronizacji: po zalogowaniu scala postęp lokalny z chmurą,
 * a potem co minutę i przy zamknięciu karty wysyła lokalny postęp na serwer.
 */
export function CloudSync() {
  useEffect(() => {
    if (!hasPublicSupabaseConfig()) return;
    let cancelled = false;

    const safeInitial = (userId?: string) => {
      if (!cancelled) void initialCloudSync(userId);
    };
    const safePush = () => {
      if (!cancelled) void pushCloudSync();
    };

    safeInitial();

    const { data: sub } = supabase.auth.onAuthStateChange((event, authSession) => {
      if (event === "SIGNED_IN" || event === "USER_UPDATED") {
        safeInitial(authSession?.user.id);
      }
      if (event === "SIGNED_OUT") markSignedOut();
    });

    const id = window.setInterval(safePush, PUSH_EVERY_MS);
    window.addEventListener("pagehide", safePush);
    document.addEventListener("visibilitychange", safePush);

    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
      window.clearInterval(id);
      window.removeEventListener("pagehide", safePush);
      document.removeEventListener("visibilitychange", safePush);
    };
  }, []);

  return null;
}
