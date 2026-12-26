import { holdAttackEnabled, holdAttackKey } from "@/hooks/useCombatInput";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { loadVolumes, saveVolume, previewAmbient, playHit, playNotify, VOLUMES_EVENT, type VolumeChannel, type Volumes, DEFAULT_VOLUMES } from "@/game/audio";
import { ROUND_TARGET_MIN, ROUND_TARGET_MAX, ROUND_POINTS_PER_MOB } from "@/game/useGameState";

const CHANNELS: { id: VolumeChannel; label: string; test?: () => void }[] = [
  { id: "music", label: "🎵 Muzyka" },
  { id: "ambient", label: "Dźwięki otoczenia", test: previewAmbient },
  { id: "sfx", label: "⚔️ Efekty walki", test: () => playHit(true) },
  { id: "notify", label: "🔔 Powiadomienia", test: playNotify },
];

export function GameSettingsPanel({ round }: { round?: { target: number; onChange: (target: number) => void } }) {
  const [hold, setHold] = useState(false);
  useEffect(() => setHold(holdAttackEnabled()), []);
  const [vol, setVol] = useState<Volumes>(DEFAULT_VOLUMES);
  const [target, setTarget] = useState(round?.target);

  useEffect(() => {
    setVol(loadVolumes());
    const on = () => setVol(loadVolumes());
    window.addEventListener(VOLUMES_EVENT, on);
    return () => window.removeEventListener(VOLUMES_EVENT, on);
  }, []);
  useEffect(() => setTarget(round?.target), [round?.target]);

  return (
    <Card className="p-3 space-y-4 border-primary/30">
      <h3 className="font-display text-base">{round ? "Dźwięk i rundy" : "Dźwięk"}</h3>

      <label className="flex min-h-11 items-center gap-3 text-sm">
        <input type="checkbox" className="size-5 shrink-0" checked={hold} onChange={event => {
          try {
            localStorage.setItem(holdAttackKey, event.target.checked ? "1" : "0");
            setHold(event.target.checked);
          } catch { setHold(false); }
        }} />
        <span>Seria po przytrzymaniu
          <small className="block text-muted-foreground">Przytrzymaj cel lub Atakuj przez 0,35 s. Seria kończy się przy zmianie celu lub ostrzeżeniu bossa.</small>
        </span>
      </label>
      {round && <div className="space-y-1.5">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold">🎯 Punkty do wygrania rundy</span>
          <span className="tabular-nums font-display text-primary">{target}</span>
        </div>
        <Slider
          value={[target ?? round.target]}
          min={ROUND_TARGET_MIN}
          max={ROUND_TARGET_MAX}
          step={100}
          onValueChange={(v) => setTarget(v[0] ?? round.target)}
          onValueCommit={(v) => round.onChange(v[0] ?? round.target)}
          aria-label="Punkty potrzebne do wezwania bossa i wygrania rundy"
        />
        <p className="text-xs text-muted-foreground">
          Każdy mob daje {ROUND_POINTS_PER_MOB} pkt (elitarny +50). Po zebraniu progu pojawia się boss — pokonaj go, aby wygrać rundę.
        </p>
        <p className="text-xs text-muted-foreground">
          Ten próg dotyczy gry swobodnej. Arena rankingowa ma wspólny próg 1000 pkt.
        </p>
      </div>}

      <div className="space-y-3">
        {CHANNELS.map((c) => (
          <div key={c.id} className="space-y-1">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold">{c.label}</span>
              <span className="flex items-center gap-2">
                <span className="tabular-nums text-xs text-muted-foreground">{vol[c.id]}%</span>
                {c.test && (
                  <button type="button" className="a11y-preset-chip min-h-11 min-w-11 disabled:opacity-50" onClick={c.test}
                    disabled={vol[c.id] === 0} aria-label={`Odtwórz próbkę: ${c.label}`}>▶</button>
                )}
              </span>
            </div>
            <Slider
              value={[vol[c.id]]}
              min={0}
              max={100}
              step={5}
              onValueChange={(v) => {
                const val = v[0] ?? 0;
                setVol((p) => ({ ...p, [c.id]: val }));
                saveVolume(c.id, val);
              }}
              aria-label={`Głośność: ${c.label}`}
            />
          </div>
        ))}
      </div>
    </Card>
  );
}
