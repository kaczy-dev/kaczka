import { useEffect, useState } from "react";
import { toast } from "sonner";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { getSyncState, subscribeSync, pushCloudSync, type SyncState } from "@/game/cloudSync";
import { Button } from "@/components/ui/button";

/** Panel w Staty: logowanie Google i stan zapisu postępu w chmurze. */
export function CloudSyncPanel() {
  const [s, setS] = useState<SyncState>(getSyncState());
  const [busy, setBusy] = useState(false);

  useEffect(() => subscribeSync(setS), []);

  async function signIn() {
    setBusy(true);
    const res = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    setBusy(false);
    if (res.error) toast.error("Nie udało się zalogować", { description: res.error.message });
  }

  const statusText =
    s.status === "signed-out" ? "Postęp jest zapisany tylko w tej przeglądarce."
    : s.status === "syncing" ? "Synchronizuję postęp…"
    : s.status === "error" ? "Nie udało się zsynchronizować — spróbuję ponownie za minutę."
    : `Zapisano w chmurze${s.lastSync ? ` o ${new Date(s.lastSync).toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" })}` : ""}.`;

  return (
    <section className="rounded-xl border border-border bg-card/70 p-4 space-y-3" aria-labelledby="cloud-sync-title">
      <h3 id="cloud-sync-title" className="font-display text-base">☁️ Zapis w chmurze</h3>
      <p className="text-sm text-muted-foreground">
        Poziom, złoto, ekwipunek, osiągnięcia, wyzwania, historia nagród i dziennik zdarzeń przenoszą się między przeglądarkami i komputerami po zalogowaniu.
      </p>
      <p className="text-sm" role="status">{statusText}{s.email ? ` (${s.email})` : ""}</p>
      <div className="flex flex-wrap gap-2">
        {s.status === "signed-out" ? (
          <Button onClick={signIn} disabled={busy}>Zaloguj się przez Google</Button>
        ) : (
          <>
            <Button variant="secondary" onClick={() => void pushCloudSync()}>Zapisz teraz</Button>
            <Button variant="outline" onClick={() => void supabase.auth.signOut()}>Wyloguj</Button>
          </>
        )}
      </div>
    </section>
  );
}
