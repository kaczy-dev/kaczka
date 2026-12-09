import { lazy, Suspense } from "react";
import { Switch } from "@/components/ui/switch";
import { AccessibilityPanel } from "@/components/AccessibilityPanel";
import { KeyboardHints } from "@/components/KeyboardHints";
import { PrestigePanel } from "@/components/PrestigePanel";
import { EventsSummary } from "@/components/EventsSummary";
import { EventsJournal } from "@/components/EventsJournal";
import { StatsAchievements } from "@/components/StatsAchievements";
import { RewardHistory } from "@/components/RewardHistory";
import { ChallengesPanel } from "@/components/ChallengesPanel";
import { CloudSyncPanel } from "@/components/CloudSyncPanel";
import { GameSettingsPanel } from "@/components/GameSettingsPanel";
import { CsvExportPanel } from "@/components/CsvExportPanel";
import { DuckCoach } from "@/components/DuckCoach";
import { GoalStrategist } from "@/components/GoalStrategist";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ACHIEVEMENTS } from "@/game/achievements";
import { expectedLegendariesPer1000 } from "@/game/data";
import { formatDuration } from "@/game/events";
import type { useGameState } from "@/game/useGameState";
import { hasPublicSupabaseConfig } from "@/integrations/supabase/client";

const EventsCharts = lazy(() =>
  import("@/components/EventsCharts").then(({ EventsCharts }) => ({ default: EventsCharts })),
);
const ScreenshotGallery = lazy(() =>
  import("@/components/ScreenshotGallery").then(({ ScreenshotGallery }) => ({ default: ScreenshotGallery })),
);

export default function StatsPanel({ state, dispatch, dps, clickDmg }: {
  state: ReturnType<typeof useGameState>["state"];
  dispatch: ReturnType<typeof useGameState>["dispatch"];
  dps: number;
  clickDmg: number;
}) {
  const rows: { key: "strength"|"dexterity"|"vitality"; label: string; desc: string }[] = [
    { key: "strength",  label: "💪 Siła",      desc: "+2 dmg / +0.03× mnożnik krytu" },
    { key: "dexterity", label: "🏹 Zręczność", desc: "+1 auto DPS / +0.5% szans krytu" },
    { key: "vitality",  label: "❤️ Witalność", desc: "rezerwa na przyszłość" },
  ];
  const t = state.totals;
  const expectedPer1000 = expectedLegendariesPer1000();
  const actualPer1000 = t.kills > 0 ? (t.legendaryDrops / t.kills) * 1000 : 0;
  return (
    <div className="mt-2 space-y-3">
      <Card className="p-2 sm:p-3 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base">Statystyki</h3>
          <Badge variant={state.unspentPoints > 0 ? "default" : "secondary"}>
            Punkty: {state.unspentPoints}
          </Badge>
        </div>
        {rows.map(r => (
          <div key={r.key} className="flex flex-col sm:flex-row items-start sm:items-center gap-2">
            <div className="flex-1">
              <div className="font-semibold">{r.label}: {state.stats[r.key]}</div>
              <div className="text-xs text-muted-foreground">{r.desc}</div>
            </div>
            <Button size="sm" disabled={state.unspentPoints <= 0}
              onClick={() => dispatch({ type: "spendPoint", stat: r.key })}>+1</Button>
          </div>
        ))}
      </Card>

      <Card className="p-2 sm:p-3 space-y-2">
        <h3 className="font-display text-base">📊 Łącznie</h3>
        <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
          <Stat label="Kliknięć" value={t.clicks} />
          <Stat label="Trafień krytycznych" value={t.critHits} accent="text-destructive" />
          <Stat label="Pokonanych mobów" value={t.kills} />
          <Stat label="Pokonanych bossów" value={t.bossKills} accent="text-destructive" />
          <Stat label="Legendarnych dropów" value={t.legendaryDrops} accent="text-duck" />
          <Stat label="Złota zarobionego" value={`${t.goldEarned} 🪙`} accent="text-gold" />
          <Stat label="Zadane obrażenia" value={t.dmgDealt} />
          <Stat label="Czas gry" value={formatDuration(t.playSeconds)} />
          <Stat label="Osiągnięcia" value={`${state.achievements.length}/${ACHIEVEMENTS.length}`} accent="text-primary" />
        </div>
      </Card>

      <Card className="drop-rate-card p-3 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-base">🦆 Drop na 1000 walk</h3>
            <p className="text-xs text-muted-foreground">Wynik oparty na prawdziwych dropach i liczbie pokonanych przeciwników.</p>
          </div>
          <Badge variant="outline" className="tabular-nums shrink-0">{t.kills} prób</Badge>
        </div>
        <div className="drop-rate-grid">
          <div><span>Twój wynik</span><strong>{t.kills > 0 ? actualPer1000.toFixed(1) : "—"}</strong><small>legend / 1000</small></div>
          <div><span>Realna średnia</span><strong>{expectedPer1000.toFixed(1)}</strong><small>bez bonusów afiksów</small></div>
        </div>
        <p className="text-[11px] text-muted-foreground">
          {t.kills < 100
            ? "Mała próba — wynik może mocno się wahać. Po 1000 walk porównanie będzie znacznie bardziej miarodajne."
            : t.kills < 1000
              ? "Próba rośnie. Afiksy elit mogą lekko podnieść rzeczywisty wynik ponad bazową średnią."
              : "Duża próba — ten wynik dobrze opisuje Twoje faktyczne szczęście w dropach."}
        </p>
      </Card>

      <Card className="p-2 sm:p-3 space-y-2">
        <h3 className="font-display text-base">⚙️ Wygoda</h3>
        <label className="qol-toggle-row cursor-pointer">
          <div className="flex-1">
            <div className="font-semibold text-sm">♻️ Auto-sprzedaż pospolitych</div>
            <div className="text-xs text-muted-foreground">Wpadające pospolite dropy lecą od razu na 🪙.</div>
          </div>
          <Switch
            checked={state.autoSellCommon}
            onCheckedChange={() => dispatch({ type: "toggleAutoSellCommon" })}
            aria-label="Auto-sprzedaż pospolitych przedmiotów"
          />
        </label>
        <label className="qol-toggle-row cursor-pointer">
          <div className="flex-1">
            <div className="font-semibold text-sm">🪄 Auto-equip lepszych dropów</div>
            <div className="text-xs text-muted-foreground">Lepszy item z dropu od razu zakładany, stary wraca do plecaka.</div>
          </div>
          <Switch
            checked={state.autoEquipBetter}
            onCheckedChange={() => dispatch({ type: "toggleAutoEquipBetter" })}
            aria-label="Auto-equip lepszych dropów"
          />
        </label>
        <label className="qol-toggle-row cursor-pointer">
          <div className="flex-1">
            <div className="font-semibold text-sm">🔨 Auto-ulepszanie założonych</div>
            <div className="text-xs text-muted-foreground">Za nadmiar złota ulepsza najtańszy slot. Max 25 ulepszeń / sekundę.</div>
          </div>
          <Switch
            checked={state.autoUpgrade}
            onCheckedChange={() => dispatch({ type: "toggleAutoUpgrade" })}
            aria-label="Auto-ulepszanie założonych przedmiotów"
          />
        </label>
        <div className="pt-3 border-t border-border">
          <Button variant="destructive" size="sm" className="w-full"
            onClick={() => { if (confirm("Zresetować całą grę? Postęp przepadnie.")) dispatch({ type: "reset" }); }}>
            🗑️ Reset gry
          </Button>
        </div>
      </Card>

      <PrestigePanel state={state} dispatch={dispatch} />

      {hasPublicSupabaseConfig() ? <CloudSyncPanel /> : (
        <p className="text-sm text-muted-foreground">Postęp jest zapisywany na tym urządzeniu.</p>
      )}

      <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Ładowanie galerii…</p>}>
        <ScreenshotGallery level={state.level} />
      </Suspense>

      <EventsSummary />

      <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Ładowanie wykresów…</p>}>
        <EventsCharts />
      </Suspense>

      <ChallengesPanel
        gold={state.gold}
        onSpend={(amount, label) => dispatch({ type: "spendGold", amount, label })}
        onReward={(gold, xp, label) => dispatch({ type: "grantReward", gold, xp, label })}
      />

      <StatsAchievements
        onReward={(gold, xp, label) => dispatch({ type: "grantReward", gold, xp, label })}
        lifetimeLegendaries={t.legendaryDrops}
      />

      <RewardHistory />

      <CsvExportPanel state={state} />

      <DuckCoach state={state} dps={dps} clickDmg={clickDmg} />
      <GoalStrategist state={state} dps={dps} clickDmg={clickDmg} />

      <EventsJournal />

      <GameSettingsPanel roundTarget={state.round.target} onRoundTarget={(target) => dispatch({ type: "setRoundTarget", target })} />

      <AccessibilityPanel />

      <KeyboardHints
        hints={[
          { keys: ["Space", "Enter"], desc: "Atakuj moba" },
          { keys: ["A"], desc: "Przejdź do Areny" },
          { keys: ["1", "2", "3", "4", "5", "6", "7"], desc: "Zmień zakładkę (6 = 🏅 Ranking)" },
          { keys: ["E"], desc: "Załóż ostatni drop" },
          { keys: ["U"], desc: "Załóż najlepsze w każdy slot" },
          { keys: ["S"], desc: "Sprzedaj wszystkie pospolite" },
          { keys: ["R"], desc: "Odśwież sklep (25🪙)" },
          { keys: ["Q"], desc: "⚡ Furia Dzioba" },
          { keys: ["W"], desc: "💰 Złota Fala" },
          { keys: ["T"], desc: "🌪️ Piórowy Wir" },
          { keys: ["/"], desc: "Skup focus na przycisku Atakuj" },
        ]}
      />
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: string | number; accent?: string }) {
  return (
    <>
      <span className="text-muted-foreground">{label}</span>
      <span className={`tabular-nums font-semibold text-right ${accent ?? ""}`}>{value}</span>
    </>
  );
}
