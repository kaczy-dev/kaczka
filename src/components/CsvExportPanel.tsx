import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { toCsv, downloadCsv, fmtDate } from "@/game/csv";
import { loadEvents } from "@/game/events";
import { loadRewardHistory } from "@/game/rewardHistory";
import { STATS_ACHIEVEMENTS, computeMetrics, progressOf, loadClaimed } from "@/game/statsAchievements";
import { ACHIEVEMENTS } from "@/game/achievements";
import { itemStat } from "@/game/data";
import type { GameState } from "@/game/useGameState";

const TIER: Record<string, string> = { common: "Pospolity", rare: "Rzadki", epic: "Epicki", duck: "Legendarny" };
const day = () => new Date().toISOString().slice(0, 10);

export function CsvExportPanel({ state }: { state: GameState }) {
  const t = state.totals;

  const exportFights = () => {
    const rows: unknown[][] = [
      ["Kliknięcia", t.clicks], ["Pokonane moby", t.kills], ["Pokonani bossowie", t.bossKills],
      ["Wygrane rundy", t.roundsWon], ["Zadane obrażenia", t.dmgDealt], ["Trafienia krytyczne", t.critHits],
      ["Zdobyte złoto", t.goldEarned], ["Użyte umiejętności", t.skillCasts], ["Czas gry (s)", Math.round(t.playSeconds)],
      ["Poziom", state.level], ["Punkty prestiżu", state.prestige.points],
    ];
    const ev = loadEvents().map((e) => [fmtDate(e.ts), e.type, e.value, e.label ?? ""]);
    const csv = toCsv(["Statystyka", "Wartość"], rows) + "\r\n\r\n" + toCsv(["Data", "Zdarzenie", "Wartość", "Opis"], ev).slice(1);
    downloadCsv(`kaczygang-walki-${day()}.csv`, csv);
    toast.success("Pobrano statystyki walk");
  };

  const exportDrops = () => {
    const owned = [
      ...Object.values(state.equipped).filter(Boolean).map((i) => ({ i: i!, where: "Założony" })),
      ...state.inventory.map((i) => ({ i, where: "Plecak" })),
    ].map(({ i, where }) => [i.name, TIER[i.tier] ?? i.tier, i.slot, i.itemLevel, `+${i.level}`, itemStat(i), where]);
    const legend = loadEvents().filter((e) => e.type === "drop_legendary").map((e) => [fmtDate(e.ts), e.label ?? "", e.value]);
    const csv =
      toCsv(["Przedmiot", "Rzadkość", "Slot", "iLvl", "Ulepszenie", "Moc", "Miejsce"], owned) +
      "\r\n\r\n" + toCsv(["Data legendarnego dropu", "Nazwa", "iLvl"], legend).slice(1) +
      "\r\n\r\n" + toCsv(["Łącznie dropów", "Łącznie legendarnych"], [[t.drops, t.legendaryDrops]]).slice(1);
    downloadCsv(`kaczygang-dropy-${day()}.csv`, csv);
    toast.success("Pobrano dropy");
  };

  const exportAchievements = () => {
    const m = computeMetrics(loadEvents());
    const claimed = loadClaimed();
    const rows: unknown[][] = [
      ...ACHIEVEMENTS.map((a) => [a.title, "Gra", state.achievements.includes(a.id) ? "Tak" : "Nie", "", ""]),
      ...STATS_ACHIEVEMENTS.map((a) => [a.title, "Statystyki", claimed.includes(a.id) ? "Tak" : "Nie", `${Math.min(100, Math.round((progressOf(a, m) / a.goal) * 100))}%`, ""]),
    ];
    const hist = loadRewardHistory().map((h) => [fmtDate(h.ts), h.title, h.kind === "challenge" ? "Wyzwanie" : "Osiągnięcie", h.gold, h.xp]);
    const csv = toCsv(["Osiągnięcie", "Rodzaj", "Zdobyte", "Postęp", ""], rows) +
      "\r\n\r\n" + toCsv(["Data", "Nagroda", "Rodzaj", "Złoto", "XP"], hist).slice(1);
    downloadCsv(`kaczygang-osiagniecia-${day()}.csv`, csv);
    toast.success("Pobrano osiągnięcia");
  };

  return (
    <Card className="p-3 space-y-2">
      <h3 className="font-display text-base">📤 Eksport do CSV</h3>
      <p className="text-xs text-muted-foreground">Pliki otworzysz w Excelu, Arkuszach Google lub Numbers.</p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <Button variant="outline" onClick={exportFights}>⚔️ Walki</Button>
        <Button variant="outline" onClick={exportDrops}>🎁 Dropy</Button>
        <Button variant="outline" onClick={exportAchievements}>🏅 Osiągnięcia</Button>
      </div>
    </Card>
  );
}
