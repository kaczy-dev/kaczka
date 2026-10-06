import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { initialCloudSync, pushCloudSync, markSignedOut } from "@/game/cloudSync";

const PUSH_EVERY_MS = 60_000;

/**
 * Bezwizualny komponent synchronizacji: po zalogowaniu scala postęp lokalny z chmurą,
 * a potem co minutę i przy zamknięciu karty wysyła lokalny postęp na serwer.
 */
export function CloudSync() {
  useEffect(() => {
    let cancelled = false;

    const safeInitial = () => {
      if (!cancelled) void initialCloudSync();
    };
    const safePush = () => {
      if (!cancelled) void pushCloudSync();
    };

    safeInitial();

    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "USER_UPDATED") safeInitial();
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
