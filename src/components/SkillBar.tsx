import { useEffect, useRef, useState } from "react";
import { goldenWaveWindow, SKILL_BY_ID, SKILL_DEFS, type SkillDef, type SkillId } from "@/game/skills";
import type { GameState } from "@/game/useGameState";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface Props {
  state: GameState;
  onCast: (id: SkillId) => void;
}

function fmtSec(ms: number) {
  const s = ms / 1000;
  return Number.isInteger(s) ? `${s}s` : `${s.toFixed(1)}s`;
}

function SkillTooltipBody({
  def,
  locked,
  active,
  cd,
  cdSec,
  readyPct,
  activeLeft,
}: {
  def: SkillDef;
  locked: boolean;
  active: boolean;
  cd: boolean;
  cdSec: string;
  readyPct: number;
  activeLeft: number;
}) {
  return (
    <div className="skill-tip">
      <div className="skill-tip-head">
        <span className="skill-tip-icon" aria-hidden>{def.icon}</span>
        <span className="skill-tip-name">{def.name}</span>
        <span className="skill-tip-key">{def.hotkey}</span>
      </div>
      <p className="skill-tip-desc">{def.desc}</p>
      <dl className="skill-tip-rows">
        <div>
          <dt>Czas trwania</dt>
          <dd>{def.durationMs > 0 ? fmtSec(def.durationMs) : "Natychmiastowy"}</dd>
        </div>
        <div>
          <dt>Cooldown</dt>
          <dd>{fmtSec(def.cdMs)}</dd>
        </div>
        <div>
          <dt>Koszt</dt>
          <dd>Brak — tylko cooldown</dd>
        </div>
        <div>
          <dt>Wymagany poziom</dt>
          <dd>Lvl {def.unlockLevel}</dd>
        </div>
        <div>
          <dt>Status</dt>
          <dd className={locked ? "is-locked" : active ? "is-active" : cd ? "is-cd" : "is-ready"}>
            {locked
              ? `🔒 Zablokowany do Lvl ${def.unlockLevel}`
              : active
              ? `✨ Aktywny — ${activeLeft.toFixed(1)}s do końca`
              : cd
              ? `⏳ ${cdSec}s (${readyPct}% gotowości)`
              : "✅ Gotowy do użycia"}
          </dd>
        </div>
      </dl>
      <p className="skill-tip-hint">
        Skrót klawiszowy: <kbd>{def.hotkey}</kbd>
      </p>
    </div>
  );
}

export function SkillBar({ state, onCast }: Props) {
  const opening = state.level >= SKILL_BY_ID.fala.unlockLevel ? goldenWaveWindow(state) : null;
  const [now, setNow] = useState(() => Date.now());
  const [openId, setOpenId] = useState<SkillId | null>(null);
  const pressTimer = useRef<number | null>(null);
  const inspected = useRef(false);
  const latestDeadline = SKILL_DEFS.reduce((latest, def) => {
    if (state.level < def.unlockLevel) return latest;
    const { activeUntil, cdUntil } = state.skills[def.id];
    return Math.max(latest, activeUntil || 0, cdUntil || 0);
  }, 0);

  useEffect(() => {
    if (latestDeadline <= 0) return;

    let timer: number | undefined;
    const refresh = () => {
      window.clearTimeout(timer);
      if (document.visibilityState !== "visible") return;

      const currentTime = Date.now();
      setNow(currentTime);
      if (currentTime < latestDeadline) {
        timer = window.setTimeout(refresh, Math.min(100, latestDeadline - currentTime));
      }
    };

    refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [latestDeadline]);

  // Zamykanie tooltipa dotykowego po tapnięciu poza paskiem / Esc / scrollu
  useEffect(() => {
    if (!openId) return;
    const close = () => setOpenId(null);
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("pointerdown", close);
    window.addEventListener("scroll", close, true);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("keydown", onKey);
    };
  }, [openId]);

  const startPress = (id: SkillId) => {
    inspected.current = false;
    if (pressTimer.current) window.clearTimeout(pressTimer.current);
    pressTimer.current = window.setTimeout(() => { inspected.current = true; setOpenId(id); }, 380);
  };
  const endPress = () => {
    if (pressTimer.current) { window.clearTimeout(pressTimer.current); pressTimer.current = null; }
  };

  return (
    <TooltipProvider delayDuration={150}>
      {opening && (
        <p className="boss-weakness" data-active={opening.active} role="status">
          <strong>{opening.active ? "Boss odsłonięty" : "Słaby punkt bossa"}</strong>
          <span>Złota Fala zadaje 16× obrażenia kliku {opening.condition}.</span>
        </p>
      )}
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
            ? `${def.name} zablokowany do poziomu ${def.unlockLevel}. ${def.desc} Cooldown ${fmtSec(def.cdMs)}.`
            : active
            ? `${def.name} aktywny, ${activeLeft.toFixed(1)} sekundy. ${def.desc}`
            : cd
            ? `${def.name}, cooldown ${cdSec} sekund, gotowość ${readyPct} procent. ${def.desc}`
            : `${def.name} gotowy. ${def.desc} Czas trwania ${def.durationMs > 0 ? fmtSec(def.durationMs) : "natychmiastowy"}, cooldown ${fmtSec(def.cdMs)}.`;

          return (
            <Tooltip
              key={def.id}
              open={openId === def.id ? true : undefined}
              onOpenChange={(o) => { if (!o && openId === def.id) setOpenId(null); }}
            >
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={event => {
                    if (inspected.current && event.detail !== 0) {
                      event.preventDefault();
                    } else if (!locked) {
                      onCast(def.id);
                    }
                    inspected.current = false;
                  }}
                  aria-disabled={locked}
                  aria-label={aria}
                  aria-keyshortcuts={def.hotkey.toLowerCase()}
                  className={cls}
                  onTouchStart={() => startPress(def.id)}
                  onTouchEnd={endPress}
                  onTouchMove={endPress}
                  onTouchCancel={endPress}
                >
                  <span className="skill-icon" aria-hidden>{locked ? "🔒" : def.icon}</span>
                  <span className="skill-meta">
                    <span className="skill-name"><span className="sm:hidden">{{ furia: "Furia", fala: "Fala", wir: "Wir" }[def.id]}</span><span className="hidden sm:inline">{def.name}</span></span>
                    <span className="skill-sub">
                      {locked
                        ? `Lvl ${def.unlockLevel}`
                        : active
                        ? <><span className="skill-active-label">AKTYWNY </span>{activeLeft.toFixed(1)}s</>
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
                    <span className={`skill-cd-track ${active ? "is-active" : ""}`} aria-hidden>
                      <span
                        className="skill-cd-fill"
                        style={{ width: `${active ? activePct : readyPct}%` }}
                      />
                    </span>
                  )}
                </button>
              </TooltipTrigger>
              <TooltipContent side="top" sideOffset={8} className="skill-tip-content">
                <SkillTooltipBody
                  def={def}
                  locked={locked}
                  active={active}
                  cd={cd}
                  cdSec={cdSec}
                  readyPct={readyPct}
                  activeLeft={activeLeft}
                />
              </TooltipContent>
            </Tooltip>
          );
        })}
      </div>
    </TooltipProvider>
  );
}
