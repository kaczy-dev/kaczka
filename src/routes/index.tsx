import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useGameState, clickDamage, autoDps } from "@/game/useGameState";
import { useAutoRankSubmit } from "@/hooks/useAutoRankSubmit";
import { StrategyHud } from "@/components/StrategyHud";
import { ZONES, MOBS_PER_BOSS, TIER_INFO, SLOT_INFO, itemStat, upgradeCost, xpForLevel, expectedLegendariesPer1000, type Item, type Slot } from "@/game/data";
import { ACHIEVEMENTS } from "@/game/achievements";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { DropReveal } from "@/components/DropReveal";
import { BarTooltip } from "@/components/BarTooltip";
import { XpBar } from "@/components/XpBar";
import { AccessibilityPanel } from "@/components/AccessibilityPanel";
import { KeyboardHints } from "@/components/KeyboardHints";
import { MobileQuickActions } from "@/components/MobileQuickActions";
import { Leaderboard } from "@/components/Leaderboard";
import { useHotkeys } from "@/hooks/useHotkeys";
import { useNarrator } from "@/hooks/useNarrator";
import { NarratorCaptions } from "@/components/NarratorCaptions";
import { SkillBar } from "@/components/SkillBar";
import { MobAffixChip } from "@/components/MobAffixChip";
import { PrestigePanel } from "@/components/PrestigePanel";
import { EventsSummary } from "@/components/EventsSummary";
import { EventsJournal } from "@/components/EventsJournal";
import { EventsCharts } from "@/components/EventsCharts";
import { StatsAchievements } from "@/components/StatsAchievements";
import { RewardHistory } from "@/components/RewardHistory";
import { ChallengesPanel } from "@/components/ChallengesPanel";
import { ScreenshotGallery } from "@/components/ScreenshotGallery";

import { useSessionTracker } from "@/hooks/useSessionTracker";
import { trackEvent } from "@/game/events";
import { CloudSyncPanel } from "@/components/CloudSyncPanel";
import { GameSettingsPanel } from "@/components/GameSettingsPanel";
import { CsvExportPanel } from "@/components/CsvExportPanel";
import { DuckCoach } from "@/components/DuckCoach";
import { GoalStrategist } from "@/components/GoalStrategist";
import { playHit, playDefeat } from "@/game/audio";
import { DailyQuests } from "@/components/DailyQuests";
import { questProgress } from "@/game/quests";
import arenaBg from "@/assets/arena-gold.jpg";
import gangLeader from "@/assets/duck-gang-leader.png";

export const Route = createFileRoute("/")({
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
    startX.current = e.touches[0].clientX;
    startY.current = e.touches[0].clientY;
    startT.current = Date.now();
    locked.current = null;
    setAnimTo(null);
    setDx(0);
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
      className="sm:[&]:!transform-none touch-pan-y overflow-hidden"
      onTouchStart={onStart}
      onTouchMove={onMove}
      onTouchEnd={onEnd}
      onTouchCancel={onEnd}
    >
      <div style={{ transform: `translate3d(${translate}px,0,0)`, transition }}>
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
  const [shake, setShake] = useState(false);
  const [heroAttack, setHeroAttack] = useState(false);
  const [deathFx, setDeathFx] = useState<{ id: number; emoji: string; boss: boolean } | null>(null);
  const [popKey, setPopKey] = useState(0);
  const [tab, setTab] = useState<string>("inv");
  const [swipeProgress, setSwipeProgress] = useState(0);
  const navigate = useNavigate();
  const attackBtnRef = useRef<HTMLButtonElement>(null);

  const zone = ZONES[state.zoneId];
  const isBoss = state.mobIndex === MOBS_PER_BOSS - 1;
  const currentMob = isBoss ? zone.boss : zone.mobs[state.mobIndex % zone.mobs.length];
  const xpNeed = xpForLevel(state.level);

  useEffect(() => { setPopKey(k => k + 1); }, [state.mobIndex, state.zoneId]);

  // Zbieranie zdarzeń: czas sesji, legendarne dropy i odrodzenia.
  useSessionTracker();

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
    const defeated = dmg >= state.mobHp;
    playHit(crit);
    if (defeated) playDefeat(isBoss);
    setHeroAttack(false);
    requestAnimationFrame(() => setHeroAttack(true));
    setTimeout(() => setHeroAttack(false), 460);
    setShake(true);
    setTimeout(() => setShake(false), crit ? 380 : 250);
    const id = Date.now() + Math.random();
    setFloats(f => [...f, { id, value: dmg, x: 30 + Math.random() * 40, crit }]);
    setTimeout(() => setFloats(f => f.filter(x => x.id !== id)), 1000);
    if (defeated) {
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
    e: () => { if (state.lastDrop) dispatch({ type: "equip", itemId: state.lastDrop.item.id }); },
    s: () => dispatch({ type: "sellAllCommon" }),
    r: () => dispatch({ type: "refreshShop" }),
    u: () => dispatch({ type: "equipBestPerSlot" }),
    q: () => dispatch({ type: "castSkill", id: "furia" }),
    w: () => dispatch({ type: "castSkill", id: "fala" }),
    t: () => dispatch({ type: "castSkill", id: "wir" }),
    "/": () => attackBtnRef.current?.focus(),
  }, [clickDmg, state.lastDrop]);

  return (
    <main id="main-content" className="game-shell min-h-screen px-2 sm:px-3 py-3 sm:py-4 max-w-2xl mx-auto pb-36 sm:pb-0">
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
      <Card className="arena-diorama relative overflow-hidden p-4 mb-3 bg-card/80 backdrop-blur panel-frame">
        <div
          className="arena-diorama-bg absolute inset-0 pointer-events-none bg-cover bg-center"
          style={{ backgroundImage: `url(${arenaBg})` }}
          aria-hidden
        />
        <div className="arena-diorama-depth" aria-hidden>
          <img className={`gang-leader-art ${heroAttack ? "is-attacking" : ""}`} src={gangLeader} width={1024} height={1024} alt="" />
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
        </div>
        <div className="arena-diorama-shade absolute inset-0 pointer-events-none" aria-hidden />
        <div className="relative">

        <div className="arena-command-bar">
          <div className="arena-location">
            <span className="arena-kicker">Terytorium gangu</span>
            <ZonePicker state={state} dispatch={dispatch} />
          </div>
          <div className="combat-readout" aria-label="Parametry walki">
            <span title="Wygrane rundy"><small>RUNDY</small><b>🏆 {state.totals.roundsWon}</b></span>
            <span><small>DPS</small><b>{dps}</b></span>
            <span title={`${(critChance * 100).toFixed(1)}% szans · ×${critMult.toFixed(2)} mnożnik`}><small>KRYT</small><b>{Math.round(critChance * 100)}%</b></span>
          </div>
        </div>
        <div className="mt-2"><StrategyHud /></div>

        <div
          className={`round-track ${isBoss ? "is-boss-round" : ""}`}
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={state.round.target}
          aria-valuenow={state.round.points}
          aria-label={isBoss ? "Walka z bossem — pokonaj go, aby wygrać rundę" : `Punkty rundy: ${state.round.points} z ${state.round.target}`}
        >
          <div className="round-track-fill" style={{ width: `${Math.min(100, (state.round.points / state.round.target) * 100)}%` }} />
          <span className="round-track-label">
            {isBoss ? "💀 BOSS — wygraj rundę!" : `🎯 ${state.round.points} / ${state.round.target} pkt do bossa`}
          </span>
        </div>

        <div className="arena-stage relative flex flex-col items-center py-6 select-none">
          {floats.map(f => (
            <div
              key={f.id}
              className={`absolute top-12 font-display pointer-events-none animate-float-up ${f.crit ? "text-3xl text-destructive drop-shadow-[0_0_8px_oklch(0.7_0.2_25/0.8)]" : "text-2xl text-gold"}`}
              style={{ left: `${f.x}%` }}
            >
              {f.crit && "💥 "}-{f.value}{f.crit && "!"}
            </div>
          ))}
          <div className={`mob-stage relative ${shake ? "is-hit" : ""}`}>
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
              key={popKey}
              onClick={handleClick}
              aria-label={`Atakuj ${currentMob.name}`}
              className={`mob-target relative text-6xl sm:text-8xl mb-3 transition-transform active:scale-95 cursor-pointer animate-pop ${isBoss ? "boss-aura" : ""} ${shake ? "animate-shake" : ""}`}
            >
              {currentMob.emoji}
            </button>
            <div className="mob-floor" aria-hidden />
          </div>
          <div className="mob-eyebrow">{isBoss ? "BOSS STREFY" : "CEL BIEŻĄCY"}</div>
          <div className={`mob-name font-display text-xl ${isBoss ? "text-destructive" : "text-foreground"}`}>
            {isBoss && "👑 "}{currentMob.name}
          </div>
          {state.mobAffix && <MobAffixChip affix={state.mobAffix} className="mt-1" />}
          <div className="w-full mt-3 relative">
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
              <div className={`relative h-6 rounded-full overflow-hidden border border-border/80 hp-track ${(state.mobHp / state.mobMaxHp) * 100 < 25 && state.mobHp > 0 ? "hp-alert" : ""}`}>
                <div
                  className={`absolute inset-y-0 left-0 rounded-full transition-[width] duration-300 ease-out ${
                    isBoss ? "hp-bar-boss" : "hp-bar-normal"
                  } ${(state.mobHp / state.mobMaxHp) * 100 < 25 ? "hp-bar-low" : ""}`}
                  style={{ width: `${(state.mobHp / state.mobMaxHp) * 100}%` }}
                />
                <div className="absolute inset-0 hp-shine pointer-events-none rounded-full" />
                <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white tabular-nums tracking-wide drop-shadow-[0_1px_3px_rgba(0,0,0,1)]">
                  {state.mobHp.toLocaleString()} / {state.mobMaxHp.toLocaleString()} HP
                </div>
              </div>
            </BarTooltip>
            {(state.mobHp / state.mobMaxHp) * 100 < 25 && state.mobHp > 0 && (
              <div className="absolute left-1/2 -translate-x-1/2 -top-3 hp-warn-label text-[10px] font-display tracking-widest px-2 py-0.5 rounded-full pointer-events-none z-10">
                ⚠ LOW HP
              </div>
            )}
          </div>
        </div>

        <SkillBar state={state} onCast={(id) => dispatch({ type: "castSkill", id })} />
        <div className="combat-actions grid grid-cols-2 sm:grid-cols-[1fr_auto] gap-2 lefty-swap">
          <Button ref={attackBtnRef} onClick={handleClick} size="lg" className="btn-attack w-full font-display text-lg tracking-wider">
            ⚔️ ATAKUJ ({clickDmg} dmg)
          </Button>
          <Button asChild size="lg" variant="outline" className="font-display tracking-wider">
            <Link to="/battle">🏟️ ARENA</Link>
          </Button>
        </div>
        </div>
      </Card>


      {/* Tabs */}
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
          <TabsContent value="inv"><InventoryPanel state={state} dispatch={dispatch} /></TabsContent>
          <TabsContent value="shop"><ShopPanel state={state} dispatch={dispatch} /></TabsContent>
          <TabsContent value="quests">
            <DailyQuests state={state} onClaim={(questId) => dispatch({ type: "claimQuest", questId })} />
          </TabsContent>
          <TabsContent value="stats"><StatsPanel state={state} dispatch={dispatch} dps={dps} clickDmg={clickDmg} /></TabsContent>
          <TabsContent value="ach"><AchievementsPanel state={state} /></TabsContent>
          <TabsContent value="rank"><Leaderboard state={state} clickDmg={clickDmg} dps={dps} onReward={(gold, xp, label) => dispatch({ type: "grantReward", gold, xp, label })} /></TabsContent>
          <TabsContent value="log"><LogPanel state={state} dispatch={dispatch} /></TabsContent>
        </SwipeableTabs>
      </Tabs>

      {/* Mobilny pasek szybkich akcji (kontekstowy) */}
      <MobileQuickActions tab={tab} state={state} dispatch={dispatch} setTab={setTab} />

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-bottom-nav sm:hidden" role="tablist" aria-label="Sekcje">
        {(() => {
          const items = [
            { value: "inv", icon: "🎒", label: "Eq" },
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
                    role="tab"
                    aria-selected={tab === t.value}
                    onClick={() => setTab(t.value)}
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
        drop={state.lastDrop}
        onClose={() => dispatch({ type: "dismissDrop" })}
        onEquip={(id) => dispatch({ type: "equip", itemId: id })}
      />

      <OfflineSummaryModal summary={state.offlineSummary} onClose={() => dispatch({ type: "dismissOffline" })} />
    </main>
  );
}

function ZonePicker({ state, dispatch }: { state: ReturnType<typeof useGameState>["state"]; dispatch: ReturnType<typeof useGameState>["dispatch"] }) {
  return (
    <select
      value={state.zoneId}
      onChange={e => dispatch({ type: "selectZone", zoneId: Number(e.target.value) })}
      className="bg-secondary text-secondary-foreground border border-border rounded-md px-2 py-1 text-sm font-semibold"
    >
      {ZONES.map(z => {
        const locked = z.id > state.unlockedZone;
        return (
          <option key={z.id} value={z.id} disabled={locked}>
            {locked ? `🔒 ${z.name} (Lvl ${z.unlockLevel})` : `🗺️ ${z.name}`}
          </option>
        );
      })}
    </select>
  );
}

function InventoryPanel({ state, dispatch }: any) {
  const commonCount = state.inventory.filter((i: Item) => i.tier === "common").length;
  const TIER_ORDER: Item["tier"][] = ["common", "rare", "epic", "duck"];
  const rareOrLess = state.inventory.filter((i: Item) => TIER_ORDER.indexOf(i.tier) <= 1).length;
  const [tierFilter, setTierFilter] = useState<"all" | Item["tier"]>("all");
  const [slotFilter, setSlotFilter] = useState<"all" | Slot>("all");
  const [sortBy, setSortBy] = useState<"power-desc" | "power-asc" | "tier" | "level">("power-desc");
  const [expandedId, setExpandedId] = useState<string | null>(null);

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
            <div className="inv-toolbar-group" role="group" aria-label="Filtr tier">
              {([
                { v: "all", l: "Wszystko" },
                { v: "common", l: "Pospolite" },
                { v: "rare", l: "Rzadkie" },
                { v: "epic", l: "Epickie" },
                { v: "duck", l: "Legendarne" },
              ] as const).map(o => (
                <button key={o.v} type="button"
                  className={`inv-chip ${tierFilter === o.v ? "inv-chip-active" : ""}`}
                  onClick={() => setTierFilter(o.v as any)}>
                  {o.l}
                </button>
              ))}
            </div>
            <div className="inv-toolbar-group" role="group" aria-label="Filtr slot">
              {([
                { v: "all", l: "🎯" },
                { v: "weapon", l: "⚔️" },
                { v: "helmet", l: "🪖" },
                { v: "armor", l: "🛡️" },
                { v: "amulet", l: "📿" },
              ] as const).map(o => (
                <button key={o.v} type="button"
                  className={`inv-chip ${slotFilter === o.v ? "inv-chip-active" : ""}`}
                  onClick={() => setSlotFilter(o.v as any)}>
                  {o.l}
                </button>
              ))}
            </div>
            <div className="inv-toolbar-spacer" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="inv-chip"
              aria-label="Sortuj"
            >
              <option value="power-desc">Moc ↓</option>
              <option value="power-asc">Moc ↑</option>
              <option value="tier">Tier</option>
              <option value="level">Poziom +</option>
            </select>
          </div>
        )}

        {state.inventory.length === 0 && <p className="text-sm text-muted-foreground italic">Pusto. Zabij więcej kaczek!</p>}
        {state.inventory.length > 0 && filtered.length === 0 && (
          <p className="text-sm text-muted-foreground italic">Brak przedmiotów pasujących do filtrów.</p>
        )}
        <div className="space-y-2">
          {filtered.map((it: Item) => {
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
            const isWeapon = it.slot === "weapon";
            const impactLabel = isWeapon ? "Obrażenia" : "DPS";
            const baseTotal = isWeapon ? clickDamage(state) : autoDps(state);
            const simState = { ...state, equipped: { ...state.equipped, [it.slot]: it } } as typeof state;
            const newTotal = isWeapon ? clickDamage(simState) : autoDps(simState);
            const impactDelta = newTotal - baseTotal;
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
                      <span className="text-muted-foreground">vs założony:</span>
                      <span className="font-mono">{eqStat}</span>
                      <span>→</span>
                      <span className="font-mono font-semibold">{cur}</span>
                      <span className={`font-semibold ${deltaCls}`}>
                        {delta > 0 ? `▲ +${delta}` : delta < 0 ? `▼ ${delta}` : "= 0"}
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
                <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-xs"
                  aria-expanded={isExpanded}
                  aria-label={isExpanded ? "Zwiń porównanie" : "Rozwiń porównanie"}
                  onClick={() => setExpandedId(isExpanded ? null : it.id)}>
                  {isExpanded ? "▲" : "▼"}
                </Button>
                <Button size="sm" variant="default" className="h-8 px-2 text-xs w-full sm:w-auto"
                  disabled={isEquipped}
                  onClick={() => dispatch({ type: "equip", itemId: it.id })}>Załóż</Button>
                <Button size="sm" variant="outline" className="h-8 px-2 text-xs w-full sm:w-auto"
                  onClick={() => dispatch({ type: "upgrade", itemId: it.id })}
                  disabled={it.level >= 10 || state.gold < upCost}>
                  🔨{it.level >= 10 ? "MAX" : upCost}
                </Button>
                <Button size="sm" variant="ghost" className="h-8 px-2 text-xs text-destructive w-full sm:w-auto"
                  onClick={() => dispatch({ type: "sell", itemId: it.id })}>💰</Button>
              </div>
              <div className={`cmp-panel tier-${it.tier} ${isExpanded ? "cmp-panel-open" : ""}`}>
                <div className="cmp-panel-inner">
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
                  {row(`Twój ${impactLabel}`,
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
                </div>
              </div>
              </div>
            );
          })}
        </div>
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

function StatsPanel({ state, dispatch, dps, clickDmg }: any) {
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

      <CloudSyncPanel />

      <ScreenshotGallery level={state.level} />

      <EventsSummary />

      <EventsCharts />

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

function OfflineSummaryModal({ summary, onClose }: { summary: any; onClose: () => void }) {
  useEffect(() => {
    if (!summary) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [summary, onClose]);

  if (!summary) return null;
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center px-4 bg-background/70 backdrop-blur-sm"
         role="dialog" aria-modal="true" aria-labelledby="offline-title" onClick={onClose}>
      <Card className="relative w-full max-w-sm p-5 text-center space-y-3 border-primary/40"
            onClick={(e) => e.stopPropagation()}>
        <div className="text-5xl" aria-hidden>💤</div>
        <h2 id="offline-title" className="font-display text-2xl text-primary tracking-wider">Postęp offline</h2>
        <p className="text-sm text-muted-foreground">
          Twoje kaczki walczyły dalej przez <strong className="text-foreground">{formatDuration(summary.seconds)}</strong>.
        </p>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <Stat label="Mobów" value={summary.kills} />
          <Stat label="Bossów" value={summary.bossKills} accent="text-destructive" />
          <Stat label="Złoto" value={`+${summary.gold} 🪙`} accent="text-gold" />
          <Stat label="XP" value={`+${summary.xp}`} accent="text-primary" />
        </div>
        <Button className="w-full font-display tracking-wider" onClick={onClose} autoFocus>
          ✦ Odbieram!
        </Button>
      </Card>
    </div>
  );
}

function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${r}s`;
  return `${r}s`;
}
