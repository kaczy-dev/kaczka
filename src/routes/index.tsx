import { TechniquePicker } from "@/components/TechniquePicker";
import { attackModes, techniques, linkStrike, nextTechnique, type Technique, type AttackMode } from "@/game/homeTechniques";
import "@/components/campaign-mobile.css";
import { FinisherImpact } from "@/components/FinisherImpact";
import { gems, hasSocket } from "@/game/campaignBranches";
import { legendaryRecipe } from "@/game/campaignLegends";
import { forgeBudget, forgeTrait } from "@/game/campaignForge";
import { useCombatCombo } from "@/hooks/useCombatCombo";
import { campaignComboTalentMs } from "@/game/campaignTalents";
import type { CSSProperties } from "react";
import { scenes } from "@/graphics/scenes";
import { brokenEquipmentSet, breaksPortSet, isPortPiece, portSetCount } from "@/game/portSet";
import { missingSetPieces, setRewardForLandmark, setRewardKeys, setRewards, setRewardWins, type SetRewardKey } from "@/game/setRewards";
import { isStreetPiece, streetComboGraceMs, streetSetCount } from "@/game/streetSet";
import { isRusalkaPiece, rusalkaSetCount } from "@/game/rusalkaSet";
import { ComboMeter } from "@/components/ComboMeter";
import type { Counter } from "@/game/bossReaction";
import { SettingsDialog } from "@/components/SettingsDialog";
import { Swords, Hammer, Backpack, Castle, Coins, Footprints, Maximize2, Minimize2, RefreshCw, Search, Store, X } from "lucide-react";
import { EquipmentItem } from "@/components/EquipmentItem";
import { MobileNavigation } from "@/components/MobileNavigation";
import { compactCombat, useAttackButton, useDamageBurst } from "@/hooks/useCombatInput";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { lazy, memo, Suspense, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { hasPublicSupabaseConfig } from "@/integrations/supabase/publicConfig";
import { comboWindowMs, useGameState, equipmentImpact, lootUpgrade, sellPrice, type GameState } from "@/game/useGameState";
import { useMobileCombat } from "@/hooks/use-mobile";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useAutoRankSubmit } from "@/hooks/useAutoRankSubmit";
import { StrategyHud } from "@/components/StrategyHud";
import { ZONES, MAX_UPGRADE, MOBS_PER_BOSS, TIER_INFO, SLOT_INFO, itemStat, upgradeCost, xpForLevel, type Item, type Slot } from "@/game/data";
import { ACHIEVEMENTS, FORGE_MILESTONES, highestUpgrade } from "@/game/achievements";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RoundProgress } from "@/components/RoundProgress";
import { ExpeditionSummary } from "@/components/ExpeditionSummary";
import { CombatRewardFeedback } from "@/components/CombatRewardFeedback";
import { OfflineSummaryModal } from "@/components/OfflineSummaryModal";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BarTooltip } from "@/components/BarTooltip";
import { XpBar } from "@/components/XpBar";
import { MobileQuickActions } from "@/components/MobileQuickActions";
import { useHotkeys } from "@/hooks/useHotkeys";
import { useRestartableAnimation } from "@/hooks/useRestartableAnimation";
import { useNarrator } from "@/hooks/useNarrator";
import { NarratorCaptions } from "@/components/NarratorCaptions";
import { SkillBar } from "@/components/SkillBar";
import { FirstRoundHint } from "@/components/FirstRoundHint";
import { CombatTargetStatus } from "@/components/CombatTargetStatus";
import { bossEffect, CombatTargetArt } from "@/components/CombatTargetArt";
import { BossDodge, BossReactionCue } from "@/components/BossReaction";
import { CampaignHero } from "@/components/CampaignHero";
import { DodgeTraining } from "@/components/DodgeTraining";
import { StreetWalkLink } from "@/components/StreetWalkLink";
import { useBossReaction } from "@/hooks/useBossReaction";
import { combatNumber } from "@/game/combatNumber";
import { portowcyDopingActive } from "@/game/cityCombatEvents";
import { CombatDamage } from "@/components/CombatDamage";
import { shouldReduceMotion } from "@/lib/reducedMotion";

import { trackEvent } from "@/game/events";
import { playHit, playDefeat } from "@/game/audio";
import { questProgress } from "@/game/quests";
import arenaBg from "@/assets/arena-gold.jpg";
import { SzczecinBackdrop } from "@/components/SzczecinScene";
import { CityDiscovery } from "@/components/CityDiscovery";
import { ZoneAtlas } from "@/components/ZoneAtlas";
import { LuczniczaCorner } from "@/components/LuczniczaCorner";
import gangLeader from "@/assets/duck-gang-leader.webp";
import gangLeaderCompact from "@/assets/duck-gang-leader-480.webp";
import gangLeaderMobile from "@/assets/duck-gang-leader-600.webp";
import "@/components/kaczygang-logo.css";

const Leaderboard = lazy(() =>
  import("@/components/Leaderboard").then(({ Leaderboard }) => ({ default: Leaderboard })),
);
const StatsPanel = lazy(() => import("@/components/StatsPanel"));
const QuestsPanel = lazy(() => import("@/components/QuestsPanel"));

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): { panel?: "quests" | "stats"; section?: "expedition" } => {
    if (search.panel === "stats") return { panel: "stats" };
    if (search.panel !== "quests") return {};
    return search.section === "expedition" ? { panel: "quests", section: "expedition" } : { panel: "quests" };
  },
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

const TAB_ORDER = ["inv", "shop", "quests", "stats", "ach", "rank", "log"] as const;

function SwipeableTabs({
  tab,
  setTab,
  order,
  children,
}: {
  tab: string;
  setTab: (v: string) => void;
  order: readonly string[];
  children: React.ReactNode;
}) {
  const startX = useRef<number | null>(null);
  const startY = useRef<number | null>(null);
  const startT = useRef<number>(0);
  const locked = useRef<"h" | "v" | null>(null);
  const [dx, setDx] = useState(0);
  const distance = useRef(0);
  const resetGesture = useCallback(() => {
    startX.current = null;
    startY.current = null;
    locked.current = null;
    distance.current = 0;
    setDx(0);
  }, []);

  useEffect(() => {
    resetGesture();
    window.addEventListener("resize", resetGesture);
    return () => window.removeEventListener("resize", resetGesture);
  }, [tab, resetGesture]);

  const onStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return resetGesture();
    if (e.target instanceof Element && e.target.closest("button, a, input, select, textarea, [role='slider']")) return;
    startX.current = e.touches[0].clientX;
    startY.current = e.touches[0].clientY;
    startT.current = Date.now();
    locked.current = null;
    distance.current = 0;
  };
  const onMove = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return resetGesture();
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
      distance.current = next;
      if (shouldReduceMotion()) return;
      setDx(next);
    }
  };
  const onEnd = () => {
    if (locked.current === "h" && startX.current != null) {
      const dt = Date.now() - startT.current;
      const width = window.innerWidth || 360;
      const idx = order.indexOf(tab);
      const threshold = Math.min(80, width * 0.18);
      const moved = distance.current;
      const fast = Math.abs(moved) >= 24 && Math.abs(moved) / Math.max(dt, 1) > 0.5;
      const next = idx - Math.sign(moved);
      if ((Math.abs(moved) >= threshold || fast) && order[next]) setTab(order[next]);
    }
    resetGesture();
  };

  return (
    <div
      className="overflow-hidden [touch-action:pan-y_pinch-zoom]"
      onTouchStart={onStart}
      onTouchMove={onMove}
      onTouchEnd={onEnd}
      onTouchCancel={resetGesture}
    >
      <div className="game-panel-swipe md:!transform-none" style={{ transform: `translate3d(${dx}px,0,0)`, transition: dx ? "none" : "transform 160ms ease-out" }}>
        {children}
      </div>
    </div>
  );
}


function KaczygangPage() {
  const { state, dispatch, loaded, performClick, clickDmg, dps, critChance, critMult } = useGameState("campaign");
  useAutoRankSubmit(state);
  useNarrator(state.log);
  const [criticalHit, setCriticalHit] = useState(0);
  const [shake, restartShake] = useRestartableAnimation();
  const [heroAttack, restartHeroAttack] = useRestartableAnimation();
  const [deathFx, setDeathFx] = useState<{ id: number; emoji: string; boss: boolean } | null>(null);
  const [popKey, setPopKey] = useState(0);
  const { panel, section } = Route.useSearch();
  const [questSection, setQuestSection] = useState<"daily" | "expedition">(section ?? "daily");
  const [tab, setTab] = useState<string>(panel ?? "inv");
  const [forgeItem, setForgeItem] = useState("");
  const [combatFocus, setCombatFocus] = useState(false);
  const navigate = useNavigate();
  const attackBtnRef = useRef<HTMLButtonElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const panelsRef = useRef<HTMLDivElement>(null);
  const dismissDrop = useCallback(() => dispatch({ type: "dismissDrop" }), [dispatch]);

  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const measure = () => header.parentElement?.style.setProperty("--game-header-height", header.offsetHeight + "px");
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    return () => observer.disconnect();
  }, []);

  const openMobilePanel = useCallback((value: string, destination: "daily" | "expedition" = "daily") => {
    if (value === "quests") setQuestSection(destination);
    setTab(value);
    // Measure the destination after the selected panel has been rendered.
    requestAnimationFrame(() => {
      panelsRef.current?.focus({ preventScroll: true });
      panelsRef.current?.scrollIntoView({ block: "start" });
    });
  }, []);

  useEffect(() => {
    if (panel) openMobilePanel(panel, section);
  }, [panel, section, openMobilePanel]);

  const returnToCombat = useCallback(() => {
    const attack = attackBtnRef.current;
    if (!attack) return;
    attack.focus({ preventScroll: true });
    const arena = attack.closest(".arena-diorama");
    arena?.scrollIntoView({ block: "start" });
    if (compactCombat()) {
      attack.closest(".home-combat")?.querySelector(".skill-bar")
        ?.scrollIntoView({ block: "nearest" });
    }
  }, []);
  const openShop = useCallback(() => openMobilePanel("shop"), [openMobilePanel]);
  const [lastPurchasedId, setLastPurchasedId] = useState<string | null>(null);
  const showPurchasedItem = useCallback((itemId: string) => {
    setLastPurchasedId(itemId);
    openMobilePanel("inv");
  }, [openMobilePanel]);
  const clearPurchasedItem = useCallback(() => setLastPurchasedId(null), []);

  const zone = ZONES[state.zoneId];
  const rewardKey = setRewardForLandmark(zone.landmark);
  const rewardProgress = rewardKey ? state[rewardKey] : undefined;
  const rewardReady = (rewardProgress?.wins ?? 0) >= setRewardWins;
  const canClaimSetPiece = rewardReady && rewardKey && missingSetPieces(rewardKey, state.inventory, state.equipped).length > 0;
  const showSetGoal = !rewardProgress?.claimed && (canClaimSetPiece || (!rewardReady && state.mobIndex === MOBS_PER_BOSS - 1));
  const lighting = useMemo(() => {
    if (!zone.landmark) return;
    const { light, source: [x, y] } = scenes[zone.landmark];
    return {
      "--rim-color": `#${light.toString(16).padStart(6, "0")}`,
      "--rim-x": `${(x - 0.5) * 9}px`,
      "--rim-y": `${(y - 0.6) * 6}px`,
      "--shadow-offset": `${(0.5 - x) * 24}%`,
    } as CSSProperties;
  }, [zone.landmark]);
  const selectZone = useCallback((zoneId: number) => dispatch({ type: "selectZone", zoneId }), [dispatch]);
  const isBoss = state.mobIndex === MOBS_PER_BOSS - 1;
  const currentMob = isBoss ? zone.boss : zone.mobs[state.mobIndex % zone.mobs.length];
  const xpNeed = xpForLevel(state.level);

  useEffect(() => {
    setDeathFx(null);
  }, [state.zoneId]);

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

  const windowMs = comboWindowMs(state.stats.vitality) + campaignComboTalentMs(state);
  const streetGrace = isBoss && streetSetCount(state.equipped) === 2 ? streetComboGraceMs : 0;
  const { combo, registerHit, savedCombo, displayWindowMs } = useCombatCombo(
    `${state.zoneId}:${state.mobIndex}:${state.totals.kills}:${state.lastSavedTs}`, windowMs, streetGrace);
  const [mode, setMode] = useState<AttackMode>("auto");
  const chain = useRef<Technique[]>([]);
  function cycleTechnique() {
    setMode(current => attackModes[(attackModes.indexOf(current) + 1) % attackModes.length]);
  }
  const [perfectCounter, restartPerfectCounter] = useRestartableAnimation();
  const reaction = useBossReaction(state, strike, "campaign");
  const handleClick = reaction.attack;
  const attackInput = useAttackButton(handleClick, reaction.phase === "idle" ? reaction.encounter : undefined);
  const { burst, showDamage } = useDamageBurst(state.zoneId, state.totals.kills);

  useEffect(() => {
    if (!deathFx) return;
    const timer = window.setTimeout(() => setDeathFx(null), 620);
    return () => window.clearTimeout(timer);
  }, [deathFx]);

  function strike(counter: Counter, directionBonus = false) {
    const defeatedMob = currentMob;
    const sequence = registerHit();
    const move = nextTechnique(mode, sequence - 1);
    const link = counter ? {bonus:false,chain:[]} : linkStrike(chain.current, move, sequence);
    chain.current = link.chain;
    const { dmg, crit, finisher } = performClick(sequence, counter, directionBonus, link.bonus);
    if (counter === "perfect") restartPerfectCounter(480);
    const animate = !shouldReduceMotion();
    const defeated = dmg >= state.mobHp;
    if (!counter || counter === "exposed") playHit(crit);
    if (defeated) playDefeat(isBoss);
    if (animate) {
      if (crit) setCriticalHit(sequence => sequence + 1);
      if (!zone.landmark) restartHeroAttack(460);
      if (!isBoss || !bossEffect(zone.id) || !compactCombat()) restartShake(crit ? 380 : 250);
    }
    showDamage(dmg, crit, Boolean(counter && counter !== "exposed"), finisher, move, link.bonus);
    if (animate && defeated && (isBoss ? !bossEffect(zone.id) : !defeatedMob.art)) {
      setDeathFx({ id: Date.now() + Math.random(), emoji: defeatedMob.emoji, boss: isBoss });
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
    e: event => { if (!event.repeat) cycleTechnique(); },
    g: () => {
      const upgrade = lootUpgrade(state, state.lastDrop);
      if (upgrade) dispatch({ type: "equip", itemId: upgrade.item.id });
    },
    s: () => dispatch({ type: "sellAllCommon" }),
    r: () => dispatch({ type: "refreshShop" }),
    u: () => dispatch({ type: "equipBestPerSlot" }),
    q: () => dispatch({ type: "castSkill", id: "furia" }),
    w: () => dispatch({ type: "castSkill", id: "fala", campaign: true }),
    d: reaction.dodge,
    t: () => dispatch({ type: "castSkill", id: "wir", campaign: true }),
    "/": () => attackBtnRef.current?.focus(),
  });

  return (
    <main id="main-content" data-combat-focus={combatFocus || undefined}
      className="game-shell mobile-game-shell min-h-screen px-2 sm:px-3 py-3 sm:py-4 max-w-2xl mx-auto">
      {/* Header */}
      <header ref={headerRef} className="glass-header mb-3">
        <div className="flex items-center justify-between gap-3">
          <div className="gang-identity">
            <span className="kaczygang-emblem" aria-hidden="true">
              <img src="/favicon.png" alt="" width={28} height={28} />
            </span>
            <div>
              <h1 className="kaczygang-logo font-display" aria-label="Kaczygang">
                <span aria-hidden="true" data-lettering="KACZYGANG"><b>KACZYGANG</b></span>
                <i className="kaczygang-mug" aria-hidden="true"><i /></i>
              </h1>
              <span className="gang-subtitle">{zone.name}</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="gold-chip text-xs sm:text-sm" aria-label={`Złoto: ${state.gold}`}>
              <span key={state.totals.kills} className="coin" aria-hidden><Coins size={16} /></span>
              <span className="tabular-nums" title={state.gold.toLocaleString("pl-PL")}>{combatNumber(state.gold)}</span>
            </span>
            <SettingsDialog campaign={{ state, dispatch }} />
            <Button type="button" variant="ghost" size="icon" className="combat-focus-toggle"
              aria-label="Tryb skupienia na walce" aria-pressed={combatFocus}
              onClick={() => setCombatFocus(value => !value)}>
              {combatFocus ? <Minimize2 size={18} aria-hidden /> : <Maximize2 size={18} aria-hidden />}
            </Button>
          </div>
        </div>
        <div className="combat-header-progress mt-2 grid grid-cols-[1fr_auto] items-center gap-2 text-sm">
          <BarTooltip
            title="Doświadczenie"
            current={state.xp}
            max={xpNeed}
            remainingLabel="Do następnego lvl"
            extraRows={[{ label: "Następny poziom", value: `Lvl ${state.level + 1}`, accent: "primary" }]}
          >
            <XpBar level={state.level} xp={state.xp} />
          </BarTooltip>
          <div className="flex items-center gap-1"><span className="text-foreground/80 tabular-nums font-medium text-xs">{state.xp}/{xpNeed}</span>
            <span className="level-chip text-xs sm:text-sm" aria-label={`Poziom ${state.level}`}>
              <span className="opacity-70">LVL</span>
              <span className="level-chip-num tabular-nums">{state.level}</span>
            </span>
          </div>
        </div>
      </header>

      {/* Arena */}
      <Card id="game-combat" className="arena-diorama relative overflow-hidden p-4 mb-3 bg-card/80 backdrop-blur panel-frame" data-city-arena={zone.landmark}>
        {!zone.landmark && (
          <div
            className="arena-diorama-bg absolute inset-0 pointer-events-none bg-cover bg-center"
            style={{ backgroundImage: `url(${arenaBg})` }}
            aria-hidden
          />
        )}
        {!zone.landmark && <div className="arena-diorama-depth" aria-hidden>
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
        </div>}
        {!zone.landmark && <div className="arena-diorama-shade absolute inset-0 pointer-events-none" aria-hidden />}
        <div className="relative home-combat" onContextMenu={event => {
          if (event.button !== 2 || !(event.target instanceof Element) ||
            !event.target.closest(".arena-stage, .combat-actions") || event.target.closest("a,select")) return;
          event.preventDefault();
          cycleTechnique();
        }}>
        <div className="arena-heading">
        <div className="arena-command-bar">
          <div className="arena-location">
            <span className="arena-kicker">Strefa walki</span>
            <div className="flex min-w-0 items-center gap-1">
              <ZoneAtlas
                currentZoneId={state.zoneId}
                cityStamps={state.cityStamps}
                unlockedZone={state.unlockedZone}
                onSelect={selectZone}
              />
              <Button asChild size="icon" variant="outline" className="min-h-[44px] min-w-[44px] shrink-0">
                <Link to="/training" search={{ walk: "lasztownia" }} aria-label="Spacer 3D po Łasztowni"
                  title="Spacer 3D po Łasztowni"><Footprints size={18} aria-hidden /></Link>
              </Button>
            </div>
          </div>
        </div>
        <RoundProgress {...state.round} isBoss={isBoss} round={state.totals.roundsWon + 1} landmark={zone.landmark} mobAffix={state.mobAffix} history={state.roundHistory} />
        </div>

        <div className="arena-stage relative flex flex-col items-center py-6 select-none"
          data-phase={reaction.phase} data-dodge-target={reaction.dodgeTarget} data-dodge-direction={reaction.dodgeDirection}
          data-direction-bonus={reaction.directionBonus || undefined} data-perfect={reaction.perfect || undefined}
          data-perfect-counter={perfectCounter || undefined}>
          {loaded && (
            <SzczecinBackdrop
              zone={zone}
              isBoss={isBoss}
              roundsWon={state.totals.roundsWon}
              supporterWave={portowcyDopingActive(zone.landmark, state.totals.roundsWon, state.round)}
            />
          )}
          {loaded && <FinisherImpact wave={state.skills.fala} />}
          {zone.landmark && (
            <div className="city-discovery-trigger">
              <CityDiscovery key={zone.landmark} landmark={zone.landmark} unlockedZone={state.unlockedZone} />
            </div>
          )}
          {zone.landmark === "lucznicza" && <LuczniczaCorner />}
          <CombatTargetStatus campaign state={state} reactionActive={reaction.phase !== "idle"} counters={state.bossParries ?? reaction.counters} name={currentMob.name} boss={isBoss} stats={[
            { label: "Twój dmg", value: `${clickDmg} / klik`, accent: "primary" },
            { label: "Auto DPS", value: `${dps}/s`, accent: "gold" },
            { label: "Szansa krytu", value: `${Math.round(critChance * 100)}% × ${critMult.toFixed(1)}`, accent: "destructive" },
          ]} />
          <div style={lighting} className={`mob-stage relative ${shake ? "is-hit" : ""}`}>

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
              {...attackInput}
              aria-label={`Atakuj ${currentMob.name}`}
              className={`mob-target touch-manipulation relative text-6xl sm:text-8xl mb-3 transition-transform active:scale-95 cursor-pointer ${isBoss ? "boss-aura" : ""} ${shake && isBoss && !bossEffect(zone.id) ? "animate-shake" : ""}`}
            >
              <CombatTargetArt state={state} mob={currentMob} popKey={popKey} criticalHit={criticalHit}
                manualHit={burst?.targetKills === state.totals.kills ? burst.time : undefined}
                manualCounter={burst?.counter} />
              {burst && (burst.finisher || burst.counter || burst.crit) && (
                <span key={`impact-${burst.time}`} aria-hidden="true" className="campaign-impact"
                  data-strike={burst.finisher ? "finisher" : burst.counter ? "counter" : "critical"} />
              )}
              {burst && <CombatDamage key={burst.time} value={burst.value} kind={burst.crit ? "crit" : "hit"}
                count={burst.count} counter={burst.counter} finisher={burst.finisher} />}
            </button>
            <div className="mob-floor" aria-hidden />
          </div>
          {zone.landmark && <CampaignHero key={zone.id} hit={burst?.time} move={burst?.technique} counter={burst?.counter} hook={reaction.config?.kind === "hook"} />}
          <BossReactionCue reaction={reaction} />
          {burst?.linked && <span key={burst.time} className="linked-strike" role="status">Trójka! +10%</span>}
          <ComboMeter combo={combo} state={state} windowMs={displayWindowMs} savedCombo={savedCombo} />
        </div>

        <div className="combat-actions mb-2 grid gap-2 lefty-swap">
          <Button ref={attackBtnRef} {...attackInput} size="lg"
            data-counter-ready={reaction.phase === "dodged" || reaction.phase === "counter"}
            className="btn-attack min-h-12 touch-manipulation w-full font-display text-lg tracking-wider">
            <span aria-hidden className="attack-icon"><Swords size={21} /></span>
            {combo > 0 && <span key={combo} aria-hidden className="combo-window"
              style={{ animationDuration: `${displayWindowMs}ms` }} />}
            <span className="strike-label">
              {reaction.phase === "dodged" || reaction.phase === "counter" ? "KONTRA" : "ATAKUJ"}
              <small aria-hidden="true">{reaction.phase === "dodged" || reaction.phase === "counter" ? "Riposta" : techniques[nextTechnique(mode,combo)]}</small>
            </span>
          </Button>
          <BossDodge reaction={reaction} />
          <TechniquePicker mode={mode} change={setMode} progress={combo ? chain.current.length : 0} />
        </div>
        <SkillBar campaign state={state} onCast={(id) => dispatch({ type: "castSkill", id, campaign: true })} />
        <div className="flex items-center justify-between gap-2">
          <DodgeTraining zoneId={state.zoneId} />
          <Link to="/battle" className="inline-flex min-h-11 items-center gap-1 px-2 text-sm"><Castle aria-hidden size={17} />Arena</Link>
        </div>
        {zone.landmark === "lucznicza" && <StreetWalkLink from="campaign" />}
        <CombatRewardFeedback
          onCharacter={() => openMobilePanel("stats")}
          onTravel={zoneId => {
            dispatch({ type: "selectZone", zoneId });
            returnToCombat();
          }}
          state={state}
          onClose={dismissDrop}
          onEquip={(id) => dispatch({ type: "equip", itemId: id })}
          attackButtonRef={attackBtnRef}
        />
        <FirstRoundHint state={state} onEquip={(itemId) => {
          dispatch({ type: "equip", itemId });
          returnToCombat();
        }} />
        <div className="combat-strategy"><StrategyHud onOpenStats={() => openMobilePanel("stats")} /></div>

        {rewardKey && showSetGoal && (
          <button type="button" className="mt-2 flex min-h-11 w-full flex-wrap items-center justify-between gap-2 rounded-md border border-border px-2 text-left text-sm"
            aria-controls="game-panels" onClick={() => openMobilePanel("inv")}>
            <span>{setRewards[rewardKey].title}</span>
            <strong>{rewardReady ? "Nagroda w plecaku" : `Zwycięstwa ${rewardProgress?.wins ?? 0}/${setRewardWins}`}</strong>
          </button>
        )}
        <button
          type="button"
          className="expedition-link mt-2 flex min-h-[44px] w-full flex-wrap items-center justify-between gap-x-2 rounded-md border border-border/70 bg-background/70 px-2 py-1 text-left text-xs hover:bg-background"
          aria-controls="game-panels"
          onClick={() => openMobilePanel("quests", "expedition")}
        >
          <ExpeditionSummary expedition={state.expedition} roundsWon={state.totals.roundsWon} />
        </button>

        </div>
      </Card>


      {/* Tabs */}
      <div id="game-panels" ref={panelsRef} tabIndex={-1} role="region" aria-label="Panele gry" className="game-panels">
        {tab !== "stats" && <MobileQuickActions tab={tab} state={state} dispatch={dispatch} setTab={openMobilePanel} />}
        <Tabs value={tab} onValueChange={setTab} className="w-full">
          <TabsList className="hidden md:grid grid-cols-7 w-full">
            <TabsTrigger value="inv" className="text-[11px] sm:text-sm px-1.5 sm:px-3">Sprzęt</TabsTrigger>
            <TabsTrigger value="shop" className="text-[11px] sm:text-sm px-1.5 sm:px-3">Sklep</TabsTrigger>
            <TabsTrigger value="quests" className="text-[11px] sm:text-sm px-1.5 sm:px-3">
              📜 Misje {questsReady > 0 && <span className="ml-0.5 sm:ml-1 text-gold">●</span>}
            </TabsTrigger>
            <TabsTrigger value="stats" className="text-[11px] sm:text-sm px-1.5 sm:px-3">Staty {state.unspentPoints > 0 && <span className="ml-0.5 sm:ml-1 text-primary">●</span>}</TabsTrigger>
            <TabsTrigger value="ach" className="text-[11px] sm:text-sm px-1.5 sm:px-3">🏆 {state.achievements.length}/{ACHIEVEMENTS.length}</TabsTrigger>
            <TabsTrigger value="rank" className="text-[11px] sm:text-sm px-1.5 sm:px-3">🏅 Ranking</TabsTrigger>
            <TabsTrigger value="log" className="text-[11px] sm:text-sm px-1.5 sm:px-3">Log</TabsTrigger>
          </TabsList>

          <SwipeableTabs tab={tab} setTab={openMobilePanel} order={TAB_ORDER}>
            <TabsContent value="inv">
              <InventoryPanel
                forgeItem={forgeItem} onForgeItem={setForgeItem}
                portReward={state.portReward}
                rusalkaReward={state.rusalkaReward}
                streetReward={state.streetReward}
                inventory={state.inventory}
                equipped={state.equipped}
                gold={state.gold}
                stats={state.stats}
                prestige={state.prestige}
                achievements={state.achievements}
                dispatch={dispatch}
                returnToCombat={returnToCombat}
                onOpenShop={openShop}
                lastPurchasedId={lastPurchasedId}
                onDismissPurchase={clearPurchasedItem}
              />
            </TabsContent>
            <TabsContent value="shop"><ShopPanel state={state} dispatch={dispatch} onShowPurchased={showPurchasedItem} /></TabsContent>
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
                    section={questSection}
                    onSectionChange={setQuestSection}
                    readyCount={questsReady}
                    onFight={returnToCombat}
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
                {loaded && <StatsPanel onPanel={openMobilePanel} state={state} dispatch={dispatch} dps={dps} clickDmg={clickDmg}
                  onFight={returnToCombat}
                  onForge={() => {
                    openMobilePanel("inv");
                    requestAnimationFrame(() => {
                      const forge = document.querySelector<HTMLDetailsElement>("#campaign-forge");
                      if (!forge) return;
                      forge.open = true;
                      forge.querySelector("summary")?.focus({ preventScroll: true });
                      forge.scrollIntoView({ block: "start" });
                    });
                  }}
                  onReward={key => {
                    openMobilePanel("inv");
                    requestAnimationFrame(() => document.getElementById(key)?.focus());
                  }} />}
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

      <MobileNavigation
        tab={tab}
        panelsRef={panelsRef}
        onCombat={returnToCombat}
        onPanel={openMobilePanel}
        questsReady={questsReady}
        points={state.unspentPoints}
      />

      <OfflineSummaryModal
        state={state}
        onClose={() => dispatch({ type: "dismissOffline" })}
        onOpenQuests={() => openMobilePanel("quests")}
        onReturnToCombat={returnToCombat}
        onTravel={selectZone}
      />
    </main>
  );
}

const INVENTORY_BATCH_SIZE = 24;
const INVENTORY_FILTERS_KEY = "kaczygang.inventory-filters.v1";
const inventorySortOptions = ["power-desc", "power-asc", "tier", "level"] as const;
type InventoryFilters = {
  tierFilter: "all" | Item["tier"];
  slotFilter: "all" | Slot;
  query: string;
  sortBy: typeof inventorySortOptions[number];
};
const defaultInventoryFilters: InventoryFilters = {
  tierFilter: "all", slotFilter: "all", query: "", sortBy: "power-desc",
};

function readInventoryFilters(): InventoryFilters {
  try {
    const saved = JSON.parse(sessionStorage.getItem(INVENTORY_FILTERS_KEY) ?? "null");
    const tierFilter = (Object.keys(TIER_INFO) as Item["tier"][]).find(tier => tier === saved?.tierFilter) ?? "all";
    const slotFilter = (Object.keys(SLOT_INFO) as Slot[]).find(slot => slot === saved?.slotFilter) ?? "all";
    const sortBy = inventorySortOptions.find(option => option === saved?.sortBy) ?? "power-desc";
    return { tierFilter, slotFilter, sortBy, query: typeof saved?.query === "string" ? saved.query.slice(0, 100) : "" };
  } catch {
    return defaultInventoryFilters;
  }
}

function inventorySearchText(text: string) {
  return text.toLowerCase().replaceAll("ł", "l").normalize("NFD").replace(/\p{M}/gu, "");
}

function inventoryUpgrade(item: Item, gold: number) {
  const cost = upgradeCost(item);
  const maxed = item.level >= MAX_UPGRADE;
  const missing = Math.max(0, cost - gold);
  const reason = maxed ? "Osiągnięto maksymalny poziom." :
    missing > 0 ? `Brakuje ${missing.toLocaleString("pl-PL")} złota.` : null;
  return { cost, maxed, reason };
}

function CampaignForge({ inventory, equipped, gold, dispatch, achievements, forgeItem: selectedId, onForgeItem: setSelectedId, ...progress }: Pick<InventoryProps, SetRewardKey | "inventory" | "equipped" | "gold" | "dispatch" | "achievements" | "forgeItem" | "onForgeItem">) {
  const [affordableOnly, setAffordableOnly] = useState(false);
  const items = [...Object.values(equipped), ...inventory];
  const item = items.find(candidate => candidate.id === selectedId);
  const upgrade = item && inventoryUpgrade(item, gold);
  const recipe = item && legendaryRecipe({ ...progress, gold }, item);
  const trait = item && forgeTrait(item);
  const budget = item && item.level < 5 ? forgeBudget(item) : 0;
  const bestLevel = highestUpgrade({ inventory, equipped });
  const milestone = FORGE_MILESTONES.find(entry => !achievements.includes(entry.id));
  const choices = affordableOnly
    ? items.filter(candidate => candidate.id === selectedId || !inventoryUpgrade(candidate, gold).reason)
    : items;

  return (
    <details id="campaign-forge" className="scroll-mt-24 rounded-lg border p-3">
      <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-2 font-semibold">
        <span className="flex items-center gap-2"><Hammer size={19} aria-hidden />Kuźnia</span> <span className="text-sm text-muted-foreground">{gold.toLocaleString("pl-PL")} złota</span>
      </summary>
      <div className="grid gap-2">
        {milestone && (
          <div className="grid gap-1">
            <label htmlFor="forge-milestone" className="text-sm">
              {milestone.title} · +{Math.min(bestLevel, milestone.goal)} / +{milestone.goal}
            </label>
            <progress id="forge-milestone" value={bestLevel} max={milestone.goal} className="w-full accent-primary" />
          </div>
        )}
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" checked={affordableOnly} onChange={event => {
            setAffordableOnly(event.target.checked);
            if (event.target.checked && upgrade?.reason) setSelectedId("");
          }} />
          Pokaż przedmioty, które mogę ulepszyć
        </label>
        <label htmlFor="forge-item" className="text-sm">Przedmiot do ulepszenia</label>
        <select id="forge-item" value={item?.id ?? ""} onChange={event => setSelectedId(event.target.value)}
          className="min-h-11 min-w-0 rounded-md border bg-background px-2">
          <option value="">{choices.length ? "Wybierz przedmiot" : "Brak dostępnych przedmiotów"}</option>
          {choices.map(candidate => <option key={candidate.id} value={candidate.id}>
            {candidate.name} +{candidate.level} · {SLOT_INFO[candidate.slot].label}
          </option>)}
        </select>
        {item && upgrade && (
          <>
            <p key={item.id + item.level} className="forge-power text-sm" aria-live="polite">
              {upgrade.maxed ? `Poziom +${item.level}` :
                `Poziom +${item.level} → +${item.level + 1} · Moc ${itemStat(item)} → ${itemStat({ ...item, level: item.level + 1 })}`}
            </p>
            {upgrade.reason && <p className="text-sm text-muted-foreground">{upgrade.reason}</p>}
            {!upgrade.reason && <p className="text-sm text-muted-foreground">
              Po ulepszeniu zostanie {(gold - upgrade.cost).toLocaleString("pl-PL")} złota
            </p>}
            <Button className="min-h-11" disabled={!!upgrade.reason} onClick={() => dispatch({ type: "upgrade", itemId: item.id })}>
              {upgrade.maxed ? "Maksymalny poziom" : `Ulepsz za ${upgrade.cost.toLocaleString("pl-PL")} złota`}
            </Button>
            {budget > 0 && <p className="text-sm">Łącznie do +5 · {budget.toLocaleString("pl-PL")} złota
              {budget > gold && <> · brakuje {(budget - gold).toLocaleString("pl-PL")}</>}
            </p>}
            {item.level < 4 && budget > 0 && gold >= budget && (
              <details key={item.id + ":" + item.level} className="rounded-xl border p-2 text-sm">
                <summary className="min-h-11 cursor-pointer py-3 font-semibold">Ulepsz od razu do +5</summary>
                <p>{item.name} · Moc {itemStat(item)} → {itemStat({ ...item, level: 5 })}</p>
                <p>Zostanie {(gold - budget).toLocaleString("pl-PL")} złota.</p>
                <Button className="mt-2 min-h-11 w-full" onClick={() => dispatch({ type: "upgrade", itemId: item.id, toFive: true })}>
                  Potwierdź · {budget.toLocaleString("pl-PL")} złota
                </Button>
              </details>
            )}
            {recipe && <div className="grid gap-1 rounded-xl border border-amber-400/40 p-3 text-sm">
              <strong className="text-amber-400">Legenda · {setRewards[recipe.key].title}</strong>
              {item.tier === "duck" ? <p role="status">Legendarny przedmiot · od +5 wspiera mistrzostwo II.</p> : <>
                <p>Boss {setRewards[recipe.key].place} · {recipe.wins}/{setRewardWins} · wymagany poziom przedmiotu +5</p>
                <p>Moc {itemStat(item)} → {itemStat({ ...item, tier:"duck" })} · koszt {recipe.cost.toLocaleString("pl-PL")} złota</p>
                {gold < recipe.cost && <p>Brakuje {(recipe.cost - gold).toLocaleString("pl-PL")} złota.</p>}
                {recipe.ready && <details key={item.id}>
                  <summary className="min-h-11 cursor-pointer py-3 font-semibold">Przekuj w legendę</summary>
                  <p>Zostanie {(gold - recipe.cost).toLocaleString("pl-PL")} złota. Zachowasz grawerunek i poziom. Kolejne ulepszenia będą droższe.</p>
                  <Button className="mt-2 min-h-11 w-full" onClick={() => dispatch({type:"forgeLegend",itemId:item.id})}>Potwierdź przekucie</Button>
                </details>}
              </>}
            </div>}
            {trait && <div role="status" className="rounded-xl border border-amber-400/40 bg-amber-400/5 p-3 text-sm">
              <strong className="text-amber-400">Cecha +5 · {item.level < 5 ? "Do odblokowania" :
                equipped[item.slot]?.id === item.id ? "Założono" : "Załóż przedmiot"}</strong>
              <p>{trait}</p>
            </div>}
            {item.level === 4 && <p className="text-sm">Na +5 wybierzesz za darmo +50 ms do combo lub o 1 s szybsze odnowienie Fali.</p>}
            {item.tier === "duck" && !hasSocket(item) && <p className="text-sm">Na +7 odblokujesz gniazdo klejnotu.</p>}
            {hasSocket(item) && <fieldset className="grid gap-2 rounded-xl border border-primary/40 p-3">
              <legend className="px-1 font-semibold">Klejnot +7</legend>
              <p className="text-sm">Załóż przedmiot i użyj Fali, by wydłużyć aktywną umiejętność. Zmiana jest darmowa. Ten sam klejnot działa tylko raz.</p>
              {(["amber", "emerald"] as const).map(gem => <Button key={gem}
                aria-pressed={item.gem === gem} variant={item.gem === gem ? "default" : "outline"}
                className="min-h-11 whitespace-normal"
                onClick={() => dispatch({type:"socketGem",itemId:item.id,gem})}>
                {item.gem === gem && "✓ "}{gems[gem]}
              </Button>)}
            </fieldset>}
            {item.level >= 5 && <fieldset className="grid gap-2 rounded-xl border border-primary/40 p-3">
              <legend className="px-1 font-semibold">Grawerunek +5</legend>
              <p className="text-sm">Bezpłatna zmiana. Premia działa po założeniu w kampanii.</p>
              {(["tempo", "tide"] as const).map(imprint => (
                <Button key={imprint} variant={item.imprint === imprint ? "default" : "outline"}
                  aria-pressed={item.imprint === imprint} className="min-h-11 whitespace-normal"
                  onClick={() => dispatch({ type: "imprint", itemId: item.id, imprint })}>
                  {imprint === "tempo" ? "Rytm · combo +50 ms" : "Prąd · odnowienie Fali −1 s"}
                </Button>
              ))}
            </fieldset>}
          </>
        )}
      </div>
    </details>
  );
}

type InventoryProps = Pick<GameState, "inventory" | "equipped" | "gold" | "stats" | "prestige" | "achievements" | SetRewardKey> & {
  forgeItem: string;
  onForgeItem: (id: string) => void;
  dispatch: ReturnType<typeof useGameState>["dispatch"];
  returnToCombat: () => void;
  onOpenShop: () => void;
  lastPurchasedId: string | null;
  onDismissPurchase: () => void;
};

const InventoryPanel = memo(function InventoryPanel({ dispatch, returnToCombat, onOpenShop, lastPurchasedId, onDismissPurchase, ...state }: InventoryProps) {
  const mobile = useMobileCombat();
  const [saleId, setSaleId] = useState<string | null>(null);
  const saleTrigger = useRef<HTMLButtonElement>(null);
  const saleItem = saleId ? state.inventory.find(item => item.id === saleId) : undefined;

  const [pendingSetBreakId, setPendingSetBreakId] = useState<string | null>(null);
  const pendingSetBreak = state.inventory.find(item => item.id === pendingSetBreakId);

  function onEquip(item: Item, confirmSetBreak = false) {
    if (!confirmSetBreak && brokenEquipmentSet(state.equipped, item)) {
      setPendingSetBreakId(item.id);
      return;
    }
    const { label, before, after } = equipmentImpact(state, item);
    dispatch({ type: "equip", itemId: item.id, confirmSetBreak });
    toast.success(`Założono ${item.name}`, { description: `${label} · ${before} → ${after}`, duration: 2400 });
    returnToCombat();
  }

  const commonCount = state.inventory.filter(i => !i.saleLocked && i.tier === "common").length;
  const TIER_ORDER: Item["tier"][] = ["common", "rare", "epic", "duck"];
  const rareOrLess = state.inventory.filter(i => !i.saleLocked && TIER_ORDER.indexOf(i.tier) <= 1).length;
  const [filters, setFilters] = useState<InventoryFilters | null>(null);
  const { tierFilter, slotFilter, query, sortBy } = filters ?? defaultInventoryFilters;
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(INVENTORY_BATCH_SIZE);
  const [firstRevealedId, setFirstRevealedId] = useState<string | null>(null);
  const firstRevealedButton = useRef<HTMLButtonElement>(null);
  const allTiersButton = useRef<HTMLButtonElement>(null);
  const comparisonId = useId();
  const searchId = useId();
  const searchRef = useRef<HTMLInputElement>(null);
  const purchaseRef = useRef<HTMLElement>(null);
  const purchased = lastPurchasedId ? state.inventory.find(item => item.id === lastPurchasedId) : undefined;
  const [collectedReward, setCollectedReward] = useState<SetRewardKey | null>(null);
  const rewardItemId = collectedReward ? state[collectedReward]?.itemId : undefined;
  const rewardItem = state.inventory.find(item => item.id === rewardItemId);
  const rewardRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (rewardItemId) rewardRef.current?.focus();
  }, [rewardItemId]);

  useEffect(() => {
    if (!lastPurchasedId) return;
    purchaseRef.current?.focus();
  }, [lastPurchasedId]);

  useEffect(() => setFilters(readInventoryFilters()), []);
  useEffect(() => {
    if (!filters) return;
    try { sessionStorage.setItem(INVENTORY_FILTERS_KEY, JSON.stringify(filters)); } catch {}
  }, [filters]);

  useEffect(() => {
    const button = firstRevealedButton.current;
    button?.focus({ preventScroll: true });
    button?.scrollIntoView({ block: "center" });
  }, [firstRevealedId]);

  function resetBatch() {
    setVisibleCount(INVENTORY_BATCH_SIZE);
    setFirstRevealedId(null);
  }

  function updateFilters(change: Partial<InventoryFilters>) {
    setFilters(current => ({ ...(current ?? defaultInventoryFilters), ...change }));
    resetBatch();
  }

  const filtered = useMemo(() => {
    let list = state.inventory as Item[];
    if (tierFilter !== "all") list = list.filter((i) => i.tier === tierFilter);
    if (slotFilter !== "all") list = list.filter((i) => i.slot === slotFilter);
    const terms = inventorySearchText(query).trim().split(/\s+/).filter(Boolean);
    if (terms.length) {
      list = list.filter(item => {
        const text = inventorySearchText(`${item.name} ${SLOT_INFO[item.slot].label} ${TIER_INFO[item.tier].label}`);
        return terms.every(term => text.includes(term));
      });
    }
    const tierRank = (i: Item) => TIER_ORDER.indexOf(i.tier);
    list = [...list].sort((a, b) => {
      if (sortBy === "power-desc") return itemStat(b) - itemStat(a);
      if (sortBy === "power-asc") return itemStat(a) - itemStat(b);
      if (sortBy === "tier") return tierRank(b) - tierRank(a);
      return b.level - a.level;
    });
    return list;
  }, [state.inventory, tierFilter, slotFilter, sortBy, query]);
  const shown = filtered.slice(0, visibleCount);
  const nextCount = Math.min(INVENTORY_BATCH_SIZE, filtered.length - shown.length);
  const filtersActive = tierFilter !== "all" || slotFilter !== "all" || query.trim() !== "";

  return (
    <Card className="campaign-pack p-2 sm:p-3 mt-2 space-y-3">
      <CampaignForge portReward={state.portReward} streetReward={state.streetReward} rusalkaReward={state.rusalkaReward} inventory={state.inventory} equipped={state.equipped} gold={state.gold} dispatch={dispatch} achievements={state.achievements}
        forgeItem={state.forgeItem} onForgeItem={state.onForgeItem} />
      {setRewardKeys.map(key => {
        const progress = state[key];
        if (!progress?.wins || progress.claimed) return null;
        const reward = setRewards[key];
        const missing = missingSetPieces(key, state.inventory, state.equipped);
        const remaining = setRewardWins - progress.wins;
        return (
          <section key={key} id={key} tabIndex={-1} className="scroll-mt-24 space-y-2 rounded-lg border p-3" aria-label={`Nagroda · ${reward.title}`}>
          <h3 className="font-display text-sm">{reward.title} · {progress.wins}/{setRewardWins}</h3>
          {remaining > 0 ? (
            <p className="text-sm">Pokonaj bossa {reward.place} w kampanii jeszcze {remaining} {remaining === 1 ? "raz" : "razy"}, aby odebrać brakującą część.</p>
          ) : missing.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {missing.map(({ slot, name }) => (
                <Button key={slot} type="button" className="min-h-11"
                  onClick={() => {
                    setCollectedReward(key);
                    dispatch({ type: "claimSetPiece", reward: key, slot });
                  }}>
                  Odbierz {name}
                </Button>
              ))}
            </div>
          ) : <p className="text-sm">Masz już obie części zestawu.</p>}
          </section>
        );
      })}
      {rewardItem && (
        <section ref={rewardRef} tabIndex={-1} aria-label="Odebrana nagroda"
          className="space-y-2 rounded-lg border border-primary/40 bg-background p-2 focus-visible:outline-2 focus-visible:outline-primary">
          <h3 className="font-display text-sm">Odebrana nagroda</h3>
          <EquipmentItem item={rewardItem} />
          <div className="flex flex-wrap gap-2">
            <Button type="button" className="min-h-11" onClick={() => onEquip(rewardItem)}>Załóż nagrodę</Button>
            <Button type="button" variant="ghost" className="min-h-11" onClick={() => setCollectedReward(null)}>Zamknij</Button>
          </div>
        </section>
      )}
      {purchased && (
        <section ref={purchaseRef} tabIndex={-1} aria-label="Ostatni zakup"
          className="space-y-2 rounded-lg border border-primary/40 bg-background p-2 focus-visible:outline-2 focus-visible:outline-primary">
          <h3 className="font-display text-sm">Ostatni zakup</h3>
          <EquipmentItem item={purchased} />
          <div className="flex flex-wrap gap-2">
            <Button type="button" className="min-h-[44px]" disabled={state.equipped[purchased.slot]?.id === purchased.id}
              onClick={() => { onDismissPurchase(); onEquip(purchased); }}>Załóż zakup</Button>
            <Button type="button" variant="outline" className="min-h-[44px]" onClick={() => {
              onDismissPurchase();
              searchRef.current?.focus();
            }}>Zamknij podgląd zakupu</Button>
          </div>
        </section>
      )}
      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-base">Założone</h3>
          <Button type="button" size="sm" variant="outline" className="inventory-shop-shortcut min-h-[44px]" onClick={onOpenShop}>
            <Store aria-hidden /> Przejdź do sklepu
          </Button>
        </div>
        <div className="equipped-slots">
          {(["weapon","helmet","armor","amulet"] as Slot[]).map(slot => {
            const it = state.equipped[slot];
            const tierClass = it ? `tier-${it.tier}` : "";
            const upgrade = it && inventoryUpgrade(it, state.gold);
            const reasonId = `${comparisonId}-slot-${slot}`;
            return (
              <div key={slot} className={`slot-card text-sm ${tierClass} ${!it ? "slot-empty" : ""}`}>
                {it && upgrade ? (
                  <>
                    <EquipmentItem item={it} />
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      <Button size="sm" variant="outline" className="min-h-[44px] flex-1 whitespace-normal px-2 text-xs sm:min-h-8"
                        aria-label={upgrade.maxed ? `${it.name} ma maksymalny poziom` : `Ulepsz ${it.name} za ${upgrade.cost} złota`}
                        aria-describedby={upgrade.reason ? reasonId : undefined}
                        onClick={() => dispatch({ type: "upgrade", itemId: it.id })}
                        disabled={!!upgrade.reason}>
                        {upgrade.maxed ? "Maks. poziom" : `Ulepsz · ${upgrade.cost} złota`}
                      </Button>
                      <Button size="sm" variant="ghost" className="h-[44px] w-[44px] p-0 sm:h-8 sm:w-8"
                        aria-label={`Zdejmij ${it.name}`} onClick={() => dispatch({ type: "unequip", slot })}>
                        <X aria-hidden />
                      </Button>
                    </div>
                    {upgrade.reason && <p id={reasonId} className="mt-1 text-xs text-muted-foreground">{upgrade.reason}</p>}
                  </>
                ) : (
                  <EquipmentItem slot={slot} />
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
          <h3 className="flex items-center gap-2 font-display text-base"><Backpack size={19} aria-hidden />Plecak ({state.inventory.length})</h3>
          <div className="desktop-sale-actions flex flex-wrap gap-1.5">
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
            <div className="inventory-search">
              <label htmlFor={searchId} className="sr-only">Szukaj w plecaku</label>
              <Search size={16} aria-hidden />
              <input ref={searchRef} id={searchId} type="search" value={query} autoComplete="off" maxLength={100}
                placeholder="Szukaj w plecaku" onChange={event => updateFilters({ query: event.currentTarget.value })} />
              {query && (
                <Button type="button" size="icon" variant="ghost" className="h-[44px] w-[44px]"
                  aria-label="Wyczyść wyszukiwanie" onClick={() => {
                    updateFilters({ query: "" });
                    searchRef.current?.focus({ preventScroll: true });
                  }}>
                  <X aria-hidden />
                </Button>
              )}
            </div>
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
                    updateFilters({ tierFilter: o.v });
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
                    updateFilters({ slotFilter: o.v });
                  }}>
                  <span aria-hidden>{o.icon}</span>
                </button>
              ))}
            </div>
            <div className="inv-toolbar-spacer" />
            <select
              value={sortBy}
              onChange={(e) => {
                updateFilters({ sortBy: e.target.value as InventoryFilters["sortBy"] });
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
                updateFilters({ tierFilter: "all", slotFilter: "all", query: "" });
                allTiersButton.current?.focus({ preventScroll: true });
              }}>
                Wyczyść filtry
              </button>
            )}
          </div>
        )}

        {state.inventory.length === 0 && <p className="text-sm text-muted-foreground italic">Pusto. Zabij więcej kaczek!</p>}
        {state.inventory.length > 0 && filtersActive && (
          <p role="status" className="mb-2 text-sm text-muted-foreground">
            {filtered.length > 0 ? `Pasujące przedmioty · ${filtered.length}` : "Brak pasujących przedmiotów."}
          </p>
        )}
        <div className="space-y-2">
          {shown.map((it) => {
            const equipped = state.equipped[it.slot] as Item | null | undefined;
            const cur = itemStat(it);
            const eqStat = equipped ? itemStat(equipped) : 0;
            const delta = cur - eqStat;
            const upgrade = inventoryUpgrade(it, state.gold);
            const upCost = upgrade.cost;
            const canUpgrade = !upgrade.reason;
            const reasonId = `${comparisonId}-bag-${it.id}`;
            // Simulate +1 upgrade stat
            const nextStat = !upgrade.maxed ? itemStat({ ...it, level: it.level + 1 }) : cur;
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
            const upgradedTotal = !upgrade.maxed
              ? equipmentImpact(state, { ...it, level: it.level + 1 }).after
              : newTotal;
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
                  <EquipmentItem item={it} />
                  {!isEquipped && !isExpanded && (
                    <div className="inventory-impact text-xs mt-1 flex flex-wrap items-center gap-1.5" title={rec?.tip}>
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
                  {!upgrade.maxed && (
                    <p className="inventory-upgrade-preview text-xs mt-1">
                      <span>{isEquipped ? "Po ulepszeniu" : "Po ulepszeniu i założeniu"}</span>
                      <strong>{isEquipped ? newTotal : baseTotal} → {upgradedTotal} {it.slot === "weapon" ? "obr./klik" : "DPS"}</strong>
                    </p>
                  )}
                  {isEquipped && (
                    <div className="text-xs mt-1 flex flex-wrap items-center gap-1.5">
                      <span className="stat-rec rec-equipped">✓ Założony</span>
                      {canUpgrade && (
                        <span className="inventory-upgrade-stat text-muted-foreground" title={`Po ulepszeniu +${nextStat - cur}`}>
                          +1 → <span className="font-mono font-semibold stat-cmp-better">{nextStat}</span>
                        </span>
                      )}
                    </div>
                  )}
                  {upgrade.reason && <p id={reasonId} className="mt-1 text-xs text-muted-foreground">{upgrade.reason}</p>}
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
                    aria-label={upgrade.maxed ? `${it.name} ma maksymalny poziom` : `Ulepsz ${it.name} za ${upCost} złota`}
                    aria-describedby={upgrade.reason ? reasonId : undefined}
                    onClick={() => dispatch({ type: "upgrade", itemId: it.id })}
                    disabled={!canUpgrade}>
                    {upgrade.maxed ? "Maks." : `Ulepsz · ${upCost}`}
                  </Button>
                  <Button size="sm" variant="ghost" className="h-11 min-w-11 sm:h-8 sm:min-w-0 px-2 text-xs text-destructive"
                    disabled={it.saleLocked}
                    aria-label={`Sprzedaj ${it.name}`}
                    onClick={event => {
                      if (mobile) {
                        saleTrigger.current = event.currentTarget;
                        setSaleId(it.id);
                      } else dispatch({ type: "sell", itemId: it.id });
                    }}>💰</Button>
                </div>
              </div>
              <div id={isExpanded ? comparisonId : undefined} className={`cmp-panel tier-${it.tier} ${isExpanded ? "cmp-panel-open" : ""}`}>
                {isExpanded && <div className="cmp-panel-inner">
                  <Button size="sm" variant="outline" className="min-h-11" aria-pressed={!!it.saleLocked}
                    onClick={() => dispatch({ type: "toggleSaleLock", itemId: it.id })}>
                    {it.saleLocked ? "Odblokuj sprzedaż" : "Zablokuj sprzedaż"}
                  </Button>
                  <section className="inventory-comparison-summary" aria-label="Wynik porównania">
                    {(isRusalkaPiece(it) || brokenEquipmentSet(state.equipped, it) === "Wiatr znad Rusałki") && (
                      <p className="mb-2 text-sm">
                        <strong>Wiatr znad Rusałki</strong> · {rusalkaSetCount(state.equipped)}/2
                        {!isEquipped && ` → ${rusalkaSetCount({ ...state.equipped, [it.slot]: it })}/2 po założeniu`}
                        <span className="block">Pierwsze pokonanie celu podczas Piórowego Wiru wydłuża go o 1 s w kampanii.</span>
                      </p>
                    )}
                    {(isStreetPiece(it) || brokenEquipmentSet(state.equipped, it) === "Ekipa spod 43") && (
                      <p className="mb-2 text-sm">
                        <strong>Ekipa spod 43</strong> · {streetSetCount(state.equipped)}/2
                        {!isEquipped && ` → ${streetSetCount({ ...state.equipped, [it.slot]: it })}/2 po założeniu`}
                        <span className="block">Raz na bossa kampanii ratuje serię przy spóźnieniu do 0,4 s.</span>
                      </p>
                    )}
                    {(isPortPiece(it) || breaksPortSet(state.equipped, it)) && (
                      <p className="mb-2 text-sm">
                        <strong>Zestaw portowy</strong> · {portSetCount(state.equipped)}/2
                        {!isEquipped && ` → ${portSetCount({ ...state.equipped, [it.slot]: it })}/2 po założeniu`}
                        <span className="block">{breaksPortSet(state.equipped, it)
                          ? "Po zamianie stracisz premię Złotej Fali z zestawu."
                          : "Pierwsza perfekcyjna kontra w walce wzmacnia następną Falę o 20%."}</span>
                      </p>
                    )}
                    <strong>{impactLabel}</strong>
                    <dl>
                      <div><dt>Obecnie</dt><dd>{baseTotal}</dd></div>
                      <div><dt>Po założeniu</dt><dd>{newTotal}</dd></div>
                    </dl>
                    <p className={impactClass}>
                      {impactDelta > 0 ? `Wzrost o ${impactDelta}`
                        : impactDelta < 0 ? `Spadek o ${Math.abs(impactDelta)}` : "Bez zmian"}
                    </p>
                  </section>
                  <div className="cmp-head">
                    <span className="cmp-label">Statystyka</span>
                    <span className="cmp-val text-muted-foreground">
                      {equipped ? `${equipped.name}${equipped.level ? ` +${equipped.level}` : ""}` : "Pusty slot"}
                    </span>
                    <span className="cmp-arrow" />
                    <span className="cmp-val">{it.name}{it.level ? ` +${it.level}` : ""}</span>
                    <span className="cmp-delta text-muted-foreground">Δ</span>
                  </div>
                  {row("Rzadkość",
                    equipped ? TIER_INFO[equipped.tier].label : "—",
                    TIER_INFO[it.tier].label,
                    equipped ? (tierMul === eqTierMul ? "=" : tierMul > eqTierMul ? `▲ ×${(tierMul/eqTierMul).toFixed(2)}` : `▼ ×${(tierMul/eqTierMul).toFixed(2)}`) : "nowy",
                    equipped ? (tierMul > eqTierMul ? "stat-cmp-better" : tierMul < eqTierMul ? "stat-cmp-worse" : "stat-cmp-same") : "stat-cmp-better"
                  )}
                  {row("Poziom",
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
                  {row("Mnożnik rzadkości",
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
                  {row("Moc przedmiotu",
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
                  {!upgrade.maxed && (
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
      <AlertDialog open={pendingSetBreakId !== null} onOpenChange={open => { if (!open) setPendingSetBreakId(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Rozbić komplet?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingSetBreak
                ? `Po założeniu „${pendingSetBreak.name}” stracisz premię kompletu ${brokenEquipmentSet(state.equipped, pendingSetBreak) ?? "ekwipunku"}.`
                : "Wybrany przedmiot jest już niedostępny."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="min-h-11">Zachowaj komplet</AlertDialogCancel>
            <AlertDialogAction className="min-h-11" disabled={!pendingSetBreak} onClick={() => {
              if (pendingSetBreak) onEquip(pendingSetBreak, true);
            }}>Zmień przedmiot</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={saleId !== null} onOpenChange={open => { if (!open) setSaleId(null); }}>
        <AlertDialogContent className="mobile-sale-dialog" onCloseAutoFocus={event => {
          event.preventDefault();
          const trigger = saleTrigger.current;
          (trigger?.isConnected ? trigger : searchRef.current)?.focus({ preventScroll: true });
        }}>
          <AlertDialogHeader>
            <AlertDialogTitle>Sprzedać przedmiot?</AlertDialogTitle>
            <AlertDialogDescription>
              {saleItem ? `${saleItem.name} · +${sellPrice(saleItem).toLocaleString("pl-PL")} złota.` : "Przedmiot jest już niedostępny."}
              {saleItem && state.equipped[saleItem.slot]?.id === saleItem.id && " Przedmiot jest założony. Sprzedaż zwolni jego slot."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="grid grid-cols-2 gap-2">
            <AlertDialogCancel className="m-0 min-h-[44px]">Anuluj</AlertDialogCancel>
            <AlertDialogAction className="min-h-[44px]" disabled={!saleItem || saleItem.saleLocked} onClick={() => {
              if (saleItem) dispatch({ type: "sell", itemId: saleItem.id });
            }}>Sprzedaj</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
});

function ShopPanel({ state, dispatch, onShowPurchased }: {
  state: Pick<GameState, "gold" | "shop" | "shopRefreshIn" | "equipped" | "stats" | "prestige" | "inventory">;
  dispatch: InventoryProps["dispatch"];
  onShowPurchased: (itemId: string) => void;
}) {
  const [pending, setPending] = useState<{ offerId: string; itemId: string; index: number } | null>(null);
  const [purchasedItem, setPurchasedItem] = useState<Item | null>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const offersRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!pending) return;
    const purchased = state.inventory.find(item => item.id === pending.itemId);
    setPending(null);
    if (!purchased || state.shop.some(offer => offer.id === pending.offerId)) return;
    setPurchasedItem(purchased);
    const buttons = Array.from(offersRef.current?.querySelectorAll<HTMLButtonElement>("[data-shop-buy]") ?? []);
    const next = buttons.slice(pending.index).find(button => !button.disabled)
      ?? buttons.slice(0, pending.index).reverse().find(button => !button.disabled)
      ?? titleRef.current;
    next?.focus();
  }, [pending, state.inventory, state.shop]);

  return (
    <Card className="p-2 sm:p-3 mt-2 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 ref={titleRef} tabIndex={-1} className="font-display text-base">Bagienny Sklep</h3>
          <p className="text-xs text-muted-foreground">Masz {state.gold.toLocaleString("pl-PL")} złota</p>
          <p role="status" aria-atomic="true" className="text-xs text-muted-foreground">
            {purchasedItem && `Kupiono ${purchasedItem.name}. Przedmiot jest w plecaku.`}
          </p>
        </div>
        <Button size="sm" variant="outline" className="min-h-[44px]" onClick={() => dispatch({ type: "refreshShop" })} disabled={state.gold < 25}>
          <RefreshCw aria-hidden /> Odśwież · 25 złota
        </Button>
      </div>
      {purchasedItem && state.inventory.some(item => item.id === purchasedItem.id) && (
        <Button type="button" variant="outline" className="min-h-[44px]" onClick={() => onShowPurchased(purchasedItem.id)}>
          Pokaż w plecaku
        </Button>
      )}
      <p className="text-xs text-muted-foreground">Auto-odświeżenie za {state.shopRefreshIn} pokonanych przeciwników</p>
      {state.shop.length === 0 && <p className="text-sm italic">Pusto — wykupiłeś wszystko!</p>}
      <div ref={offersRef} className="space-y-2">
      {state.shop.map(({ id, item, price }, index) => {
        const missingGold = price - state.gold;
        const displayPrice = price.toLocaleString("pl-PL");
        const { label, before, after } = equipmentImpact(state, item);
        return (
          <div key={id} className={`tier-row tier-${item.tier} shop-offer`}>
            <EquipmentItem item={item} />
            <div className="shop-offer-action">
              <Button size="sm" data-shop-buy="" className="min-h-[44px] whitespace-normal"
                aria-label={`Kup ${item.name} za ${displayPrice} złota`}
                disabled={missingGold > 0} onClick={() => {
                  setPending({ offerId: id, itemId: item.id, index });
                  dispatch({ type: "buy", offerId: id });
                }}>
                Kup · {displayPrice} złota
              </Button>
              {missingGold > 0 && <span className="text-xs text-muted-foreground">
                Brakuje {missingGold.toLocaleString("pl-PL")} złota
              </span>}
            </div>
            <p className="shop-offer-impact text-xs text-muted-foreground">
              Po założeniu · {label} <strong className="tabular-nums">{before} → {after}</strong>
            </p>
          </div>
        );
      })}
      </div>
    </Card>
  );
}

function AchievementsPanel({ state }: { state: Pick<GameState, "achievements" | "inventory" | "equipped"> }) {
  const [filter, setFilter] = useState<"all" | "unlocked" | "locked">("all");
  const unlockedSet = useMemo(() => new Set<string>(state.achievements), [state.achievements]);
  const unlocked = ACHIEVEMENTS.filter(a => unlockedSet.has(a.id));
  const locked = ACHIEVEMENTS.filter(a => !unlockedSet.has(a.id));
  const forgeLevel = highestUpgrade(state);
  return (
    <Card className="p-2 sm:p-3 mt-2 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-base">🏆 Osiągnięcia</h3>
        <Badge variant="secondary">{unlocked.length} / {ACHIEVEMENTS.length}</Badge>
      </div>
      <label className="flex min-h-11 items-center justify-between gap-2 text-sm">
        Pokaż osiągnięcia
        <select className="min-h-11 rounded-md border bg-background px-2" value={filter}
          onChange={event => {
            const value = event.target.value;
            if (value === "all" || value === "unlocked" || value === "locked") setFilter(value);
          }}>
          <option value="all">Wszystkie</option>
          <option value="unlocked">Zdobyte</option>
          <option value="locked">Do zdobycia</option>
        </select>
      </label>
      <div className="space-y-1.5">
        {filter === "unlocked" && !unlocked.length && <p className="text-sm">Brak zdobytych osiągnięć.</p>}
        {filter === "locked" && !locked.length && <p className="text-sm">Masz już wszystkie osiągnięcia.</p>}
        {filter !== "locked" && unlocked.map(a => (
          <div key={a.id} className="ach-row ach-unlocked">
            <span className="text-2xl" aria-hidden>{a.icon}</span>
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-sm text-primary">{a.title}</div>
              <div className="text-xs text-muted-foreground truncate">{a.desc}</div>
            </div>
            <span className="text-xs text-primary">✓</span>
          </div>
        ))}
        {filter !== "unlocked" && locked.map(a => {
          const milestone = FORGE_MILESTONES.find(entry => entry.id === a.id);
          return (
            <div key={a.id} className="ach-row ach-locked">
              <span className="text-2xl grayscale" aria-hidden>{a.icon}</span>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm">{a.title}</div>
                <div className="text-xs text-muted-foreground">{a.desc}</div>
                {milestone && <span className="text-xs text-muted-foreground">
                  Postęp +{Math.min(forgeLevel, milestone.goal)} / +{milestone.goal}
                </span>}
              </div>
              <span className="text-xs text-muted-foreground">🔒</span>
            </div>
          );
        })}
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
