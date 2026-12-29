import { useCombatCombo } from "@/hooks/useCombatCombo";
import { ComboMeter } from "@/components/ComboMeter";
import { CraneCombatPilot } from "@/components/CraneCombatPilot";
import { bossReaction, masteryMoves, type Counter } from "@/game/bossReaction";
import { goldenWaveWindow } from "@/game/skills";
import { SettingsDialog } from "@/components/SettingsDialog";
import { QuayWalk } from "@/components/QuayWalk";
import { StreetWalk } from "@/components/StreetWalk";
import { StreetWalkLink } from "@/components/StreetWalkLink";
import { readStreetProgress, saveStreetProgress, streetStops, type StreetProgress } from "@/game/streetWalk";
import { firstQuayStop } from "@/graphics/quayStops";
import { createLazyFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, RotateCcw, Swords, Trophy } from "lucide-react";
import { useEffect, useReducer, useRef, useState } from "react";
import { CombatDamage } from "@/components/CombatDamage";
import { CombatTargetArt } from "@/components/CombatTargetArt";
import { BossDodge, BossReactionCue } from "@/components/BossReaction";
import { useBossReaction } from "@/hooks/useBossReaction";
import { CombatTargetStatus } from "@/components/CombatTargetStatus";
import { SkillBar } from "@/components/SkillBar";
import { SzczecinBackdrop } from "@/components/SzczecinScene";
import { Button } from "@/components/ui/button";
import { bossTrainingReducer, createBossTraining, trainingSkills, type TrainingSkill } from "@/game/bossTraining";
import { MOBS_PER_BOSS, ZONES } from "@/game/data";
import { trainingDuration, trainingMedal, trainingTime, type TrainingResult } from "@/game/trainingRecords";
import { clickDamage } from "@/game/useGameState";
import { useAttackButton } from "@/hooks/useCombatInput";
import { useHotkeys } from "@/hooks/useHotkeys";
import { useTrainingRecords } from "@/hooks/useTrainingRecords";

export const Route = createLazyFileRoute("/training")({
  component: TrainingRoute,
});

function TrainingRoute() {
  const { walk, from, arena } = Route.useSearch();
  const startOnQuay = walk === "lasztownia";
  const initialZoneId = startOnQuay ? quayZone.id : arena === "lucznicza" ? streetZone.id : ZONES[0].id;
  return walk === "lucznicza" ? <StreetTraining from={from} /> :
    <TrainingPage key={initialZoneId} initialZoneId={initialZoneId} startOnQuay={startOnQuay} />;
}

const streetZone = ZONES.find(zone => zone.landmark === "lucznicza")!;
const quayZone = ZONES.find(zone => zone.landmark === "lasztownia")!;

function StreetTraining({ from }: { from?: "campaign" | "arena" | "training" }) {
  const [progress, setProgress] = useState<StreetProgress | null>(null);
  const [fighting, setFighting] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const { save } = useTrainingRecords();
  useEffect(() => setProgress(readStreetProgress()), []);
  useEffect(() => {
    if (progress) saveStreetProgress(progress);
  }, [progress]);
  function move(step: number) {
    setProgress(current => {
      if (!current) return current;
      const index = streetStops.findIndex(stop => stop.address === current.address);
      const next = streetStops[Math.min(streetStops.length - 1, Math.max(0, index + step))].address;
      return next === current.address ? current : { ...current, address: next };
    });
  }

  return (
    <main id="main-content" className="training-street-page mx-auto max-w-2xl space-y-3 px-3 py-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-2xl">Łucznicza 43–39</h1>
        <Button asChild variant="outline" className="min-h-[44px]">
          {from === "arena" ? <Link to="/battle">Wróć na Arenę</Link> :
            from === "campaign" ? <Link to="/">Wróć do kampanii</Link> :
            <Link to="/training" search={{ arena: "lucznicza" }}>Trening bossów</Link>}
        </Button>
      </header>
      {fighting ? (
        <>
          <Button type="button" variant="outline" className="min-h-[44px]" onClick={() => setFighting(false)}>Wróć na Łuczniczą</Button>
          <TrainingDuel key={attempt} zoneId={streetZone.id} focusAttack preview3D={false} onWin={save}
            onRestart={() => setAttempt(current => current + 1)} />
        </>
      ) : progress ? (
        <StreetWalk zone={streetZone} progress={progress} onMove={move}
          onDiscover={() => setProgress(current => !current || current.found.includes(current.address) ? current :
            { ...current, found: [...current.found, current.address] })}
          onFight={() => setFighting(true)} />
      ) : <p role="status">Wczytywanie spaceru…</p>}
    </main>
  );
}

function TrainingPage({ initialZoneId, startOnQuay }: { initialZoneId: number; startOnQuay: boolean }) {
  const [zoneId, setZoneId] = useState(initialZoneId);
  const [attempt, setAttempt] = useState(0);
  const [quayMode, setQuayMode] = useState<"idle" | "walk" | "duel-2d" | "duel-3d">(startOnQuay ? "walk" : "idle");
  const [quayPosition, setQuayPosition] = useState(firstQuayStop);
  const isQuay = ZONES[zoneId].landmark === "lasztownia";
  const showQuay = isQuay && quayMode === "walk";
  const returningToQuay = quayMode === "duel-2d" || quayMode === "duel-3d";
  const { records, daily, weekly, save } = useTrainingRecords();
  const best = records?.best[zoneId];
  const boss = ZONES[zoneId].boss;
  const reaction = bossReaction(zoneId, MOBS_PER_BOSS - 1);
  const wave = goldenWaveWindow({ zoneId, mobIndex: MOBS_PER_BOSS - 1, mobHp: 100, mobMaxHp: 100 });
  const defeatedCount = records?.best.filter(value => value !== null).length ?? 0;
  const weeklyDone = !!weekly && records?.weeklyCompleted === weekly.week;
  const dailyDone = !!daily && records?.dailyCompleted === daily.day;

  return (
    <main id="main-content" className="training-page mx-auto max-w-2xl space-y-3 px-3 py-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-2xl">Trening bossów</h1>
        <div className="flex items-center gap-1"><SettingsDialog />
        <Button asChild size="sm" variant="outline" className="min-h-11">
          <Link to="/battle">← Arena</Link>
        </Button></div>
      </header>
      <p className="training-intro text-sm text-muted-foreground">Ćwicz Furię i Złotą Falę. Postęp z treningu jest oddzielony od kampanii.</p>
      <div className="training-setup space-y-3">
        <div className="grid gap-1 text-sm font-medium">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <label htmlFor="training-arena">Wybierz arenę</label>
            {best != null && <span className="text-muted-foreground tabular-nums">Rekord areny {trainingTime(best)}</span>}
          </div>
          <select
            id="training-arena"
            value={zoneId}
            className="min-h-11 w-full rounded-md border border-border bg-card px-3 text-foreground"
            onChange={event => {
              setZoneId(Number(event.currentTarget.value));
              setAttempt(0);
              setQuayMode("idle");
            }}
          >
            {ZONES.map(zone => <option key={zone.id} value={zone.id}>{zone.name}</option>)}
          </select>
        </div>
        <details className="rounded-lg border border-border bg-card px-3 text-sm">
          <summary className="min-h-11 cursor-pointer py-3 font-semibold">
            Bestiariusz<span className="training-bestiary-boss"> · {boss.name}</span>
          </summary>
          <div className="space-y-2 pb-3">
            {reaction && (
              <ul aria-label="Ataki bossa" className="space-y-1">
                {masteryMoves(reaction).map(move => (
                  <li key={move.threshold}>
                    <span className="font-semibold">{Math.round(move.threshold * 100)}% HP</span>
                    {" · "}{move.warning}
                  </li>
                ))}
              </ul>
            )}
            {wave && <p>Złota Fala zadaje podwójne obrażenia {wave.condition}.</p>}
            <p>Brąz za wygraną. Srebro za wzmocnioną Falę lub idealną kontrę. Złoto za obie techniki w jednej wygranej.</p>
          </div>
        </details>
        {isQuay && !showQuay && <Button type="button" variant="outline" className="min-h-11" onClick={() => setQuayMode("walk")}>
          {returningToQuay ? "Wróć na nabrzeże" : "Zwiedź Łasztownię w 3D"}
        </Button>}
        {zoneId === streetZone.id && <StreetWalkLink from="training" />}
      </div>
      <div className="training-activity min-w-0" data-quay-mode={isQuay ? quayMode : undefined}>
        {showQuay ? <QuayWalk position={quayPosition} onMove={setQuayPosition} onFight={has3D => {
          setQuayMode(has3D ? "duel-3d" : "duel-2d");
          setAttempt(value => value + 1);
        }} /> : <TrainingDuel key={`${zoneId}-${attempt}`} zoneId={zoneId} focusAttack={attempt > 0} preview3D={isQuay && quayMode !== "duel-2d"} onWin={save}
          onRestart={() => setAttempt(value => value + 1)} />}
      </div>
      <div className="training-challenges space-y-3">
        {daily && (
          <section aria-label="Wyzwanie dnia" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card p-3">
            <div className="min-w-0">
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                <CalendarDays size={16} aria-hidden /> Wyzwanie dnia
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {dailyDone ? "Ukończone" : `Pokonaj bossa w strefie ${daily.zone.name} i traf wzmocnioną Falą.`}
              </p>
            </div>
            {!dailyDone && (
              <Button type="button" variant="outline" className="min-h-11" onClick={() => {
                setZoneId(daily.zone.id);
                setAttempt(value => value + 1);
              }}>
                Wybierz wyzwanie
              </Button>
            )}
          </section>
        )}
        {weekly && (
          <section aria-label="Wyzwanie tygodnia" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card p-3">
            <div className="min-w-0">
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                <Trophy size={16} aria-hidden /> Wyzwanie tygodnia
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {weeklyDone ? "Ukończone" : <>Zdobądź złoty medal na arenie {weekly.zone.name}.</>}
              </p>
            </div>
            {!weeklyDone && (
              <Button type="button" variant="outline" className="min-h-11" onClick={() => {
                setZoneId(weekly.zone.id);
                setAttempt(value => value + 1);
              }}>
                Wybierz wyzwanie tygodnia
              </Button>
            )}
          </section>
        )}
      </div>
      {records && (
        <details className="training-records rounded-lg border border-border bg-card px-3 text-sm">
          <summary className="min-h-11 cursor-pointer py-3 font-semibold">
            Rekordy osobiste · Bossowie {defeatedCount}/{ZONES.length}
          </summary>
          <ul className="space-y-1 pb-3">
            {ZONES.map(zone => {
              const time = records.best[zone.id];
              return (
                <li key={zone.id} className="flex justify-between gap-3 border-t border-border pt-1.5">
                  <span>{zone.name}</span>
                  <span className="shrink-0 tabular-nums text-muted-foreground">{time == null ? "Do pokonania" : [trainingTime(time), records.medals[zone.id]].filter(Boolean).join(" · ")}</span>
                </li>
              );
            })}
          </ul>
        </details>
      )}
    </main>
  );
}

function TrainingDuel({ zoneId, focusAttack, preview3D, onRestart, onWin }: {
  zoneId: number;
  focusAttack: boolean;
  preview3D: boolean;
  onRestart: () => void;
  onWin: (result: TrainingResult) => { newBest: boolean; newDaily: boolean; newMedal: boolean; newWeekly: boolean };
}) {
  const [session, dispatch] = useReducer(bossTrainingReducer, zoneId, createBossTraining);
  const [mounted, setMounted] = useState(false);
  const [expiredHit, setExpiredHit] = useState(0);
  const [outcome, setOutcome] = useState<ReturnType<typeof onWin> | null>(null);
  const attackRef = useRef<HTMLButtonElement>(null);
  const retryRef = useRef<HTMLButtonElement>(null);
  const recorded = useRef(false);
  const { state, startedAt, finishedAt, lastHit, boostedWaves, perfectCounters } = session;
  const zone = ZONES[state.zoneId];
  const won = finishedAt !== null;

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (startedAt === null || finishedAt === null || recorded.current) return;
    recorded.current = true;
    setOutcome(onWin({ zoneId, startedAt, finishedAt, boostedWaves, perfectCounters }));
  }, [startedAt, finishedAt, boostedWaves, perfectCounters, onWin, zoneId]);
  useEffect(() => {
    if (!lastHit) return;
    const timer = window.setTimeout(() => setExpiredHit(lastHit.sequence), 900);
    return () => window.clearTimeout(timer);
  }, [lastHit]);
  useEffect(() => {
    if (!won && !focusAttack) return;
    const frame = window.requestAnimationFrame(() => {
      (won ? retryRef : attackRef).current?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [focusAttack, won]);

  const { combo, registerHit } = useCombatCombo(`${state.zoneId}:${state.mobIndex}:${state.totals.kills}:${state.lastSavedTs}`);
  const reaction = useBossReaction(state, strike);
  function strike(counter: Counter) {
    dispatch({ type: "attack", now: Date.now(), roll: Math.random(), counter, combo: registerHit() });
  }
  function cast(skill: TrainingSkill) {
    dispatch({ type: "cast", skill, now: Date.now() });
  }
  const attackInput = useAttackButton(reaction.attack, reaction.phase === "idle" ? reaction.encounter : undefined);
  useHotkeys({ " ": reaction.attack, enter: reaction.attack, d: reaction.dodge, q: () => cast("furia"), w: () => cast("fala") });

  return (
    <section aria-label="Pojedynek treningowy" className="training-duel battle-card space-y-3 rounded-xl border border-border bg-card p-2 sm:p-3">
      <div className="battle-target-stage relative isolate flex min-h-56 flex-col items-center overflow-hidden rounded-lg py-2 sm:min-h-72">
        {mounted && <SzczecinBackdrop zone={zone} isBoss />}
        <CombatTargetStatus state={state} reactionActive={reaction.phase !== "idle"} counters={reaction.counters} name={zone.boss.name} boss
          stats={[{ label: "Bazowy atak", value: String(clickDamage(state)), accent: "primary" }]} />
        <button {...attackInput} type="button" className="relative my-auto min-h-20 touch-manipulation text-7xl disabled:opacity-40 sm:text-8xl"
          aria-label={`Atakuj ${zone.boss.name}`} disabled={won}>
          <CombatTargetArt state={state} mob={zone.boss} popKey={lastHit?.sequence ?? 0}
            criticalHit={lastHit?.crit ? lastHit.sequence : 0} manualHit={lastHit?.sequence} manualCounter={lastHit?.counter} />
          {preview3D && <CraneCombatPilot warningEndsAt={reaction.warningEndsAt} preview />}
          {lastHit && expiredHit !== lastHit.sequence && (
            <CombatDamage key={lastHit.sequence} value={lastHit.damage} kind={lastHit.crit ? "crit" : "hit"}
              count={1} counter={lastHit.counter} finisher={lastHit.finisher} />
          )}
        </button>
        <BossReactionCue reaction={reaction} embeddedCrane={preview3D} />
        <ComboMeter combo={combo} state={state} />
      </div>
      {won ? (
        <div className="space-y-2 px-1 pb-1">
          <div role="status" className="rounded-lg border border-primary/40 bg-primary/10 px-3 py-2">
            <p className="font-display text-lg">Boss pokonany!</p>
            <p className="text-sm">Czas {trainingTime(trainingDuration(startedAt ?? finishedAt, finishedAt))} · Wzmocnione fale {boostedWaves}</p>
            <p className="text-sm font-semibold">Medal · {trainingMedal(session)}{outcome?.newMedal ? " · nowy rekord medalu" : ""}</p>
            {outcome?.newBest && <p className="mt-1 flex items-center gap-2 text-sm font-semibold"><Trophy size={15} aria-hidden /> Nowy rekord areny</p>}
            {outcome?.newWeekly && <p className="mt-1 text-sm font-semibold">Wyzwanie tygodnia ukończone</p>}
            {outcome?.newDaily && <p className="mt-1 text-sm font-semibold">Wyzwanie dnia ukończone</p>}
          </div>
          <Button ref={retryRef} type="button" className="min-h-11 w-full" onClick={onRestart}>
            <RotateCcw size={18} aria-hidden /> Powtórz pojedynek
          </Button>
        </div>
      ) : (
        <div className="training-duel-controls space-y-2 px-1">
          <div className="boss-attack-row"><Button ref={attackRef} type="button" {...attackInput}
            data-counter-ready={reaction.phase === "dodged" || reaction.phase === "counter"}
            className="training-attack min-h-12 w-full font-display text-lg">
            <Swords size={19} aria-hidden /> {reaction.phase === "dodged" || reaction.phase === "counter" ? "Kontra" : "Atakuj"}
          </Button><BossDodge reaction={reaction} /></div>
          <SkillBar state={state} visibleSkills={trainingSkills}
            onCast={skill => { if (skill === "furia" || skill === "fala") cast(skill); }} />
          {startedAt !== null && (
            <Button type="button" variant="ghost" className="min-h-11 w-full" onClick={onRestart}>
              {reaction.config ? "Powtórz próbę" : "Zacznij od nowa"}
            </Button>
          )}
        </div>
      )}
    </section>
  );
}
