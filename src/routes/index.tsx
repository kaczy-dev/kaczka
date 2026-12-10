import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { lazy, Suspense, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { hasPublicSupabaseConfig } from "@/integrations/supabase/publicConfig";
import { useGameState, equipmentImpact, lootUpgrade } from "@/game/useGameState";
import { useAutoRankSubmit } from "@/hooks/useAutoRankSubmit";
import { StrategyHud } from "@/components/StrategyHud";
import { ZONES, MOBS_PER_BOSS, TIER_INFO, SLOT_INFO, itemStat, upgradeCost, xpForLevel, type Item, type Slot } from "@/game/data";
import { ACHIEVEMENTS } from "@/game/achievements";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RoundProgress } from "@/components/RoundProgress";
import { ExpeditionSummary } from "@/components/ExpeditionSummary";
import { CombatRewardFeedback } from "@/components/CombatRewardFeedback";
import { OfflineSummaryModal } from "@/components/OfflineSummaryModal";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DropReveal } from "@/components/DropReveal";
import { BarTooltip } from "@/components/BarTooltip";
import { XpBar } from "@/components/XpBar";
import { MobileQuickActions } from "@/components/MobileQuickActions";
import { useHotkeys } from "@/hooks/useHotkeys";
import { useRestartableAnimation } from "@/hooks/useRestartableAnimation";
import { useNarrator } from "@/hooks/useNarrator";
import { NarratorCaptions } from "@/components/NarratorCaptions";
import { SkillBar } from "@/components/SkillBar";
import { FirstRoundHint } from "@/components/FirstRoundHint";
import { MobAffixChip } from "@/components/MobAffixChip";
import { bossEffect, CombatTargetArt } from "@/components/CombatTargetArt";
import { CombatDamage } from "@/components/CombatDamage";
import { shouldReduceMotion } from "@/lib/reducedMotion";

import { trackEvent } from "@/game/events";
import { playHit, playDefeat } from "@/game/audio";
import { questProgress } from "@/game/quests";
import arenaBg from "@/assets/arena-gold.jpg";
import { SzczecinBackdrop } from "@/components/SzczecinScene";
import { ZoneAtlas } from "@/components/ZoneAtlas";
import { LuczniczaCorner } from "@/components/LuczniczaCorner";
import gangLeader from "@/assets/duck-gang-leader.webp";
import gangLeaderCompact from "@/assets/duck-gang-leader-480.webp";
import gangLeaderMobile from "@/assets/duck-gang-leader-600.webp";

const Leaderboard = lazy(() =>
  import("@/components/Leaderboard").then(({ Leaderboard }) => ({ default: Leaderboard })),
);
const StatsPanel = lazy(() => import("@/components/StatsPanel"));
const QuestsPanel = lazy(() => import("@/components/QuestsPanel"));

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): { panel?: "quests" } =>
    search.panel === "quests" ? { panel: "quests" } : {},
  head: () => ({
    meta: [
      { title: "Kaczygang — Idle RPG kaczek" },
      { name: "description", content: "Klikaj kacze moby, zdobywaj poziomy i ulepszaj ekwipunek w bagiennej grze idle RPG Kaczygang." },
      { property: "og:title", content: "Kaczygang — Idle RPG kaczek" },
      { property: "og:description", content: "Klikaj kacze moby, zdobywaj poziomy i ulepszaj ekwipunek w bagiennej grze idle RPG Kaczygang." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: "Kaczygang — Idle RPG kaczek" },
      { name: "twitter:description", content: "Klikaj kacze moby, zdobywaj poziomy i ulepszaj ekwipunek w bagiennej grze idle RPG Kaczygang." },
    ],
  }),
  component: KaczygangPage,
});

function tierColor(tier: keyof typeof TIER_INFO) {
  return TIER_INFO[tier].color;
}

function ItemBadge({ item }: { item: Item }) {
  const info = TIER_INFO[item.tier];
  return (
    <span className={`font-semibold ${info.color} ${info.glow}`}>
      {SLOT_INFO[item.slot].emoji} {item.name} {item.level > 0 && `+${item.level}`}
    </span>
  );
}

interface FloatingNum { id: number; value: number; x: number; crit: boolean }

const TAB_ORDER = ["inv", "shop", "quests", "stats", "ach", "rank", "log"] as const;

function SwipeableTabs({
  tab,
  setTab,
  order,
  onProgress,
  children,
}: {
  tab: string;
  setTab: (v: string) => void;
  order: readonly string[];
  onProgress?: (p: number) => void;
  children: React.ReactNode;
}) {
  const startX = useRef<number | null>(null);
  const startY = useRef<number | null>(null);
  const startT = useRef<number>(0);
  const locked = useRef<"h" | "v" | null>(null);
  const [dx, setDx] = useState(0);
  const [animTo, setAnimTo] = useState<number | null>(null);

  const onStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    if (e.target instanceof Element && e.target.closest("button, a, input, select, textarea, [role='slider']")) return;
    startX.current = e.touches[0].clientX;
    startY.current = e.touches[0].clientY;
    startT.current = Date.now();
    locked.current = null;
    setAnimTo(null);
    setDx(0);
  };
  const resetGesture = () => {
    startX.current = null;
    startY.current = null;
    locked.current = null;
    setAnimTo(null);
    setDx(0);
    onProgress?.(0);
  };
  const onMove = (e: React.TouchEvent) => {
    if (startX.current == null || startY.current == null) return;
    const cx = e.touches[0].clientX - startX.current;
    const cy = e.touches[0].clientY - startY.current;
    if (locked.current == null) {
      if (Math.abs(cx) > 10 || Math.abs(cy) > 10) {
        locked.current = Math.abs(cx) > Math.abs(cy) ? "h" : "v";
      }
    }
    if (locked.current === "h") {
      const idx = order.indexOf(tab);
      const atStart = idx === 0 && cx > 0;
      const atEnd = idx === order.length - 1 && cx < 0;
      const damp = atStart || atEnd ? 0.3 : 1;
      const next = cx * damp;
      setDx(next);
      if (onProgress) {
        const width = window.innerWidth || 360;
        const p = Math.max(-1, Math.min(1, next / (width * 0.4)));
        onProgress(p);
      }
    }
  };
  const onEnd = () => {
    if (locked.current === "h" && startX.current != null) {
      const dt = Date.now() - startT.current;
      const width = window.innerWidth || 360;
      const idx = order.indexOf(tab);
      const threshold = Math.min(80, width * 0.18);
      const velocity = Math.abs(dx) / Math.max(dt, 1); // px per ms
      const fast = velocity > 0.5;
      let next = idx;
      if ((dx < -threshold || (fast && dx < 0)) && idx < order.length - 1) next = idx + 1;
      else if ((dx > threshold || (fast && dx > 0)) && idx > 0) next = idx - 1;
      if (next !== idx) {
        setAnimTo(dx < 0 ? -width : width);
        window.setTimeout(() => {
          setTab(order[next]);
          setAnimTo(null);
          setDx(0);
          onProgress?.(0);
        }, 160);
      } else {
        setAnimTo(0);
        window.setTimeout(() => { setAnimTo(null); setDx(0); onProgress?.(0); }, 160);
      }
    } else {
      setDx(0);
      onProgress?.(0);
    }
    startX.current = null;
    startY.current = null;
    locked.current = null;
  };

  const translate = animTo != null ? animTo : dx;
  const transition = animTo != null ? "transform 160ms ease-out" : "none";

  return (
    <div
      className="overflow-hidden [touch-action:pan-y_pinch-zoom]"
      onTouchStart={onStart}
      onTouchMove={onMove}
      onTouchEnd={onEnd}
      onTouchCancel={resetGesture}
    >
      <div className="game-panel-swipe sm:!transform-none" style={{ transform: `translate3d(${translate}px,0,0)`, transition }}>
        {children}
      </div>
    </div>
  );
}


function KaczygangPage() {
  const { state, dispatch, performClick, clickDmg, dps, critChance, critMult } = useGameState();
  useAutoRankSubmit(state);
  useNarrator(state.log);
  const [floats, setFloats] = useState<FloatingNum[]>([]);
  const [criticalHit, setCriticalHit] = useState(0);
  const [shake, restartShake] = useRestartableAnimation();
  const [heroAttack, restartHeroAttack] = useRestartableAnimation();
  const [deathFx, setDeathFx] = useState<{ id: number; emoji: string; boss: boolean } | null>(null);
  const [popKey, setPopKey] = useState(0);
  const { panel } = Route.useSearch();
  const [tab, setTab] = useState<string>(panel ?? "inv");
  const [swipeProgress, setSwipeProgress] = useState(0);
  const navigate = useNavigate();
  const attackBtnRef = useRef<HTMLButtonElement>(null);
  const panelsRef = useRef<HTMLDivElement>(null);
  const dismissDrop = useCallback(() => dispatch({ type: "dismissDrop" }), [dispatch]);

  useEffect(() => {
    if (panel !== "quests") return;
    setTab("quests");
    panelsRef.current?.focus({ preventScroll: true });
    panelsRef.current?.scrollIntoView({ block: "start" });
  }, [panel]);

  function openMobilePanel(value: string) {
    setTab(value);
    panelsRef.current?.focus({ preventScroll: true });
    panelsRef.current?.scrollIntoView({ block: "start" });
  }

  function returnToCombat() {
    attackBtnRef.current?.focus({ preventScroll: true });
    attackBtnRef.current?.scrollIntoView({ block: "center" });
  }

  function equipFromInventory(item: Item) {
    const { label, before, after } = equipmentImpact(state, item);
    dispatch({ type: "equip", itemId: item.id });
    toast.success(`Założono ${item.name}`, { description: `${label} · ${before} → ${after}`, duration: 2400 });
    returnToCombat();
  }

  const zone = ZONES[state.zoneId];
  const isBoss = state.mobIndex === MOBS_PER_BOSS - 1;
  const currentMob = isBoss ? zone.boss : zone.mobs[state.mobIndex % zone.mobs.length];
  const xpNeed = xpForLevel(state.level);

  useEffect(() => {
    if (!shouldReduceMotion()) setPopKey(k => k + 1);
  }, [state.mobIndex, state.zoneId]);

  const lastDropIdRef = useRef<string | null>(null);
  useEffect(() => {
    const d = state.lastDrop;
    if (!d || d.item.id === lastDropIdRef.current) return;
    lastDropIdRef.current = d.item.id;
    if (d.item.tier === "duck") trackEvent("drop_legendary", d.item.itemLevel, d.item.name);
  }, [state.lastDrop]);

  const resetsRef = useRef<number | null>(null);
  useEffect(() => {
    const entry = state.prestige.history?.[0];
    if (resetsRef.current === null) { resetsRef.current = state.prestige.resets; return; }
    if (state.prestige.resets > resetsRef.current) {
      resetsRef.current = state.prestige.resets;
      trackEvent("prestige", entry?.levelBefore ?? 0, `+${entry?.gained ?? 0} pkt`);
    }
  }, [state.prestige.resets, state.prestige.history]);

  function handleClick() {
    const defeatedMob = currentMob;
    const { dmg, crit } = performClick();
    const animate = !shouldReduceMotion();
    const defeated = dmg >= state.mobHp;
    playHit(crit);
    if (defeated) playDefeat(isBoss);
    if (animate) {
      if (crit) setCriticalHit(sequence => sequence + 1);
      restartHeroAttack(460);
      restartShake(crit ? 380 : 250);
    }
    const id = Date.now() + Math.random();
    const hit = { id, value: dmg, x: animate ? 30 + Math.random() * 40 : 50, crit };
    setFloats(previous => animate ? [...previous.slice(-3), hit] : [hit]);
    setTimeout(() => setFloats(previous =>
      previous.some(float => float.id === id) ? previous.filter(float => float.id !== id) : previous
    ), 1000);
    if (animate && defeated && (!isBoss || !bossEffect(zone.id))) {
      setDeathFx({ id, emoji: defeatedMob.emoji, boss: isBoss });
      setTimeout(() => setDeathFx(current => current?.id === id ? null : current), 620);
    }
  }

  const questsReady = state.daily.quests.filter((q) => {
    const t = state.totals as unknown as Record<string, number>;
    const b = state.daily.baseline as Record<string, number>;
    return !q.claimed && questProgress(q, t, b) >= q.target;
  }).length;

  useHotkeys({
    " ": () => handleClick(),
    enter: () => handleClick(),
    a: () => navigate({ to: "/battle" }),
    "1": () => setTab("inv"),
    "2": () => setTab("shop"),
    "3": () => setTab("quests"),
    "4": () => setTab("stats"),
    "5": () => setTab("ach"),
    "6": () => setTab("rank"),
    "7": () => setTab("log"),
    e: () => {
      const upgrade = lootUpgrade(state, state.lastDrop);
      if (upgrade) dispatch({ type: "equip", itemId: upgrade.item.id });
    },
    s: () => dispatch({ type: "sellAllCommon" }),
    r: () => dispatch({ type: "refreshShop" }),
    u: () => dispatch({ type: "equipBestPerSlot" }),
    q: () => dispatch({ type: "castSkill", id: "furia" }),
    w: () => dispatch({ type: "castSkill", id: "fala" }),
    t: () => dispatch({ type: "castSkill", id: "wir" }),
    "/": () => attackBtnRef.current?.focus(),
  });

  return (
    <main id="main-content" className="game-shell mobile-game-shell min-h-screen px-2 sm:px-3 py-3 sm:py-4 max-w-2xl mx-auto">
      <CombatRewardFeedback state={state} onTravel={(zoneId) => {
        dispatch({ type: "selectZone", zoneId });
        returnToCombat();
      }} />
      {/* Header */}
      <header className="glass-header mb-3">
        <div className="flex items-center justify-between gap-3">
          <div className="gang-identity">
            <span className="gang-avatar" aria-hidden>🦆</span>
            <div>
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-display brand-mark">KACZYGANG</h1>
              <span className="gang-subtitle">{zone.name}</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="level-chip text-xs sm:text-sm" aria-label={`Poziom ${state.level}`}>
              <span className="opacity-70">LVL</span>
              <span className="level-chip-num tabular-nums">{state.level}</span>
            </span>
            <span className="gold-chip text-xs sm:text-sm" aria-label={`Złoto: ${state.gold}`}>
              <span className="coin" aria-hidden>🪙</span>
              <span className="tabular-nums">{state.gold}</span>
            </span>
          </div>
        </div>
        <div className="mt-2 grid grid-cols-[1fr_auto] items-center gap-2 text-sm">
          <BarTooltip
            title="Doświadczenie"
            current={state.xp}
            max={xpNeed}
            remainingLabel="Do następnego lvl"
            extraRows={[{ label: "Następny poziom", value: `Lvl ${state.level + 1}`, accent: "primary" }]}
          >
            <XpBar level={state.level} xp={state.xp} />
          </BarTooltip>
          <span className="text-foreground/80 tabular-nums font-medium text-xs">{state.xp}/{xpNeed}</span>
        </div>
      </header>

      {/* Arena */}
      <Card className="arena-diorama relative overflow-hidden p-4 mb-3 bg-card/80 backdrop-blur panel-frame" data-city-arena={zone.landmark}>
        {!zone.landmark && (
          <div
            className="arena-diorama-bg absolute inset-0 pointer-events-none bg-cover bg-center"
            style={{ backgroundImage: `url(${arenaBg})` }}
            aria-hidden
          />
        )}
        <div className="arena-diorama-depth" aria-hidden>
          <img
            className={`gang-leader-art ${heroAttack ? "is-attacking" : ""}`}
            src={gangLeader}
            srcSet={`${gangLeaderCompact} 480w, ${gangLeaderMobile} 600w, ${gangLeader} 880w`}
            sizes="(max-width: 640px) 190px, 220px"
            width={880}
            height={880}
            alt=""
          />
          {!zone.landmark && (
            <>
              <span className="arena-reed arena-reed-left" />
              <span className="arena-reed arena-reed-right" />
              <span className="arena-water" />
              <span className="arena-light arena-light-a" />
              <span className="arena-light arena-light-b" />
              {/* Wariant „gang”: warstwy sceny od tła do przodu */}
              <span className="gang-layer gang-skyline" />
              <span className="gang-layer gang-neon"><b>KACZY</b><i>GANG</i></span>
              <span className="gang-layer gang-spotlight" />
              <span className="gang-layer gang-smoke gang-smoke-a" />
              <span className="gang-layer gang-smoke gang-smoke-b" />
              <span className="gang-layer gang-rain" />
              <span className="gang-layer gang-floor" />
              <span className="gang-layer gang-vignette" />
            </>
          )}
        </div>
        {!zone.landmark && <div className="arena-diorama-shade absolute inset-0 pointer-events-none" aria-hidden />}
        <div className="relative">

        <div className="arena-heading">
        <div className="arena-command-bar">
          <div className="arena-location">
            <span className="arena-kicker">Strefa walki</span>
            <div className="flex min-w-0 items-center gap-1">
              <ZoneAtlas
                currentZoneId={state.zoneId}
                cityStamps={state.cityStamps}
                unlockedZone={state.unlockedZone}
                onSelect={(zoneId) => dispatch({ type: "selectZone", zoneId })}
              />
            </div>
          </div>
          <div className="combat-readout" aria-label="Parametry walki">
            <span title="Wygrane rundy"><small>RUNDY</small><b>🏆 {state.totals.roundsWon}</b></span>
            <span><small>DPS</small><b>{dps}</b></span>
            <span title={`${(critChance * 100).toFixed(1)}% szans · ×${critMult.toFixed(2)} mnożnik`}><small>KRYT</small><b>{Math.round(critChance * 100)}%</b></span>
          </div>
        </div>
        <RoundProgress {...state.round} isBoss={isBoss} />
        </div>

        <div className="arena-stage relative flex flex-col items-center py-6 select-none">
          <SzczecinBackdrop zone={zone} isBoss={isBoss} />
          {zone.landmark === "lucznicza" && <LuczniczaCorner />}
          <div className={`mob-stage relative ${shake ? "is-hit" : ""}`}>
            {floats.map(f => (
              <CombatDamage key={f.id} kind={f.crit ? "crit" : "hit"} x={f.x} y="0" value={f.value} />
            ))}
            <div className={`mob-aura ${isBoss ? "mob-aura-boss" : ""}`} aria-hidden />
            <span className="impact-ring impact-ring-a" aria-hidden />
            <span className="impact-ring impact-ring-b" aria-hidden />
            {shake && <span className="attack-slash" aria-hidden />}
            {deathFx && (
              <span key={deathFx.id} className={`enemy-death-fx ${deathFx.boss ? "is-boss" : ""}`} aria-hidden>
                <span className="enemy-death-emoji">{deathFx.emoji}</span>
                <span className="enemy-death-sparks" />
              </span>
            )}
            <button
              onClick={handleClick}
              aria-label={`Atakuj ${currentMob.name}`}
              className={`mob-target touch-manipulation relative text-6xl sm:text-8xl mb-3 transition-transform active:scale-95 cursor-pointer ${isBoss ? "boss-aura" : ""} ${shake && !(isBoss && bossEffect(zone.id)) ? "animate-shake" : ""}`}
            >
              <CombatTargetArt state={state} mob={currentMob} popKey={popKey} criticalHit={criticalHit} />
            </button>
            <div className="mob-floor" aria-hidden />
          </div>
          <div className={`mob-eyebrow relative ${isBoss ? "" : "hidden sm:block"}`}>{isBoss ? "BOSS STREFY" : "CEL BIEŻĄCY"}</div>
          <div className={`mob-name relative font-display text-xl ${isBoss ? "text-destructive" : "text-foreground"}`}>
            {isBoss && "👑 "}{currentMob.name}
          </div>
          {state.mobAffix && <MobAffixChip affix={state.mobAffix} className="relative mt-1" />}
          <div className="arena-hp w-full mt-3 relative">
            <BarTooltip
              title={`HP: ${currentMob.name}`}
              current={state.mobHp}
              max={state.mobMaxHp}
              remainingLabel="Do pokonania"
              extraRows={[
                { label: "Typ", value: isBoss ? "👑 Boss" : "Mob", accent: isBoss ? "destructive" : "muted" },
                { label: "Twój dmg", value: `${clickDmg} / klik`, accent: "primary" },
                { label: "Auto DPS", value: `${dps}/s`, accent: "gold" },
                { label: "Szansa krytu", value: `${Math.round(critChance * 100)}% × ${critMult.toFixed(1)}`, accent: "destructive" },
              ]}
            >
              <span aria-hidden="true" className={`relative block h-6 rounded-full overflow-hidden border border-border/80 hp-track ${(state.mobHp / state.mobMaxHp) * 100 < 25 && state.mobHp > 0 ? "hp-alert" : ""}`}>
                <span
                  className={`absolute inset-y-0 left-0 rounded-full transition-[width] duration-300 ease-out ${
                    isBoss ? "hp-bar-boss" : "hp-bar-normal"
                  } ${(state.mobHp / state.mobMaxHp) * 100 < 25 ? "hp-bar-low" : ""}`}
                  style={{ width: `${(state.mobHp / state.mobMaxHp) * 100}%` }}
                />
                <span className="absolute inset-0 hp-shine pointer-events-none rounded-full" />
                <span className="absolute inset-0 grid place-items-center">
                  <span className="enemy-hp-value tabular-nums">{state.mobHp.toLocaleString()} / {state.mobMaxHp.toLocaleString()} HP</span>
                </span>
              </span>
            </BarTooltip>
            {(state.mobHp / state.mobMaxHp) * 100 < 25 && state.mobHp > 0 && (
              <div className="absolute left-1/2 -translate-x-1/2 -top-3 hp-warn-label text-[10px] font-display tracking-widest px-2 py-0.5 rounded-full pointer-events-none z-10">
                ⚠ MAŁO HP
              </div>
            )}
          </div>
        </div>

        <div className="combat-actions mb-2 grid grid-cols-[minmax(0,1fr)_auto] gap-2 lefty-swap">
          <Button ref={attackBtnRef} onClick={handleClick} size="lg" className="btn-attack min-h-12 touch-manipulation w-full font-display text-lg tracking-wider">
            ⚔️ ATAKUJ <span className="tabular-nums">· {clickDmg}</span>
          </Button>
          <Button asChild size="lg" variant="outline" className="min-h-12 px-3 sm:px-8 font-display tracking-wider">
            <Link to="/battle">🏟️ ARENA</Link>
          </Button>
        </div>
        <FirstRoundHint state={state} onEquip={(itemId) => {
          dispatch({ type: "equip", itemId });
          returnToCombat();
        }} />
        <SkillBar state={state} onCast={(id) => dispatch({ type: "castSkill", id })} />
        <div className="mt-2"><StrategyHud onOpenStats={() => openMobilePanel("stats")} /></div>

        <button
          type="button"
          className="mt-2 flex min-h-[44px] w-full flex-wrap items-center justify-between gap-x-2 rounded-md border border-border/70 bg-background/70 px-2 py-1 text-left text-xs hover:bg-background"
          aria-controls="game-panels"
          onClick={() => openMobilePanel("quests")}
        >
          <ExpeditionSummary expedition={state.expedition} roundsWon={state.totals.roundsWon} />
        </button>

        </div>
      </Card>


      {/* Tabs */}
      <div id="game-panels" ref={panelsRef} tabIndex={-1} role="region" aria-label="Panele gry" className="scroll-mt-3">
        <MobileQuickActions tab={tab} state={state} dispatch={dispatch} setTab={openMobilePanel} onCombat={returnToCombat} />
        <Tabs value={tab} onValueChange={setTab} className="w-full">
          <TabsList className="hidden sm:grid grid-cols-7 w-full">
            <TabsTrigger value="inv" className="text-[11px] sm:text-sm px-1.5 sm:px-3">Eq</TabsTrigger>
            <TabsTrigger value="shop" className="text-[11px] sm:text-sm px-1.5 sm:px-3">Sklep</TabsTrigger>
            <TabsTrigger value="quests" className="text-[11px] sm:text-sm px-1.5 sm:px-3">
              📜 Misje {questsReady > 0 && <span className="ml-0.5 sm:ml-1 text-gold">●</span>}
            </TabsTrigger>
            <TabsTrigger value="stats" className="text-[11px] sm:text-sm px-1.5 sm:px-3">Staty {state.unspentPoints > 0 && <span className="ml-0.5 sm:ml-1 text-primary">●</span>}</TabsTrigger>
            <TabsTrigger value="ach" className="text-[11px] sm:text-sm px-1.5 sm:px-3">🏆 {state.achievements.length}/{ACHIEVEMENTS.length}</TabsTrigger>
            <TabsTrigger value="rank" className="text-[11px] sm:text-sm px-1.5 sm:px-3">🏅 Ranking</TabsTrigger>
            <TabsTrigger value="log" className="text-[11px] sm:text-sm px-1.5 sm:px-3">Log</TabsTrigger>
          </TabsList>

          <SwipeableTabs tab={tab} setTab={setTab} order={TAB_ORDER} onProgress={setSwipeProgress}>
            <TabsContent value="inv"><InventoryPanel state={state} dispatch={dispatch} onEquip={equipFromInventory} /></TabsContent>
            <TabsContent value="shop"><ShopPanel state={state} dispatch={dispatch} /></TabsContent>
            <TabsContent value="quests">
              <div className="space-y-4">
                {panel === "quests" && (
                  <Button asChild variant="outline" className="min-h-11">
                    <Link to="/battle" hash="arena-attack">Wróć do walki na Arenie</Link>
                  </Button>
                )}
                <Suspense fallback={<p role="status" className="min-h-[40dvh] text-sm text-muted-foreground">Ładowanie misji…</p>}>
                  <QuestsPanel
                    state={state}
                    onTravel={(zoneId) => {
                      dispatch({ type: "selectZone", zoneId });
                      returnToCombat();
                    }}
                    onClaim={(questId) => dispatch({ type: "claimQuest", questId })}
                  />
                </Suspense>
              </div>
            </TabsContent>
            <TabsContent value="stats">
              <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Ładowanie statystyk…</p>}>
                <StatsPanel state={state} dispatch={dispatch} dps={dps} clickDmg={clickDmg} />
              </Suspense>
            </TabsContent>
            <TabsContent value="ach"><AchievementsPanel state={state} /></TabsContent>
            <TabsContent value="rank">
              <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Ładowanie rankingu…</p>}>
                {hasPublicSupabaseConfig() ? (
                  <Leaderboard state={state} clickDmg={clickDmg} dps={dps} onReward={(gold, xp, label) => dispatch({ type: "grantReward", gold, xp, label })} />
                ) : <p className="text-sm text-muted-foreground">Ranking online jest niedostępny w tym środowisku.</p>}
              </Suspense>
            </TabsContent>
            <TabsContent value="log"><LogPanel state={state} dispatch={dispatch} /></TabsContent>
          </SwipeableTabs>
        </Tabs>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-bottom-nav" aria-label="Sekcje gry">
        {(() => {
          const items = [
            { value: "inv", icon: "🎒", label: "Sprzęt" },
            { value: "shop", icon: "🏪", label: "Sklep" },
            { value: "quests", icon: "📜", label: "Misje", dot: questsReady > 0 },
            { value: "stats", icon: "📊", label: "Staty", dot: state.unspentPoints > 0 },
            { value: "ach", icon: "🏆", label: "Trofea" },
            { value: "rank", icon: "🏅", label: "Ranking" },
            { value: "log", icon: "📜", label: "Log" },
          ];
          const idx = items.findIndex((t) => t.value === tab);
          // Swiping left (dx<0, progress<0) advances to next tab → indicator moves right
          const offset = -swipeProgress;
          const maxIdx = items.length - 1;
          const indicatorIdx = Math.max(0, Math.min(maxIdx, idx + offset));
          const widthPct = 100 / items.length;
          const intensity = Math.min(1, Math.abs(swipeProgress));
          return (
            <>
              <span
                className="mobile-nav-indicator"
                aria-hidden
                style={{
                  width: `${widthPct}%`,
                  transform: `translateX(${indicatorIdx * 100}%)`,
                transition: swipeProgress === 0 ? "transform 200ms ease-out, opacity 200ms ease-out" : "none",
                  opacity: 0.55 + intensity * 0.45,
                }}
              />
              {items.map((t, i) => {
                const distance = Math.abs(i - indicatorIdx);
                const previewing = swipeProgress !== 0 && distance < 1 && i !== idx;
                return (
                  <button
                    key={t.value}
                    type="button"
                    aria-pressed={tab === t.value}
                    aria-controls="game-panels"
                    onClick={() => openMobilePanel(t.value)}
                    className={`mobile-nav-btn ${tab === t.value ? "mobile-nav-active" : ""} ${previewing ? "mobile-nav-preview" : ""}`}
                    style={previewing ? { opacity: 0.7 + (1 - distance) * 0.3 } : undefined}
                  >
                    <span className="mobile-nav-icon" aria-hidden>{t.icon}</span>
                    <span className="mobile-nav-label">{t.label}</span>
                    {t.dot && <span className="mobile-nav-dot" />}
                  </button>
                );
              })}
            </>
          );
        })()}
      </nav>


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
        onOpenQuests={() => openMobilePanel("quests")}
      />
    </main>
  );
}

const INVENTORY_BATCH_SIZE = 24;

function InventoryPanel({ state, dispatch, onEquip }: {
  state: ReturnType<typeof useGameState>["state"];
  dispatch: ReturnType<typeof useGameState>["dispatch"];
  onEquip: (item: Item) => void;
}) {
  const commonCount = state.inventory.filter((i: Item) => i.tier === "common").length;
  const TIER_ORDER: Item["tier"][] = ["common", "rare", "epic", "duck"];
  const rareOrLess = state.inventory.filter((i: Item) => TIER_ORDER.indexOf(i.tier) <= 1).length;
  const [tierFilter, setTierFilter] = useState<"all" | Item["tier"]>("all");
  const [slotFilter, setSlotFilter] = useState<"all" | Slot>("all");
  const [sortBy, setSortBy] = useState<"power-desc" | "power-asc" | "tier" | "level">("power-desc");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(INVENTORY_BATCH_SIZE);
  const [firstRevealedId, setFirstRevealedId] = useState<string | null>(null);
  const firstRevealedButton = useRef<HTMLButtonElement>(null);
  const allTiersButton = useRef<HTMLButtonElement>(null);
  const comparisonId = useId();

  useEffect(() => {
    const button = firstRevealedButton.current;
    button?.focus({ preventScroll: true });
    button?.scrollIntoView({ block: "center" });
  }, [firstRevealedId]);

  function resetBatch() {
    setVisibleCount(INVENTORY_BATCH_SIZE);
    setFirstRevealedId(null);
  }

  const filtered = useMemo(() => {
    let list = state.inventory as Item[];
    if (tierFilter !== "all") list = list.filter((i) => i.tier === tierFilter);
    if (slotFilter !== "all") list = list.filter((i) => i.slot === slotFilter);
    const tierRank = (i: Item) => TIER_ORDER.indexOf(i.tier);
    list = [...list].sort((a, b) => {
      if (sortBy === "power-desc") return itemStat(b) - itemStat(a);
      if (sortBy === "power-asc") return itemStat(a) - itemStat(b);
      if (sortBy === "tier") return tierRank(b) - tierRank(a);
      return b.level - a.level;
    });
    return list;
  }, [state.inventory, tierFilter, slotFilter, sortBy]);
  const shown = filtered.slice(0, visibleCount);
  const nextCount = Math.min(INVENTORY_BATCH_SIZE, filtered.length - shown.length);
  const filtersActive = tierFilter !== "all" || slotFilter !== "all";

  return (
    <Card className="p-2 sm:p-3 mt-2 space-y-3">
      <div>
        <h3 className="font-display text-base mb-2">Założone</h3>
        <div className="grid grid-cols-2 gap-2">
          {(["weapon","helmet","armor","amulet"] as Slot[]).map(slot => {
            const it = state.equipped[slot];
            const tierClass = it ? `tier-${it.tier}` : "";
            return (
              <div key={slot} className={`slot-card text-sm ${tierClass} ${!it ? "slot-empty" : ""}`}>
                <div className="text-xs text-muted-foreground flex items-center gap-1">
                  <span>{SLOT_INFO[slot].emoji}</span>{SLOT_INFO[slot].label}
                </div>
                {it ? (
                  <>
                    <div className={`${tierColor(it.tier)} font-semibold truncate mt-0.5`}>{it.name} {it.level > 0 && `+${it.level}`}</div>
                    <div className="text-xs text-foreground/80">+{itemStat(it)} {slot === "weapon" ? "obr." : "dps"}</div>
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      <Button size="sm" variant="outline" className="h-7 px-2 text-xs flex-1"
                        onClick={() => dispatch({ type: "upgrade", itemId: it.id })}
                        disabled={it.level >= 10 || state.gold < upgradeCost(it)}>
                        🔨 +{it.level + 1} ({it.level >= 10 ? "MAX" : `${upgradeCost(it)}🪙`})
                      </Button>
                      <Button size="sm" variant="ghost" className="h-7 px-2 text-xs"
                        onClick={() => dispatch({ type: "unequip", slot })}>✕</Button>
                    </div>
                  </>
                ) : (
                  <div className="text-xs text-muted-foreground italic mt-1">— pusty —</div>
                )}
              </div>
            );
          })}
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          <Button size="sm" variant="outline" className="h-7 px-2 text-xs"
            onClick={() => dispatch({ type: "equipBestPerSlot" })}>
            ✨ Załóż najlepsze
          </Button>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2 gap-2 flex-wrap">
          <h3 className="font-display text-base">Plecak ({state.inventory.length})</h3>
          <div className="flex flex-wrap gap-1.5">
            {commonCount > 0 && (
              <Button size="sm" variant="outline" className="h-7 px-2 text-xs"
                onClick={() => dispatch({ type: "sellAllCommon" })} title="Skrót: S">
                💰 Pospolite ({commonCount})
              </Button>
            )}
            {rareOrLess > 0 && (
              <Button size="sm" variant="ghost" className="h-7 px-2 text-xs"
                onClick={() => dispatch({ type: "sellTierAtMost", maxTier: "rare" })}>
                🧹 ≤ Rzadkie ({rareOrLess})
              </Button>
            )}
          </div>
        </div>

        {state.inventory.length > 0 && (
          <div className="inv-toolbar">
            <div className="inv-toolbar-group" role="group" aria-label="Rzadkość przedmiotu">
              {([
                { v: "all", l: "Wszystko" },
                { v: "common", l: "Pospolite" },
                { v: "rare", l: "Rzadkie" },
                { v: "epic", l: "Epickie" },
                { v: "duck", l: "Legendarne" },
              ] as const).map(o => (
                <button key={o.v} type="button"
                  ref={o.v === "all" ? allTiersButton : undefined}
                  className="inv-chip"
                  aria-pressed={tierFilter === o.v}
                  onClick={() => {
                    if (o.v === tierFilter) return;
                    setTierFilter(o.v);
                    resetBatch();
                  }}>
                  {o.l}
                </button>
              ))}
            </div>
            <div className="inv-toolbar-group" role="group" aria-label="Typ przedmiotu">
              {([
                { v: "all", icon: "🎯", label: "Wszystkie typy" },
                { v: "weapon", icon: SLOT_INFO.weapon.emoji, label: SLOT_INFO.weapon.label },
                { v: "helmet", icon: SLOT_INFO.helmet.emoji, label: SLOT_INFO.helmet.label },
                { v: "armor", icon: SLOT_INFO.armor.emoji, label: SLOT_INFO.armor.label },
                { v: "amulet", icon: SLOT_INFO.amulet.emoji, label: SLOT_INFO.amulet.label },
              ] as const).map(o => (
                <button key={o.v} type="button"
                  className="inv-chip"
                  aria-label={o.label}
                  aria-pressed={slotFilter === o.v}
                  title={o.label}
                  onClick={() => {
                    if (o.v === slotFilter) return;
                    setSlotFilter(o.v);
                    resetBatch();
                  }}>
                  <span aria-hidden>{o.icon}</span>
                </button>
              ))}
            </div>
            <div className="inv-toolbar-spacer" />
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as typeof sortBy);
                resetBatch();
              }}
              className="inv-chip"
              aria-label="Sortuj"
            >
              <option value="power-desc">Najmocniejsze</option>
              <option value="power-asc">Najsłabsze</option>
              <option value="tier">Najrzadsze</option>
              <option value="level">Najbardziej ulepszone</option>
            </select>
            {filtersActive && (
              <button type="button" className="inv-chip" onClick={() => {
                setTierFilter("all");
                setSlotFilter("all");
                resetBatch();
                allTiersButton.current?.focus({ preventScroll: true });
              }}>
                Wyczyść filtry
              </button>
            )}
          </div>
        )}

        {state.inventory.length === 0 && <p className="text-sm text-muted-foreground italic">Pusto. Zabij więcej kaczek!</p>}
        {state.inventory.length > 0 && filtered.length === 0 && (
          <p className="text-sm text-muted-foreground italic">Brak przedmiotów pasujących do filtrów.</p>
        )}
        <div className="space-y-2">
          {shown.map((it) => {
            const equipped = state.equipped[it.slot] as Item | null | undefined;
            const cur = itemStat(it);
            const eqStat = equipped ? itemStat(equipped) : 0;
            const delta = cur - eqStat;
            const upCost = upgradeCost(it);
            const canUpgrade = it.level < 10 && state.gold >= upCost;
            // Simulate +1 upgrade stat
            const nextStat = it.level < 10 ? itemStat({ ...it, level: it.level + 1 }) : cur;
            const isEquipped = equipped?.id === it.id;
            let rec: { label: string; cls: string; tip: string } | null = null;
            if (isEquipped) {
              rec = canUpgrade
                ? { label: "🔨 Ulepsz", cls: "rec-upgrade", tip: `Po ulepszeniu: +${nextStat} (Δ +${nextStat - cur})` }
                : null;
            } else if (!equipped || delta > 0) {
              rec = { label: "✨ Załóż", cls: "rec-equip", tip: equipped ? `Lepszy o +${delta}` : "Pusty slot" };
            } else if (delta === 0) {
              rec = { label: "≈ Równy", cls: "rec-same", tip: "Identyczna moc co założony" };
            } else if (canUpgrade && nextStat > eqStat) {
              rec = { label: "🔨 Ulepsz", cls: "rec-upgrade", tip: `Po +1 będzie lepszy (+${nextStat - eqStat})` };
            } else {
              rec = { label: "💰 Sprzedaj?", cls: "rec-sell", tip: `Słabszy o ${delta}` };
            }
            const deltaCls = delta > 0 ? "stat-cmp-better" : delta < 0 ? "stat-cmp-worse" : "stat-cmp-same";
            const isExpanded = expandedId === it.id;
            const { label: impactLabel, before: baseTotal, after: newTotal, delta: impactDelta } = equipmentImpact(state, it);
            const impactClass = impactDelta > 0 ? "stat-cmp-better" : impactDelta < 0 ? "stat-cmp-worse" : "stat-cmp-same";
            const impactPct = baseTotal > 0 ? (impactDelta / baseTotal) * 100 : 0;
            const tierMul = TIER_INFO[it.tier].mul;
            const upMul = 1 + it.level * 0.1;
            const eqTierMul = equipped ? TIER_INFO[equipped.tier].mul : 0;
            const eqUpMul = equipped ? 1 + equipped.level * 0.1 : 0;
            const pctDelta = eqStat > 0 ? ((cur - eqStat) / eqStat) * 100 : (cur > 0 ? 100 : 0);
            const row = (k: string, eqV: string, curV: string, dV: string, dCls = "") => (
              <div className="cmp-row" key={k}>
                <span className="cmp-label">{k}</span>
                <span className="cmp-val cmp-eq">{eqV}</span>
                <span className="cmp-arrow">→</span>
                <span className="cmp-val cmp-cur">{curV}</span>
                <span className={`cmp-delta ${dCls}`}>{dV}</span>
              </div>
            );
            return (
              <div key={it.id} className="space-y-0">
              <div className={`tier-row tier-${it.tier} flex flex-col sm:flex-row items-start sm:items-center gap-2 lefty-row`}>
                <div className="flex-1 min-w-0">
                  <ItemBadge item={it} />
                  <div className="text-xs text-muted-foreground">
                    {SLOT_INFO[it.slot].label} · iLvl {it.itemLevel} · +{cur}
                  </div>
                  {!isEquipped && (
                    <div className="text-xs mt-1 flex flex-wrap items-center gap-1.5" title={rec?.tip}>
                      <span className="text-muted-foreground">{impactLabel}</span>
                      <span className="font-mono">{baseTotal}</span>
                      <span>→</span>
                      <span className="font-mono font-semibold">{newTotal}</span>
                      <span className={`font-semibold ${impactClass}`}>
                        {impactDelta > 0 ? `▲ +${impactDelta}` : impactDelta < 0 ? `▼ ${impactDelta}` : "Bez zmian"}
                      </span>
                      {rec && <span className={`stat-rec ${rec.cls}`} title={rec.tip}>{rec.label}</span>}
                    </div>
                  )}
                  {isEquipped && (
                    <div className="text-xs mt-1 flex flex-wrap items-center gap-1.5">
                      <span className="stat-rec rec-equipped">✓ Założony</span>
                      {canUpgrade && (
                        <span className="text-muted-foreground" title={`Po ulepszeniu +${nextStat - cur}`}>
                          +1 → <span className="font-mono font-semibold stat-cmp-better">{nextStat}</span>
                        </span>
                      )}
                    </div>
                  )}
                </div>
                <div className="inventory-item-actions grid w-full grid-cols-[auto_1fr_1fr_auto] items-center gap-1.5 sm:flex sm:w-auto">
                  <Button size="sm" variant="ghost" className="h-11 w-11 sm:h-8 sm:w-8 p-0 text-xs"
                    ref={it.id === firstRevealedId ? firstRevealedButton : undefined}
                    aria-expanded={isExpanded}
                    aria-controls={isExpanded ? comparisonId : undefined}
                    aria-label={isExpanded ? "Zwiń porównanie" : "Rozwiń porównanie"}
                    onClick={() => setExpandedId(isExpanded ? null : it.id)}>
                    {isExpanded ? "▲" : "▼"}
                  </Button>
                  <Button size="sm" variant="default" className="h-11 sm:h-8 px-2 text-xs"
                    disabled={isEquipped}
                    onClick={() => onEquip(it)}>Załóż</Button>
                  <Button size="sm" variant="outline" className="h-11 sm:h-8 px-2 text-xs"
                    aria-label={`Ulepsz ${it.name} za ${upCost} złota`}
                    onClick={() => dispatch({ type: "upgrade", itemId: it.id })}
                    disabled={it.level >= 10 || state.gold < upCost}>
                    🔨{it.level >= 10 ? "MAX" : upCost}
                  </Button>
                  <Button size="sm" variant="ghost" className="h-11 min-w-11 sm:h-8 sm:min-w-0 px-2 text-xs text-destructive"
                    aria-label={`Sprzedaj ${it.name}`}
                    onClick={() => dispatch({ type: "sell", itemId: it.id })}>💰</Button>
                </div>
              </div>
              <div id={isExpanded ? comparisonId : undefined} className={`cmp-panel tier-${it.tier} ${isExpanded ? "cmp-panel-open" : ""}`}>
                {isExpanded && <div className="cmp-panel-inner">
                  <div className="cmp-head">
                    <span className="cmp-label">Statystyka</span>
                    <span className="cmp-val text-muted-foreground">
                      {equipped ? `${equipped.name}${equipped.level ? ` +${equipped.level}` : ""}` : "— pusty —"}
                    </span>
                    <span className="cmp-arrow" />
                    <span className="cmp-val">{it.name}{it.level ? ` +${it.level}` : ""}</span>
                    <span className="cmp-delta text-muted-foreground">Δ</span>
                  </div>
                  {row("Tier",
                    equipped ? TIER_INFO[equipped.tier].label : "—",
                    TIER_INFO[it.tier].label,
                    equipped ? (tierMul === eqTierMul ? "=" : tierMul > eqTierMul ? `▲ ×${(tierMul/eqTierMul).toFixed(2)}` : `▼ ×${(tierMul/eqTierMul).toFixed(2)}`) : "nowy",
                    equipped ? (tierMul > eqTierMul ? "stat-cmp-better" : tierMul < eqTierMul ? "stat-cmp-worse" : "stat-cmp-same") : "stat-cmp-better"
                  )}
                  {row("iLvl",
                    equipped ? String(equipped.itemLevel) : "—",
                    String(it.itemLevel),
                    equipped ? (it.itemLevel === equipped.itemLevel ? "=" : it.itemLevel > equipped.itemLevel ? `▲ +${it.itemLevel - equipped.itemLevel}` : `▼ ${it.itemLevel - equipped.itemLevel}`) : "nowy",
                    equipped ? (it.itemLevel > equipped.itemLevel ? "stat-cmp-better" : it.itemLevel < equipped.itemLevel ? "stat-cmp-worse" : "stat-cmp-same") : ""
                  )}
                  {row("Stat bazowy",
                    equipped ? String(equipped.baseStat) : "—",
                    String(it.baseStat),
                    equipped ? (it.baseStat === equipped.baseStat ? "=" : `${it.baseStat > equipped.baseStat ? "▲ +" : "▼ "}${it.baseStat - equipped.baseStat}`) : "nowy",
                    equipped ? (it.baseStat > equipped.baseStat ? "stat-cmp-better" : it.baseStat < equipped.baseStat ? "stat-cmp-worse" : "stat-cmp-same") : ""
                  )}
                  {row("Mnożnik tieru",
                    equipped ? `×${eqTierMul.toFixed(1)}` : "—",
                    `×${tierMul.toFixed(1)}`,
                    equipped ? (tierMul === eqTierMul ? "=" : `${tierMul > eqTierMul ? "▲ +" : "▼ "}${(tierMul - eqTierMul).toFixed(1)}`) : "",
                    equipped ? (tierMul > eqTierMul ? "stat-cmp-better" : tierMul < eqTierMul ? "stat-cmp-worse" : "stat-cmp-same") : ""
                  )}
                  {row("Ulepszenie",
                    equipped ? `+${equipped.level} (×${eqUpMul.toFixed(1)})` : "—",
                    `+${it.level} (×${upMul.toFixed(1)})`,
                    equipped ? (it.level === equipped.level ? "=" : `${it.level > equipped.level ? "▲ +" : "▼ "}${it.level - equipped.level}`) : "",
                    equipped ? (it.level > equipped.level ? "stat-cmp-better" : it.level < equipped.level ? "stat-cmp-worse" : "stat-cmp-same") : ""
                  )}
                  <div className="cmp-divider" />
                  {row("Moc itemu",
                    equipped ? `+${eqStat}` : "0",
                    `+${cur}`,
                    delta === 0 ? "=" : `${delta > 0 ? "▲ +" : "▼ "}${delta} (${pctDelta > 0 ? "+" : ""}${pctDelta.toFixed(0)}%)`,
                    deltaCls
                  )}
                  {row(impactLabel,
                    String(baseTotal),
                    String(newTotal),
                    impactDelta === 0 ? "=" : `${impactDelta > 0 ? "▲ +" : "▼ "}${impactDelta} (${impactPct > 0 ? "+" : ""}${impactPct.toFixed(1)}%)`,
                    impactDelta > 0 ? "stat-cmp-better" : impactDelta < 0 ? "stat-cmp-worse" : "stat-cmp-same"
                  )}
                  {it.level < 10 && (
                    <div className="cmp-foot text-xs">
                      <span className="text-muted-foreground">Po 🔨 +1:</span>
                      <span className="font-mono font-semibold stat-cmp-better">+{nextStat}</span>
                      <span className="text-muted-foreground">({nextStat - cur > 0 ? "+" : ""}{nextStat - cur} mocy)</span>
                      <span className="text-muted-foreground ml-auto">koszt: {upCost}🪙</span>
                    </div>
                  )}
                </div>}
              </div>
              </div>
            );
          })}
        </div>
        {nextCount > 0 && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs tabular-nums text-muted-foreground" aria-live="polite">
              Wyświetlono {shown.length} z {filtered.length}
            </p>
            <Button className="min-h-11" variant="outline" onClick={() => {
              setFirstRevealedId(filtered[shown.length].id);
              setVisibleCount(shown.length + nextCount);
            }}>
              Pokaż kolejne {nextCount}
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}

function ShopPanel({ state, dispatch }: any) {
  return (
    <Card className="p-2 sm:p-3 mt-2 space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-base">Bagienny Sklep</h3>
        <Button size="sm" variant="outline" onClick={() => dispatch({ type: "refreshShop" })} disabled={state.gold < 25}>
          🔄 Odśwież (25🪙)
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">Auto-odświeżenie za {state.shopRefreshIn} mobów</p>
      {state.shop.length === 0 && <p className="text-sm italic">Pusto — wykupiłeś wszystko!</p>}
      {state.shop.map((o: any) => (
        <div key={o.id} className={`tier-row tier-${o.item.tier} flex flex-col sm:flex-row items-start sm:items-center gap-2 lefty-row`}>
          <div className="flex-1 min-w-0">
            <ItemBadge item={o.item} />
            <div className="text-xs text-muted-foreground">
              {SLOT_INFO[o.item.slot as Slot].label} · iLvl {o.item.itemLevel} · +{itemStat(o.item)}
            </div>
          </div>
          <Button size="sm" onClick={() => dispatch({ type: "buy", offerId: o.id })} disabled={state.gold < o.price} className="w-full sm:w-auto">
            🪙 {o.price}
          </Button>
        </div>
      ))}
    </Card>
  );
}

function AchievementsPanel({ state }: any) {
  const unlockedSet = useMemo(() => new Set<string>(state.achievements), [state.achievements]);
  const unlocked = ACHIEVEMENTS.filter(a => unlockedSet.has(a.id));
  const locked = ACHIEVEMENTS.filter(a => !unlockedSet.has(a.id));
  return (
    <Card className="p-2 sm:p-3 mt-2 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-base">🏆 Osiągnięcia</h3>
        <Badge variant="secondary">{unlocked.length} / {ACHIEVEMENTS.length}</Badge>
      </div>
      <div className="space-y-1.5">
        {unlocked.map(a => (
          <div key={a.id} className="ach-row ach-unlocked">
            <span className="text-2xl" aria-hidden>{a.icon}</span>
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-sm text-primary">{a.title}</div>
              <div className="text-xs text-muted-foreground truncate">{a.desc}</div>
            </div>
            <span className="text-xs text-primary">✓</span>
          </div>
        ))}
        {locked.map(a => (
          <div key={a.id} className="ach-row ach-locked">
            <span className="text-2xl grayscale" aria-hidden>{a.icon}</span>
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-sm">{a.title}</div>
              <div className="text-xs text-muted-foreground truncate">{a.desc}</div>
            </div>
            <span className="text-xs text-muted-foreground">🔒</span>
          </div>
        ))}
      </div>
    </Card>
  );
}

function LogPanel({ state }: any) {
  return (
    <Card className="p-2 sm:p-3 mt-2">
      <h3 className="font-display text-base mb-2">Dziennik</h3>
      <NarratorCaptions variant="inline" />
      <ul className="space-y-1 text-sm mt-2">
        {state.log.map((l: string, i: number) => (
          <li key={i} className="text-muted-foreground border-b border-border/40 pb-1 last:border-0">{l}</li>
        ))}
      </ul>
    </Card>
  );
}
