import { useEffect, useState } from "react";
import { SKILL_DEFS, type SkillId } from "@/game/skills";
import type { GameState } from "@/game/useGameState";

interface Props {
  state: GameState;
  onCast: (id: SkillId) => void;
}

export function SkillBar({ state, onCast }: Props) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let raf = 0;
    let last = 0;
    const loop = (t: number) => {
      if (t - last > 100) { setNow(Date.now()); last = t; }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="skill-bar grid grid-cols-3 gap-2 mb-2" role="toolbar" aria-label="Umiejętności">
      {SKILL_DEFS.map((def) => {
        const rt = state.skills[def.id];
        const locked = state.level < def.unlockLevel;
        const active = !locked && now < rt.activeUntil;
        const cd = !locked && now < rt.cdUntil;
        const cdLeft = Math.max(0, rt.cdUntil - now);
        const cdPct = cd ? cdLeft / def.cdMs : 0;
        const readyPct = Math.round((1 - cdPct) * 100);
        const activeLeft = active ? (rt.activeUntil - now) / 1000 : 0;
        const activePct = active && def.durationMs > 0
          ? Math.round(((rt.activeUntil - now) / def.durationMs) * 100)
          : 0;
        const cdSec = (cdLeft / 1000).toFixed(cdLeft < 3000 ? 1 : 0);

        const cls =
          "skill-btn " +
          (locked ? "skill-locked " : "") +
          (active ? "skill-active " : "") +
          (cd && !active ? "skill-cd " : "") +
          (!locked && !cd && !active ? "skill-ready " : "");

        const aria = locked
          ? `${def.name} zablokowany do poziomu ${def.unlockLevel}`
          : active
          ? `${def.name} aktywny, ${activeLeft.toFixed(1)} sekundy`
          : cd
          ? `${def.name}, cooldown ${cdSec} sekund, gotowość ${readyPct} procent`
          : `${def.name} gotowy`;

        return (
          <button
            key={def.id}
            type="button"
            onClick={() => !locked && onCast(def.id)}
            disabled={locked}
            title={`${def.name} (${def.hotkey}) — ${def.desc}`}
            aria-label={aria}
            aria-keyshortcuts={def.hotkey.toLowerCase()}
            className={cls}
          >
            <span className="skill-icon" aria-hidden>{locked ? "🔒" : def.icon}</span>
            <span className="skill-meta">
              <span className="skill-name">{def.name}</span>
              <span className="skill-sub">
                {locked
                  ? `Lvl ${def.unlockLevel}`
                  : active
                  ? `AKTYWNY ${activeLeft.toFixed(1)}s`
                  : cd
                  ? `${cdSec}s · ${readyPct}%`
                  : "Gotowe"}
              </span>
            </span>
            <span className="skill-hotkey" aria-hidden>{def.hotkey}</span>
            {cd && !active && (
              <span
                className="skill-cd-ring"
                aria-hidden
                style={{ ["--p" as any]: `${cdPct * 100}%` }}
              />
            )}
            {!locked && (active || cd) && (
              <span
                className={`skill-cd-track ${active ? "is-active" : ""}`}
                aria-hidden
                role="presentation"
              >
                <span
                  className="skill-cd-fill"
                  style={{ width: `${active ? activePct : readyPct}%` }}
                />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
