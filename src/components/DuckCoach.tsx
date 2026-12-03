import { useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { canPrestige, prestigePointsFor, prestigeMultiplier, PRESTIGE_MIN_LEVEL } from "@/game/prestige";
import { itemStat, upgradeCost, MAX_UPGRADE } from "@/game/data";
import { ZONES } from "@/game/data";
import type { GameState } from "@/game/useGameState";

const EXAMPLES = [
  "Klikam jak szalony, kocham krytyki",
  "Wolę spokojnie zostawić grę na auto-DPS",
  "Spieszę się do bossów i prestiżu",
];

/** Trener AI: gracz opisuje styl walki, model podpowiada, jak rozwijać kaczkę. */
export function DuckCoach({ state, dps, clickDmg }: { state: GameState; dps: number; clickDmg: number }) {
  const [style, setStyle] = useState("");
  const [advice, setAdvice] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  async function ask() {
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    setLoading(true);
    setError(null);
    setAdvice("");
    try {
      const res = await fetch("/api/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: ac.signal,
        body: JSON.stringify({
          style: style.trim().slice(0, 600),
          stats: {
            level: state.level,
            dps: Math.round(dps),
            clickDmg: Math.round(clickDmg),
            strength: state.stats.strength,
            dexterity: state.stats.dexterity,
            vitality: state.stats.vitality,
            prestige: state.prestige.points,
            roundsWon: state.totals.roundsWon,
            zone: ZONES[state.zoneId]?.name ?? "",
            equipped: Object.values(state.equipped).flatMap((i) => i ? [`${i.slot}: ${i.name} +${i.level}, bonus ${itemStat(i)}`] : []).slice(0, 4),
            unspentPoints: state.unspentPoints,
            gold: Math.floor(state.gold),
            inventory: state.inventory.slice(0, 12).map((i) => `${i.slot}: ${i.name} +${i.level}, bonus ${itemStat(i)}`),
            upgrades: Object.values(state.equipped).flatMap((i) => i ? [`${i.name} +${i.level}: ${i.level >= MAX_UPGRADE ? "maksymalnie ulepszony" : `koszt ${upgradeCost(i)} złota, bonus ${itemStat(i)} → ${itemStat({ ...i, level: i.level + 1 })}`}`] : []),
            rebirth: { available: canPrestige(state.level), minimumLevel: PRESTIGE_MIN_LEVEL, gain: prestigePointsFor(state.level), multiplierNow: prestigeMultiplier(state.prestige), multiplierAfter: prestigeMultiplier({ ...state.prestige, points: state.prestige.points + prestigePointsFor(state.level) }) },
          },
        }),
      });
      if (!res.ok || !res.body) {
        const body = await res.json().catch(() => null);
        setError(
          body?.error ??
            (res.status === 429 ? "Za dużo pytań naraz — spróbuj za chwilę."
            : res.status === 402 ? "Skończyły się środki na porady AI."
            : "Trener nie odpowiedział. Spróbuj ponownie."),
        );
        return;
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let text = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        text += dec.decode(value, { stream: true });
        setAdvice(text);
      }
      if (!text.trim()) setError("Trener nie miał nic do powiedzenia. Opisz styl inaczej.");
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError("Brak połączenia z trenerem.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="p-3 space-y-2 border-primary/30">
      <h3 className="font-display text-base">🧠 Trener gangu (AI)</h3>
      <p className="text-xs text-muted-foreground">Poziom {state.level} · {state.unspentPoints} wolnych punktów · {Math.floor(state.gold)} złota</p>
      <Textarea
        value={style}
        onChange={(e) => setStyle(e.target.value.slice(0, 600))}
        placeholder="Np. klikam szybko, lubię krytyki i chcę szybko bić bossów"
        aria-label="Twój styl walki (opcjonalnie)"
        rows={3}
      />
      <div className="flex flex-wrap gap-1">
        {EXAMPLES.map((ex) => (
          <button key={ex} type="button" className="a11y-preset-chip text-[11px]" onClick={() => setStyle(ex)}>{ex}</button>
        ))}
      </div>
      <div className="flex gap-2">
        <Button className="flex-1 font-display tracking-wide" onClick={() => void ask()} disabled={loading}>
          {loading ? "Trener myśli…" : "Porada dla mojej postaci"}
        </Button>
        {loading && <Button variant="outline" onClick={() => abortRef.current?.abort()}>Stop</Button>}
      </div>
      {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
      {advice && (
        <div className="rounded-md border border-border/60 bg-secondary/40 p-2 text-sm whitespace-pre-wrap" aria-live="polite">
          {advice}
        </div>
      )}
    </Card>
  );
}
