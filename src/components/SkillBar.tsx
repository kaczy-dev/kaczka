import { finishers } from "@/game/campaignFinishers";
import { openingEvolution } from "@/game/campaignEvolutions";
import { activeChain } from "@/game/campaignForge";
import { Zap, Waves, Tornado, LockKeyhole } from "lucide-react";
import { createCombatGesture, observeCombatInterruptions } from "@/hooks/useCombatInput";
import { shouldReduceMotion } from "@/lib/reducedMotion";
import { useEffect, useRef, useState } from "react";
import { goldenWaveMultiplier, waveDamageMultiplier, whirlwindProfile, SKILL_BY_ID, SKILL_DEFS, type SkillDef, type SkillId } from "@/game/skills";
import { clickDamage, type GameState } from "@/game/useGameState";
import { campaignWave } from "@/game/campaignWave";
import { talentCooldownReduction } from "@/game/campaignTalents";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface Props {
  campaign?: boolean;
  state: GameState;
  onCast: (id: SkillId) => void;
  visibleSkills?: readonly SkillId[];
}

function fmtSec(ms: number) {
  const s = ms / 1000;
  return Number.isInteger(s) ? `${s}s` : `${s.toFixed(1)}s`;
}

const decimalSeconds = new Intl.NumberFormat("pl-PL", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function countdown(ms: number, precision: 100 | 1000) {
  const seconds = Math.ceil(ms / precision) * precision / 1000;
  return precision === 100 ? decimalSeconds.format(seconds) : String(seconds);
}

function SkillTooltipBody({
  def,
  locked,
  active,
  cd,
  cdSec,
  readyPct,
  activeSec,
}: {
  def: SkillDef;
  locked: boolean;
  active: boolean;
  cd: boolean;
  cdSec: string;
  readyPct: number;
  activeSec: string;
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
          <dt>Odnowienie</dt>
          <dd>{fmtSec(def.cdMs)}</dd>
        </div>
        <div>
          <dt>Koszt</dt>
          <dd>Brak</dd>
        </div>
        <div>
          <dt>Wymagany poziom</dt>
          <dd>{def.unlockLevel}</dd>
        </div>
        <div>
          <dt>Status</dt>
          <dd className={locked ? "is-locked" : active ? "is-active" : cd ? "is-cd" : "is-ready"}>
            {locked
              ? `🔒 Zablokowana do poziomu ${def.unlockLevel}`
              : active
              ? `✨ Pozostało ${activeSec} s`
              : cd
              ? `⏳ Za ${cdSec} s (${readyPct}% gotowości)`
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

export function SkillBar({ state, onCast, visibleSkills, campaign }: Props) {
  const [now, setNow] = useState(() => Date.now());
  const terrainWaveBonus = goldenWaveMultiplier(state) / 8;
  const wave = campaign && state.level >= SKILL_BY_ID.fala.unlockLevel &&
    state.skills.fala.cdUntil <= now ? campaignWave(state, now, clickDamage(state)) : null;
  const waveBonus = (wave?.multiplier ?? waveDamageMultiplier(state, now)) / 8;
  const bonuses = wave && [
    wave.effects, wave.port && "Port +20%", wave.lake && "Rusałka −3 s", wave.street && "Furia +1 s",
    wave.vortex && "Pod prąd +15%", wave.tide && "Przypływ −4 s",
  ].filter(Boolean).join(" · ");
  const bar = useRef<HTMLDivElement>(null);
  const previousTime = useRef(now);
  useEffect(() => {
    const before = previousTime.current;
    previousTime.current = now;
    if (now === before || now - before > 500 || document.hidden || shouldReduceMotion()) return;
    for (const { id } of SKILL_DEFS) {
      const { cdUntil } = state.skills[id];
      if (before < cdUntil && cdUntil <= now) {
        bar.current?.querySelector(`[data-skill="${id}"].skill-ready .skill-icon`)?.animate(
          [{ transform: "scale(.85)" }, { transform: "scale(1.22)" }, { transform: "scale(1)" }],
          { duration: 300, easing: "ease-out" },
        );
      }
    }
  }, [now, state.skills]);
  const [openId, setOpenId] = useState<SkillId | null>(null);
  const pressTimer = useRef<number | null>(null);
  const [gesture] = useState(createCombatGesture);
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
    window.addEventListener("pageshow", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("pageshow", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [latestDeadline]);

  // Zamykanie tooltipa dotykowego po tapnięciu poza paskiem / Esc / scrollu
  useEffect(() => {
    if (!openId) return;
    const close = () => setOpenId(null);
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("pointerdown", close);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("keydown", onKey);
    };
  }, [openId]);

  useEffect(() => {
    const cancel = () => {
      gesture.onPointerCancel();
      if (pressTimer.current !== null) window.clearTimeout(pressTimer.current);
      pressTimer.current = null;
      setOpenId(null);
    };
    const stop = observeCombatInterruptions(cancel);
    return () => {
      stop();
      if (pressTimer.current !== null) window.clearTimeout(pressTimer.current);
    };
  }, [gesture]);

  const startPress = (id: SkillId, button: HTMLButtonElement) => {
    if (pressTimer.current) window.clearTimeout(pressTimer.current);
    pressTimer.current = window.setTimeout(() => {
      gesture.onPointerCancel();
      button.focus({ preventScroll: true });
      setOpenId(id);
    }, 380);
  };
  const endPress = () => {
    if (pressTimer.current) { window.clearTimeout(pressTimer.current); pressTimer.current = null; }
  };

  return (
    <TooltipProvider delayDuration={150}>
      <div ref={bar} className={`skill-bar grid gap-2 mb-2 ${visibleSkills?.length === 2 ? "grid-cols-2" : "grid-cols-3"}`} role="toolbar" aria-label="Umiejętności">
        {SKILL_DEFS.filter(def => !visibleSkills || visibleSkills.includes(def.id)).map((base) => {
          const wind = base.id === "wir" ? whirlwindProfile(now < state.skills.wir.activeUntil
            ? state.skills.wir.whirlwindStyle : campaign ? state.whirlwindStyle : undefined) : undefined;
          const styled = wind && wind.id !== "base" ? { ...base, durationMs: wind.durationMs, desc: wind.description } : base;
          const opening = campaign && openingEvolution(state, base.id, now);
          const chain = campaign && now >= state.skills[base.id].cdUntil && activeChain(state, base.id, now);
          const reduction = campaign ? talentCooldownReduction(state, base.id) + (chain ? chain.ms : 0) : 0;
          const def = base.id === "fala" && wave ? { ...styled, cdMs: wave.cooldown,
            desc: [`Teraz: ${wave.damage} obrażeń.`, wave.hint, bonuses, styled.desc].filter(Boolean).join(" ") }
            : reduction || opening ? { ...styled, cdMs: base.cdMs - reduction,
              desc: [opening && opening.name + " · " + opening.cue, chain && chain.name + " · " + chain.text, styled.desc].filter(Boolean).join(" ") } : styled;
          const rt = state.skills[def.id];
          const locked = state.level < def.unlockLevel;
          const active = !locked && now < rt.activeUntil;
          const cd = !locked && now < rt.cdUntil;
          const cdLeft = Math.max(0, rt.cdUntil - now);
          const cdPct = cd ? Math.min(1, cdLeft / def.cdMs) : 0;
          const readyPct = Math.round((1 - cdPct) * 100);
          const activePct = active && def.durationMs > 0
            ? Math.min(100, Math.round(((rt.activeUntil - now) / def.durationMs) * 100))
            : 0;
          const cdSec = countdown(cdLeft, cdLeft < 3000 ? 100 : 1000);
          const activeSec = countdown(Math.max(0, rt.activeUntil - now), 100);

          const Icon = locked ? LockKeyhole : { furia: Zap, fala: Waves, wir: Tornado }[def.id];
          const waveReady = def.id === "fala" && terrainWaveBonus === 2 && !locked && !cd;
          const amplified = def.id === "fala" && terrainWaveBonus === 1.5 && !locked && !cd;
          const cls =
            "skill-btn " +
            (locked ? "skill-locked " : "") +
            (active ? "skill-active " : "") +
            (cd && !active ? "skill-cd " : "") +
            (!locked && !cd && !active ? "skill-ready " : "");

          const aria = locked
            ? `${def.name}. Wymagany poziom ${def.unlockLevel}. ${def.desc} Odnowienie ${fmtSec(def.cdMs)}.`
            : active
            ? `${def.name}. Pozostały czas działania ${activeSec} s. ${def.desc}`
            : cd
            ? `${def.name}. Odnowienie za ${cdSec} s, gotowość ${readyPct} procent. ${def.desc}`
            : `${def.name}. Gotowe do użycia. ${def.desc} Czas trwania ${def.durationMs > 0 ? fmtSec(def.durationMs) : "natychmiastowy"}, odnowienie ${fmtSec(def.cdMs)}.`;

          return (
            <Tooltip
              key={def.id}
              open={openId === def.id}
              onOpenChange={open => setOpenId(current => open ? def.id : current === def.id ? null : current)}
            >
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={event => {
                    if (!gesture.acceptClick(event.detail, event.currentTarget)) {
                      event.preventDefault();
                      return;
                    }
                    if (locked || cd || active) {
                      event.preventDefault();
                      setOpenId(def.id);
                      return;
                    }
                    onCast(def.id);
                  }}
                  aria-disabled={locked || cd || active}
                  aria-label={def.id === "fala" && !locked && !cd && waveBonus > 1
                    ? `${aria} Mnożnik Fali ×${waveBonus.toLocaleString("pl-PL")}.` : aria}
                  aria-keyshortcuts={def.hotkey.toLowerCase()}
                  className={cls} data-skill={def.id} data-boss-window={waveReady || undefined}
                  data-ultimate={def.id === "fala" ? wave?.finisher : undefined}
                  data-wave-lethal={def.id === "fala" && wave?.lethal || undefined}
                  data-enemy-window={amplified || undefined}
                  onPointerDown={event => {
                    if (!event.isPrimary || event.button !== 0) return;
                    gesture.onPointerDown(event);
                    if (event.pointerType === "touch") startPress(def.id, event.currentTarget);
                  }}
                  onPointerMove={event => {
                    if (event.isPrimary && gesture.onPointerMove(event)) endPress();
                  }}
                  onPointerUp={event => {
                    if (!event.isPrimary) return;
                    gesture.onPointerUp(event);
                    endPress();
                  }}
                  onPointerCancel={event => {
                    if (!event.isPrimary) return;
                    gesture.onPointerCancel();
                    endPress();
                  }}
                  onLostPointerCapture={event => {
                    if (gesture.onLostPointerCapture(event.pointerId)) endPress();
                  }}
                >
                  <span className="skill-icon" aria-hidden><Icon size={18} /></span>
                  <span className="skill-meta">
                    <span className="skill-name"><span className="sm:hidden">{{ furia: "Furia", fala: "Fala", wir: "Wir" }[def.id]}</span><span className="hidden sm:inline">{def.name}</span></span>
                    <span className="skill-sub">
                      {locked
                        ? `Poz. ${def.unlockLevel}`
                        : active
                        ? <>Trwa <strong className="skill-cd-seconds">{activeSec} s</strong></>
                        : cd
                        ? <>Za <strong className="skill-cd-seconds">{cdSec} s</strong><span className="skill-cd-percent hidden sm:inline"> · {readyPct}%</span></>
                        : opening && !chain ? opening.cue
                        : chain ? `Gotowe −${chain.ms / 1000} s`
                        : def.id === "fala" && wave?.lethal ? "Dobij!"
                        : def.id === "fala" && wave?.finisher ? finishers[wave.finisher].cue
                        : def.id === "fala" && wave?.windRefund ? "Sztorm!"
                        : def.id === "fala" && wave && wave.preview !== null ? `→ ${wave.preview}% HP`
                        : def.id === "fala" && waveBonus > 1 ? `Gotowe ×${waveBonus.toLocaleString("pl-PL", {maximumFractionDigits:2})}` : "Gotowe"}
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
                  activeSec={activeSec}
                />
              </TooltipContent>
            </Tooltip>
          );
        })}
      </div>
    </TooltipProvider>
  );
}
