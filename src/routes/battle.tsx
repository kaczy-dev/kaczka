import { useCombatCombo } from "@/hooks/useCombatCombo";
import { ComboMeter } from "@/components/ComboMeter";
import type { Counter } from "@/game/bossReaction";
import { SettingsDialog } from "@/components/SettingsDialog";
import { useMobileCombat } from "@/hooks/use-mobile";
import { combatNumber } from "@/game/combatNumber";
import { portowcyDopingActive } from "@/game/cityCombatEvents";
import { ArrowUp, Coins, Swords, X } from "lucide-react";
import { compactCombat, useAttackButton, useDamageBurst } from "@/hooks/useCombatInput";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { comboWindowMs, useGameState } from "@/game/useGameState";
import { ZONES, zoneTier, MOBS_PER_BOSS, xpForLevel } from "@/game/data";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import swampArena from "@/assets/arena-gold.jpg";
import { SzczecinBackdrop } from "@/components/SzczecinScene";
import { CityDiscovery } from "@/components/CityDiscovery";
import { LuczniczaCorner } from "@/components/LuczniczaCorner";
import duckHero from "@/assets/duck-hero-gold.webp";
import { BarTooltip } from "@/components/BarTooltip";
import { XpBar } from "@/components/XpBar";
import { useHotkeys } from "@/hooks/useHotkeys";
import { useRestartableAnimation } from "@/hooks/useRestartableAnimation";
import { useAutoRankSubmit } from "@/hooks/useAutoRankSubmit";
import { SkillBar } from "@/components/SkillBar";
import { FirstRoundHint } from "@/components/FirstRoundHint";
import { CombatTargetStatus } from "@/components/CombatTargetStatus";
import { bossEffect, CombatTargetArt } from "@/components/CombatTargetArt";
import { BossDodge, BossReactionCue } from "@/components/BossReaction";
import { DodgeTraining } from "@/components/DodgeTraining";
import { StreetWalkLink } from "@/components/StreetWalkLink";
import { useBossReaction } from "@/hooks/useBossReaction";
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

interface Particle { id: number; angle: number; dist: number; emoji: string }

function HeroPortrait() {
  const frame = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setVisible(true);
      observer.disconnect();
    }, { rootMargin: "0px 0px 32px 0px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <span ref={frame} className="relative block size-[72px]" aria-hidden="true">
      {visible && <img src={duckHero} alt="" width={72} height={72}
        className="size-full object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.6)]" />}
    </span>
  );
}

function BattlePage() {
  const { state, dispatch, loaded, performClick, clickDmg, dps, critChance, critMult } = useGameState();
  useAutoRankSubmit(state);
  const navigate = useNavigate();
  const [counterDamage, setCounterDamage] = useState(0);
  const [criticalHit, setCriticalHit] = useState(0);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [mobShake, restartMobShake] = useRestartableAnimation();
  const [playerHit, setPlayerHit] = useState(false);
  const [slashKey, setSlashKey] = useState(0);
  const [screenFlash, setScreenFlash] = useState(false);
  const [popKey, setPopKey] = useState(0);
  const [reward, setReward] = useState<{ level: number; points: number; key: number } | null>(null);

  const lastKillsRef = useRef(state.totals.kills);
  const lastBossKillsRef = useRef(state.totals.bossKills);
  const lastLoadRef = useRef(state.lastSavedTs);
  const lastLevelRef = useRef({ level: state.level, savedAt: state.lastSavedTs });
  const attackBtnRef = useRef<HTMLButtonElement>(null);
  const dismissDrop = useCallback(() => dispatch({ type: "dismissDrop" }), [dispatch]);

  const zone = ZONES[state.zoneId];
  const selectZone = useCallback((zoneId: number) => dispatch({ type: "selectZone", zoneId }), [dispatch]);
  const isBoss = state.mobIndex === MOBS_PER_BOSS - 1;
  const currentMob = isBoss ? zone.boss : zone.mobs[state.mobIndex % zone.mobs.length];
  const xpNeed = xpForLevel(state.level);
  const mobile = useMobileCombat();

  useEffect(() => {
    function resetCombat() {
      setReward(null);
      setParticles([]);
      setScreenFlash(false);
      setCounterDamage(0);
      setPlayerHit(false);
    }
    resetCombat();
    document.addEventListener("visibilitychange", resetCombat);
    return () => document.removeEventListener("visibilitychange", resetCombat);
  }, [state.zoneId, state.lastSavedTs]);

  // Animuj wejście celu także przy zmianie strefy.
  useEffect(() => {
    setParticles([]);
    setSlashKey(0);
    if (!shouldReduceMotion()) setPopKey(k => k + 1);
  }, [state.mobIndex, state.zoneId]);

  useEffect(() => {
    const loadedSave = state.lastSavedTs !== lastLoadRef.current;
    const killed = state.totals.kills > lastKillsRef.current;
    const wasBoss = state.totals.bossKills > lastBossKillsRef.current;
    lastKillsRef.current = state.totals.kills;
    lastBossKillsRef.current = state.totals.bossKills;
    lastLoadRef.current = state.lastSavedTs;
    if (killed && !loadedSave && !mobile && !shouldReduceMotion()) {
      // Particle burst for kill
      const emojis = wasBoss ? ["💥","🪙","💎","🎁","✨","⭐"] : ["🪙","✨","🪶","💨"];
      const newParticles: Particle[] = Array.from({ length: wasBoss ? 18 : 10 }, (_, i) => ({
        id: Date.now() + i + Math.random(),
        angle: (Math.PI * 2 * i) / (wasBoss ? 18 : 10) + Math.random() * 0.5,
        dist: 80 + Math.random() * (wasBoss ? 120 : 60),
        emoji: emojis[Math.floor(Math.random() * emojis.length)],
      }));
      setParticles(newParticles);
    }
  }, [state.lastSavedTs, state.totals.kills, state.totals.bossKills, mobile]);

  useEffect(() => {
    if (!particles.length) return;
    const timer = window.setTimeout(() => setParticles([]), 1200);
    return () => window.clearTimeout(timer);
  }, [particles]);

  // Level up reward
  useEffect(() => {
    const before = lastLevelRef.current;
    lastLevelRef.current = { level: state.level, savedAt: state.lastSavedTs };
    if (state.lastSavedTs === before.savedAt && state.level > before.level) {
      const key = Date.now();
      setReward({ level: state.level, points: state.level - before.level, key });
    }
  }, [state.lastSavedTs, state.level]);

  useEffect(() => {
    if (!reward || mobile) return;
    const timer = window.setTimeout(() => setReward(null), 2000);
    return () => window.clearTimeout(timer);
  }, [reward, mobile]);

  // Mob counter-attack visual every ~3s
  useEffect(() => {
    setPlayerHit(false);
    setScreenFlash(false);
    setCounterDamage(0);
    let hitTimer: number;
    let flashTimer: number;
    let damageTimer: number;
    const id = setInterval(() => {
      if (document.hidden || shouldReduceMotion()) return;
      setPlayerHit(true);
      setScreenFlash(true);
      const cdmg = Math.max(1, Math.round(2 + zoneTier(zone) * 1.5 + (isBoss ? 5 : 0)));
      setCounterDamage(cdmg);
      hitTimer = window.setTimeout(() => setPlayerHit(false), 350);
      flashTimer = window.setTimeout(() => setScreenFlash(false), 200);
      damageTimer = window.setTimeout(() => setCounterDamage(0), 1000);
    }, 3000);
    return () => {
      clearInterval(id);
      window.clearTimeout(hitTimer);
      window.clearTimeout(flashTimer);
      window.clearTimeout(damageTimer);
    };
  }, [zone, state.totals.kills, isBoss]);

  const windowMs = comboWindowMs(state.stats.vitality);
  const { combo, registerHit } = useCombatCombo(`${state.zoneId}:${state.mobIndex}:${state.totals.kills}:${state.lastSavedTs}`, windowMs);
  const reaction = useBossReaction(state, strike);
  const attack = reaction.attack;
  const attackInput = useAttackButton(attack, reaction.phase === "idle" ? reaction.encounter : undefined);
  const { burst, showDamage } = useDamageBurst(state.zoneId, state.totals.kills);

  function strike(counter: Counter) {
    const { dmg, crit, finisher } = performClick(registerHit(), counter);
    const animate = !shouldReduceMotion();
    if (animate) {
      if (crit) setCriticalHit(sequence => sequence + 1);
      if (isBoss && !bossEffect(zone.id)) restartMobShake(250);
      if (!compactCombat()) setSlashKey(k => k + 1);
    }
    showDamage(dmg, crit, Boolean(counter && counter !== "exposed"), finisher);
  }


  // Hotkeys for full keyboard play
  useHotkeys({
    " ": () => attack(),
    enter: () => attack(),
    escape: () => navigate({ to: "/" }),
    h: () => navigate({ to: "/" }),
    q: () => dispatch({ type: "castSkill", id: "furia" }),
    w: () => dispatch({ type: "castSkill", id: "fala" }),
    d: reaction.dodge,
    t: () => dispatch({ type: "castSkill", id: "wir" }),
    "/": () => attackBtnRef.current?.focus(),
  });

  return (
    <main id="main-content" className={`mobile-battle-shell min-h-screen px-3 py-4 max-w-2xl mx-auto relative ${screenFlash ? "screen-flash" : ""}`}>
      {/* Top bar */}
      <header className="battle-header flex items-center justify-between gap-2 mb-3">
        <Link to="/" className="inline-flex min-h-11 items-center text-sm text-muted-foreground hover:text-primary transition-colors">
          ← Wróć
        </Link>
        <h1 className="font-display text-xl sm:text-2xl text-primary tracking-wider drop-shadow-[0_0_12px_oklch(0.72_0.13_135/0.6)]">
          ARENA
        </h1>
        <div className="flex shrink-0 items-center gap-2">
          <SettingsDialog campaign={{ state, dispatch }} />
          <Link to="/training" className="inline-flex min-h-11 items-center text-sm text-primary hover:underline">Trening</Link>
          <Badge variant="secondary" aria-label={`Złoto: ${state.gold}`} title={state.gold.toLocaleString("pl-PL")}
            className="text-xs sm:text-base px-2 sm:px-3 py-1 gold-badge">
            <span className="text-gold mr-1"><Coins aria-hidden size={16} /></span>{combatNumber(state.gold)}
          </Badge>
        </div>
      </header>

      {/* Player + XP */}
      <div className="battle-xp grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 mb-3">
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
          <ZoneAtlas currentZoneId={zone.id} cityStamps={state.cityStamps} unlockedZone={state.unlockedZone} onSelect={selectZone} />
        </div>
        <div className="battle-readings relative px-3 pb-2">
          <RoundProgress {...state.round} isBoss={isBoss} round={state.totals.roundsWon + 1} landmark={zone.landmark} mobAffix={state.mobAffix} history={state.roundHistory} />
        </div>

        </div>
        <div className="battle-combat">
          <div className="battle-target-stage relative min-h-40 sm:min-h-64 flex flex-col items-center justify-center">
            {loaded && (
              <SzczecinBackdrop
                zone={zone}
                isBoss={isBoss}
                roundsWon={state.totals.roundsWon}
                supporterWave={portowcyDopingActive(zone.landmark, state.totals.roundsWon, state.round)}
              />
            )}
            {zone.landmark && (
              <div className="city-discovery-trigger">
                <CityDiscovery key={zone.landmark} landmark={zone.landmark} unlockedZone={state.unlockedZone} />
              </div>
            )}
            {zone.landmark === "lucznicza" && <LuczniczaCorner />}
            <CombatTargetStatus state={state} reactionActive={reaction.phase !== "idle"} counters={reaction.counters} name={currentMob.name} boss={isBoss} stats={[
              { label: "Klik", value: `${clickDmg} dmg`, accent: "primary" },
              { label: "Auto DPS", value: `${dps}/s`, accent: "gold" },
              { label: "Szansa krytu", value: `${Math.round(critChance * 100)}% × ${critMult.toFixed(1)}`, accent: "destructive" },
              { label: "Klików do K.O.", value: `${Math.max(1, Math.ceil(state.mobHp / Math.max(1, clickDmg)))}`, accent: "destructive" },
            ]} />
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

            {/* Slash */}
            <div key={`slash-${slashKey}`} className="absolute inset-0 pointer-events-none flex items-center justify-center">
              {slashKey > 0 && <div className="slash-fx" />}
            </div>

            {/* Reward banner */}
            {reward && !mobile && (
              <div key={reward.key} role="status" className="reward-banner pointer-events-none absolute inset-x-2 top-3 z-10 mx-auto w-fit rounded-md px-4 py-2 text-center font-display text-base">
                ⬆️ Poziom {reward.level} (+{reward.points} pkt)
              </div>
            )}

            <button
              {...attackInput}
              aria-label={`Atakuj ${currentMob.name}`}
              className={`battle-target-button relative touch-manipulation text-7xl sm:text-[7rem] leading-none transition-transform active:scale-95 cursor-pointer ${mobShake && isBoss && !bossEffect(zone.id) ? "animate-shake" : ""} ${isBoss ? "boss-aura" : ""}`}
            >
              <CombatTargetArt state={state} mob={currentMob} popKey={popKey} criticalHit={criticalHit}
                manualHit={burst?.targetKills === state.totals.kills ? burst.time : undefined}
                manualCounter={burst?.counter} />
              {burst && <CombatDamage key={burst.time} value={burst.value} kind={burst.crit ? "crit" : "hit"}
                count={burst.count} counter={burst.counter} finisher={burst.finisher} />}
            </button>
            <BossReactionCue reaction={reaction} />
          </div>


          <div className="battle-controls relative">
            <dl className="arena-player-stats" aria-label="Statystyki walki">
              <div><dt>Atak</dt><dd>{clickDmg} <span>obr./klik</span></dd></div>
              <div><dt>Auto DPS</dt><dd>{dps} <span>obr./s</span></dd></div>
              <div><dt>Krytyk</dt><dd>{Math.round(critChance * 100)}% <span>×{critMult.toFixed(1)}</span></dd></div>
            </dl>
            <div className="battle-attack relative px-3 pb-3">
              <ComboMeter combo={combo} state={state} windowMs={windowMs} />
              <div className="boss-attack-row">
              <Button
                id="arena-attack"
                ref={attackBtnRef}
                {...attackInput}
                data-counter-ready={reaction.phase === "dodged" || reaction.phase === "counter"}
                size="lg"
                className="w-full touch-manipulation font-display text-xl sm:text-2xl tracking-widest h-14 sm:h-16 attack-btn"
              >
                <Swords aria-hidden size={21} />
                {reaction.phase === "dodged" || reaction.phase === "counter" ? "KONTRA" : "ATAKUJ"}
              </Button>
              <BossDodge reaction={reaction} />
              </div>
            </div>
            <div className="battle-skills px-3">
              <SkillBar state={state} onCast={(id) => dispatch({ type: "castSkill", id })} />
              <DodgeTraining zoneId={state.zoneId} />
              {zone.landmark === "lucznicza" && <StreetWalkLink from="arena" />}
            </div>
          </div>
        </div>
        {reward && mobile && (
          <div className="combat-level-notice">
            <p role="status" className="flex items-center gap-1.5 text-sm font-semibold">
              <ArrowUp size={16} aria-hidden /> Poziom {reward.level} · +{reward.points} pkt
            </p>
            <div>
              <Button asChild size="sm" variant="outline" className="min-h-11">
                <Link to="/" search={{ panel: "stats" }}>Rozdaj punkty</Link>
              </Button>
              <Button type="button" size="icon" variant="ghost" className="min-h-11 min-w-11"
                aria-label="Zamknij komunikat o poziomie" onClick={() => {
                  setReward(null);
                  attackBtnRef.current?.focus({ preventScroll: true });
                }}>
                <X size={16} aria-hidden />
              </Button>
            </div>
          </div>
        )}
        <CombatRewardFeedback
          onTravel={zoneId => {
            dispatch({ type: "selectZone", zoneId });
            attackBtnRef.current?.focus();
          }}
          state={state}
          onClose={dismissDrop}
          onEquip={(id) => dispatch({ type: "equip", itemId: id })}
          attackButtonRef={attackBtnRef}
        />
        <div className="battle-expedition relative px-3 pb-2">
          <Link
            to="/"
            search={{ panel: "quests", section: "expedition" }}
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
            <HeroPortrait />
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
            {counterDamage > 0 && (
              <span
                className="absolute left-12 top-2 text-xl font-display text-destructive pointer-events-none animate-float-up drop-shadow-[0_0_8px_oklch(0.58_0.22_25)]"
              >
                -{counterDamage}
              </span>
            )}
          </div>
        </div>
      </Card>

      {/* Attack button */}
      <FirstRoundHint state={state} onEquip={(itemId) => {
        dispatch({ type: "equip", itemId });
        attackBtnRef.current?.focus();
      }} />
      <p className="text-center text-xs text-muted-foreground mt-2">
        {Math.round(critChance * 100)}% bazowej szansy na krytyk (×{critMult.toFixed(2)}) · Combo co 5 trafień daje +100% bazowych obrażeń, maks. +300%. Przerwa 1,5 s kończy serię.
        <span className="hidden sm:inline"> · ⌨️ <kbd className="px-1 border border-border rounded">Q/W/T</kbd> umiejętności, <kbd className="px-1 border border-border rounded">Esc</kbd> powrót</span>
      </p>

      <OfflineSummaryModal
        state={state}
        onClose={() => dispatch({ type: "dismissOffline" })}
        onOpenQuests={() => { void navigate({ to: "/", search: { panel: "quests" } }); }}
        onReturnToCombat={() => attackBtnRef.current?.focus()}
        onTravel={selectZone}
      />
    </main>
  );
}
