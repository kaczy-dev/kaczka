import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { useGameState } from "@/game/useGameState";
import { ZONES, zoneTier, MOBS_PER_BOSS, xpForLevel } from "@/game/data";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import swampArena from "@/assets/arena-gold.jpg";
import { SzczecinBackdrop } from "@/components/SzczecinScene";
import { LuczniczaCorner } from "@/components/LuczniczaCorner";
import duckHero from "@/assets/duck-hero-gold.webp";
import { DropReveal } from "@/components/DropReveal";
import { BarTooltip } from "@/components/BarTooltip";
import { XpBar } from "@/components/XpBar";
import { useHotkeys } from "@/hooks/useHotkeys";
import { useRestartableAnimation } from "@/hooks/useRestartableAnimation";
import { useAutoRankSubmit } from "@/hooks/useAutoRankSubmit";
import { SkillBar } from "@/components/SkillBar";
import { FirstRoundHint } from "@/components/FirstRoundHint";
import { MobAffixChip } from "@/components/MobAffixChip";
import { bossEffect, CombatTargetArt } from "@/components/CombatTargetArt";
import { ZoneAtlas } from "@/components/ZoneAtlas";
import { CombatDamage } from "@/components/CombatDamage";
import { shouldReduceMotion } from "@/lib/reducedMotion";
import { RoundProgress } from "@/components/RoundProgress";
import { ExpeditionSummary } from "@/components/ExpeditionSummary";
import { CombatRewardFeedback } from "@/components/CombatRewardFeedback";
import { OfflineSummaryModal } from "@/components/OfflineSummaryModal";

export const Route = createFileRoute("/battle")({
  head: () => ({
    meta: [
      { title: "Kaczygang — Arena Walki" },
      { name: "description", content: "Walcz na szczecińskich arenach Kaczygangu, zdobywaj łupy i pokonuj bossów." },
    ],
  }),
  component: BattlePage,
});

interface FloatNum { id: number; value: number; x: number; y: number; kind: "hit" | "crit" | "combo" | "player" | "reward"; text?: string }
interface Particle { id: number; angle: number; dist: number; emoji: string }

function BattlePage() {
  const { state, dispatch, performClick, clickDmg, dps, critChance, critMult } = useGameState();
  useAutoRankSubmit(state);
  const navigate = useNavigate();
  const [floats, setFloats] = useState<FloatNum[]>([]);
  const [criticalHit, setCriticalHit] = useState(0);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [mobShake, restartMobShake] = useRestartableAnimation();
  const [playerHit, setPlayerHit] = useState(false);
  const [slashKey, setSlashKey] = useState(0);
  const [screenFlash, setScreenFlash] = useState(false);
  const [popKey, setPopKey] = useState(0);
  const [combo, setCombo] = useState(0);
  const [reward, setReward] = useState<{ text: string; key: number } | null>(null);

  const comboTimer = useRef<number | null>(null);
  const lastKillsRef = useRef(state.totals.kills);
  const lastBossKillsRef = useRef(state.totals.bossKills);
  const lastLoadRef = useRef(state.lastSavedTs);
  const lastLevelRef = useRef({ level: state.level, savedAt: state.lastSavedTs });
  const attackBtnRef = useRef<HTMLButtonElement>(null);
  const dismissDrop = useCallback(() => dispatch({ type: "dismissDrop" }), [dispatch]);

  const zone = ZONES[state.zoneId];
  const isBoss = state.mobIndex === MOBS_PER_BOSS - 1;
  const currentMob = isBoss ? zone.boss : zone.mobs[state.mobIndex % zone.mobs.length];
  const xpNeed = xpForLevel(state.level);
  const hpPct = (state.mobHp / state.mobMaxHp) * 100;

  // Animuj wejście celu także przy zmianie strefy.
  useEffect(() => {
    if (!shouldReduceMotion()) setPopKey(k => k + 1);
  }, [state.mobIndex, state.zoneId]);

  useEffect(() => {
    const loadedSave = state.lastSavedTs !== lastLoadRef.current;
    const killed = state.totals.kills > lastKillsRef.current;
    const wasBoss = state.totals.bossKills > lastBossKillsRef.current;
    lastKillsRef.current = state.totals.kills;
    lastBossKillsRef.current = state.totals.bossKills;
    lastLoadRef.current = state.lastSavedTs;
    if (killed && !loadedSave && !shouldReduceMotion()) {
      // Particle burst for kill
      const emojis = wasBoss ? ["💥","🪙","💎","🎁","✨","⭐"] : ["🪙","✨","🪶","💨"];
      const newParticles: Particle[] = Array.from({ length: wasBoss ? 18 : 10 }, (_, i) => ({
        id: Date.now() + i + Math.random(),
        angle: (Math.PI * 2 * i) / (wasBoss ? 18 : 10) + Math.random() * 0.5,
        dist: 80 + Math.random() * (wasBoss ? 120 : 60),
        emoji: emojis[Math.floor(Math.random() * emojis.length)],
      }));
      setParticles(p => [...p, ...newParticles]);
      setTimeout(() => {
        setParticles(p => p.filter(np => !newParticles.find(x => x.id === np.id)));
      }, 1200);

    }
  }, [state.lastSavedTs, state.totals.kills, state.totals.bossKills]);

  // Level up reward
  useEffect(() => {
    const before = lastLevelRef.current;
    lastLevelRef.current = { level: state.level, savedAt: state.lastSavedTs };
    if (state.lastSavedTs === before.savedAt && state.level > before.level) {
      const key = Date.now();
      setReward({ text: `⬆️ Poziom ${state.level} (+${state.level - before.level} pkt)`, key });
      setTimeout(() => setReward(current => current?.key === key ? null : current), 2000);
    }
  }, [state.lastSavedTs, state.level]);

  // Mob counter-attack visual every ~3s
  useEffect(() => {
    const id = setInterval(() => {
      if (state.mobHp <= 0 || shouldReduceMotion()) return;
      setPlayerHit(true);
      setScreenFlash(true);
      const fid = Date.now() + Math.random();
      const cdmg = Math.max(1, Math.round(2 + zoneTier(zone) * 1.5 + (isBoss ? 5 : 0)));
      setFloats(f => [...f, { id: fid, value: cdmg, x: 50, y: 70, kind: "player" }]);
      setTimeout(() => setPlayerHit(false), 350);
      setTimeout(() => setScreenFlash(false), 200);
      setTimeout(() => setFloats(f => f.filter(x => x.id !== fid)), 1000);
    }, 3000);
    return () => clearInterval(id);
  }, [state.mobHp, state.zoneId, isBoss]);

  function attack() {
    const newCombo = combo + 1;
    setCombo(newCombo);
    if (comboTimer.current) window.clearTimeout(comboTimer.current);
    comboTimer.current = window.setTimeout(() => setCombo(0), 1500);
    const { dmg, crit } = performClick(newCombo);
    const animate = !shouldReduceMotion();
    if (animate) {
      if (crit) setCriticalHit(sequence => sequence + 1);
      restartMobShake(250);
      setSlashKey(k => k + 1);
    }
    const id = Date.now() + Math.random();
    const hit: FloatNum = {
      id, value: dmg,
      x: animate ? 30 + Math.random() * 40 : 50, y: 25,
      kind: crit ? "crit" : "hit",
    };
    const comboMilestone = newCombo % 5 === 0;
    setFloats(previous => {
      const recent = animate ? previous.slice(-4) : previous.filter(float => float.kind === "combo" && !comboMilestone);
      return [...recent, hit];
    });
    if (comboMilestone) {
      const cid = id + 1;
      setFloats(f => [...f, { id: cid, value: 0, x: 50, y: 10, kind: "combo", text: `${newCombo}× COMBO!` }]);
      setTimeout(() => setFloats(f => f.filter(x => x.id !== cid)), 1100);
    }
    setTimeout(() => setFloats(previous =>
      previous.some(float => float.id === id) ? previous.filter(float => float.id !== id) : previous
    ), 1000);
  }

  // Hotkeys for full keyboard play
  useHotkeys({
    " ": () => attack(),
    enter: () => attack(),
    escape: () => navigate({ to: "/" }),
    h: () => navigate({ to: "/" }),
    q: () => dispatch({ type: "castSkill", id: "furia" }),
    w: () => dispatch({ type: "castSkill", id: "fala" }),
    t: () => dispatch({ type: "castSkill", id: "wir" }),
    "/": () => attackBtnRef.current?.focus(),
  });

  return (
    <main id="main-content" className={`mobile-battle-shell min-h-screen px-3 py-4 max-w-2xl mx-auto relative ${screenFlash ? "screen-flash" : ""}`}>
      <CombatRewardFeedback state={state} onTravel={(zoneId) => {
        dispatch({ type: "selectZone", zoneId });
        attackBtnRef.current?.focus();
      }} />
      {/* Top bar */}
      <header className="battle-header flex items-center justify-between gap-2 mb-3">
        <Link to="/" className="inline-flex min-h-11 items-center text-sm text-muted-foreground hover:text-primary transition-colors">
          ← Wróć
        </Link>
        <h1 className="font-display text-xl sm:text-2xl text-primary tracking-wider drop-shadow-[0_0_12px_oklch(0.72_0.13_135/0.6)]">
          ⚔️ ARENA
        </h1>
        <Badge variant="secondary" className="text-xs sm:text-base px-2 sm:px-3 py-1 gold-badge">
          <span className="text-gold mr-1">🪙</span>{state.gold}
        </Badge>
      </header>

      {/* Player + XP */}
      <div className="battle-xp grid grid-cols-[auto_1fr_auto] items-center gap-3 mb-3">
        <span className="font-display text-lg whitespace-nowrap text-foreground">Lvl {state.level}</span>
        <div>
          <BarTooltip
            title="Doświadczenie"
            current={state.xp}
            max={xpNeed}
            remainingLabel="Do następnego lvl"
            extraRows={[
              { label: "Następny poziom", value: `Lvl ${state.level + 1}`, accent: "primary" },
              { label: "Punkty staty", value: `${state.unspentPoints}`, accent: "gold" },
            ]}
          >
            <XpBar level={state.level} xp={state.xp} />
          </BarTooltip>
          <div className="text-[11px] text-foreground/70 text-right mt-0.5 tabular-nums font-medium">{state.xp}/{xpNeed} xp</div>
        </div>
        {combo >= 2 && (
          <span className={`font-display text-lg combo-chip ${combo >= 10 ? "combo-fire" : ""}`}>
            {combo}× 🔥
          </span>
        )}
      </div>

      {/* Battle Stage */}
      <Card className="battle-card relative overflow-hidden mb-4 border-moss/50 bg-card/70 backdrop-blur shadow-[0_0_40px_oklch(0.30_0.08_145/0.5)]" data-city-arena={zone.landmark}>
        {!zone.landmark && (
          <>
            <div
              className="absolute inset-0 pointer-events-none bg-cover bg-center opacity-80"
              style={{ backgroundImage: `url(${swampArena})` }}
            />
            <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-card/60 via-transparent to-card/85" />
            <div className="absolute inset-0 pointer-events-none firefly-layer" />
          </>
        )}

        <div className="arena-heading">
        <div className="battle-readings battle-location relative px-4 pt-2 pb-2 flex items-center justify-between text-xs">
          <ZoneAtlas currentZoneId={zone.id} cityStamps={state.cityStamps} unlockedZone={state.unlockedZone} onSelect={zoneId => dispatch({ type: "selectZone", zoneId })} />
          <span className="battle-mob-count">Mob {state.mobIndex + 1}/{MOBS_PER_BOSS}</span>
          <span className="battle-auto-dps">Auto: <b className="text-primary">{dps}</b> dps</span>
        </div>
        <div className="battle-readings relative px-3 pb-2">
          <RoundProgress {...state.round} isBoss={isBoss} />
        </div>

        </div>
        <div className="battle-combat">
          <div className="battle-target-stage relative min-h-40 sm:min-h-64 flex flex-col items-center justify-center">
            <SzczecinBackdrop zone={zone} isBoss={isBoss} />
            {zone.landmark === "lucznicza" && <LuczniczaCorner />}
            {/* particles */}
            {particles.map(p => (
              <span
                key={p.id}
                className="absolute text-2xl pointer-events-none particle"
                style={{
                  left: "50%", top: "45%",
                  ["--dx" as any]: `${Math.cos(p.angle) * p.dist}px`,
                  ["--dy" as any]: `${Math.sin(p.angle) * p.dist}px`,
                }}
              >
                {p.emoji}
              </span>
            ))}

            {floats.filter(f => f.kind !== "player").map(f => (
              <CombatDamage
                key={f.id}
                kind={f.kind === "crit" || f.kind === "combo" ? f.kind : "hit"}
                x={f.x}
                y={`${f.y}%`}
                value={f.value}
                text={f.text}
              />
            ))}

            {/* Slash */}
            <div key={`slash-${slashKey}`} className="absolute inset-0 pointer-events-none flex items-center justify-center">
              {slashKey > 0 && <div className="slash-fx" />}
            </div>

            {/* Reward banner */}
            {reward && (
              <div key={reward.key} role="status" className="reward-banner pointer-events-none absolute inset-x-2 top-3 z-10 mx-auto w-fit rounded-md px-4 py-2 text-center font-display text-base">
                {reward.text}
              </div>
            )}

            <button
              onClick={attack}
              aria-label={`Atakuj ${currentMob.name}`}
            className={`relative touch-manipulation text-7xl sm:text-[7rem] leading-none transition-transform active:scale-95 cursor-pointer ${mobShake && !(isBoss && bossEffect(zone.id)) ? "animate-shake" : ""} ${isBoss ? "boss-aura" : ""}`}
            >
              <span className="absolute inset-0 blur-2xl opacity-60" aria-hidden>{currentMob.emoji}</span>
              <CombatTargetArt state={state} mob={currentMob} popKey={popKey} criticalHit={criticalHit} />
            </button>
            <div className={`battle-target-name relative mt-2 font-display text-xl ${isBoss ? "is-boss" : ""}`}>
              {isBoss && "👑 "}{currentMob.name}
            </div>
            {state.mobAffix && <MobAffixChip affix={state.mobAffix} className="relative mt-1" />}
          </div>


          <div className="battle-controls relative">
            {/* Mob HP bar */}
            <div className="battle-hp relative px-4 pb-4">
              <BarTooltip
                title={`HP: ${currentMob.name}`}
                current={state.mobHp}
                max={state.mobMaxHp}
                remainingLabel="Do pokonania"
                extraRows={[
                  { label: "Typ", value: isBoss ? "👑 Boss" : "Mob", accent: isBoss ? "destructive" : "muted" },
                  { label: "Klik", value: `${clickDmg} dmg`, accent: "primary" },
                  { label: "Auto DPS", value: `${dps}/s`, accent: "gold" },
                  { label: "Klików do K.O.", value: `${Math.max(1, Math.ceil(state.mobHp / Math.max(1, clickDmg)))}`, accent: "destructive" },
                ]}
              >
                <span aria-hidden="true" className={`relative block h-7 rounded-full overflow-hidden border border-border/80 hp-track ${hpPct < 25 && state.mobHp > 0 ? "hp-alert" : ""}`}>
                  <span
                    className={`absolute inset-y-0 left-0 rounded-full transition-[width] duration-300 ease-out ${
                      isBoss ? "hp-bar-boss" : "hp-bar-normal"
                    } ${hpPct < 25 ? "hp-bar-low" : ""}`}
                    style={{ width: `${hpPct}%` }}
                  />
                  <span className="absolute inset-0 hp-shine pointer-events-none rounded-full" />
                  <span className="absolute inset-0 grid place-items-center">
                    <span className="enemy-hp-value tabular-nums">{state.mobHp.toLocaleString()} / {state.mobMaxHp.toLocaleString()} HP</span>
                  </span>
                </span>
              </BarTooltip>
              {hpPct < 25 && state.mobHp > 0 && (
                <div className="absolute left-1/2 -translate-x-1/2 -top-2 hp-warn-label text-[11px] font-display tracking-widest px-3 py-0.5 rounded-full pointer-events-none z-10">
                  ⚠ KRYTYCZNE HP
                </div>
              )}
            </div>
            <div className="battle-attack relative px-3 pb-3">
              <Button
                id="arena-attack"
                ref={attackBtnRef}
                onClick={attack}
                size="lg"
                className="w-full touch-manipulation font-display text-xl sm:text-2xl tracking-widest h-14 sm:h-16 attack-btn"
              >
                ⚔️ ATAKUJ
              </Button>
            </div>
            <div className="battle-skills px-3">
              <SkillBar state={state} onCast={(id) => dispatch({ type: "castSkill", id })} />
            </div>
          </div>
        </div>
        <div className="battle-expedition relative px-3 pb-2">
          <Link
            to="/"
            search={{ panel: "quests" }}
            className="flex min-h-11 flex-wrap items-center justify-between gap-x-2 rounded-md border border-border/70 bg-background/70 px-2 text-xs hover:bg-background"
          >
            <ExpeditionSummary expedition={state.expedition} roundsWon={state.totals.roundsWon} />
          </Link>
        </div>
      </Card>

      {/* Player */}
      <Card className="relative overflow-hidden mb-3 border-moss/50 bg-card/70 backdrop-blur">
        <div className="relative flex items-center gap-3 p-3">
          <div className={`relative shrink-0 ${playerHit ? "animate-player-hit" : ""}`}>
            <div className="absolute -inset-2 rounded-full bg-primary/20 blur-xl" />
            <img
              src={duckHero}
              alt="Kaczy Bohater"
              loading="lazy"
              width={72}
              height={72}
              className="relative w-18 h-18 object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.6)]"
              style={{ width: 72, height: 72 }}
            />
            {playerHit && <span className="absolute -top-2 -right-2 text-2xl animate-float-up">💥</span>}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-display text-lg truncate">Kaczy Bohater</span>
              <span className="text-xs text-muted-foreground whitespace-nowrap">⚔️ {clickDmg} · 🏹 {dps}/s</span>
            </div>
            <div className="text-xs text-muted-foreground mt-0.5">
              💪 {state.stats.strength} · 🏹 {state.stats.dexterity} · ❤️ {state.stats.vitality}
            </div>
            {floats.filter(f => f.kind === "player").map(f => (
              <span
                key={f.id}
                className="absolute left-12 top-2 text-xl font-display text-destructive pointer-events-none animate-float-up drop-shadow-[0_0_8px_oklch(0.58_0.22_25)]"
              >
                -{f.value}
              </span>
            ))}
          </div>
        </div>
      </Card>

      {/* Attack button */}
      <FirstRoundHint state={state} onEquip={(itemId) => {
        dispatch({ type: "equip", itemId });
        attackBtnRef.current?.focus();
      }} />
      <p className="text-center text-xs text-muted-foreground mt-2">
        {Math.round(critChance * 100)}% bazowej szansy na krytyk (×{critMult.toFixed(2)}) · Premia za każde 5 trafień w serii
        <span className="hidden sm:inline"> · ⌨️ <kbd className="px-1 border border-border rounded">Q/W/T</kbd> umiejętności, <kbd className="px-1 border border-border rounded">Esc</kbd> powrót</span>
      </p>

      <DropReveal
        state={state}
        drop={state.offlineSummary ? null : state.lastDrop}
        onClose={dismissDrop}
        onEquip={(id) => dispatch({ type: "equip", itemId: id })}
        attackButtonRef={attackBtnRef}
      />
      <OfflineSummaryModal
        state={state}
        onClose={() => dispatch({ type: "dismissOffline" })}
        onOpenQuests={() => { void navigate({ to: "/", search: { panel: "quests" } }); }}
      />
    </main>
  );
}
