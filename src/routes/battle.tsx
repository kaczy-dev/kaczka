import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useGameState } from "@/game/useGameState";
import { ZONES, MOBS_PER_BOSS, xpForLevel } from "@/game/data";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import swampArena from "@/assets/swamp-arena.jpg";

export const Route = createFileRoute("/battle")({
  head: () => ({
    meta: [
      { title: "Kaczygang — Arena Walki" },
      { name: "description", content: "Dedykowany ekran walki w bagiennej arenie Kaczygangu — atakuj moby i unikaj kontry." },
    ],
  }),
  component: BattlePage,
});

interface FloatNum { id: number; value: number; x: number; y: number; crit: boolean; }

function BattlePage() {
  const { state, dispatch, clickDmg, dps } = useGameState();
  const [floats, setFloats] = useState<FloatNum[]>([]);
  const [mobShake, setMobShake] = useState(false);
  const [playerHit, setPlayerHit] = useState(false);
  const [slashKey, setSlashKey] = useState(0);
  const [screenFlash, setScreenFlash] = useState(false);
  const [popKey, setPopKey] = useState(0);
  const lastHpRef = useRef(state.mobHp);

  const zone = ZONES[state.zoneId];
  const isBoss = state.mobIndex === MOBS_PER_BOSS - 1;
  const currentMob = isBoss ? zone.boss : zone.mobs[state.mobIndex % zone.mobs.length];
  const xpNeed = xpForLevel(state.level);
  const hpPct = (state.mobHp / state.mobMaxHp) * 100;

  // Mob change pop
  useEffect(() => {
    setPopKey(k => k + 1);
    lastHpRef.current = state.mobMaxHp;
  }, [state.mobIndex, state.zoneId, state.mobMaxHp]);

  // Mob counter-attack visual every ~3s
  useEffect(() => {
    const id = setInterval(() => {
      if (state.mobHp <= 0) return;
      setPlayerHit(true);
      setScreenFlash(true);
      const fid = Date.now() + Math.random();
      const cdmg = Math.max(1, Math.round(2 + state.zoneId * 1.5 + (isBoss ? 5 : 0)));
      setFloats(f => [...f, { id: fid, value: cdmg, x: 50, y: 70, crit: false }]);
      setTimeout(() => setPlayerHit(false), 350);
      setTimeout(() => setScreenFlash(false), 200);
      setTimeout(() => setFloats(f => f.filter(x => x.id !== fid)), 1000);
    }, 3000);
    return () => clearInterval(id);
  }, [state.mobHp, state.zoneId, isBoss]);

  function attack() {
    const crit = Math.random() < 0.15;
    const dmg = crit ? clickDmg * 2 : clickDmg;
    if (crit) {
      // apply extra click via two dispatches
      dispatch({ type: "click" });
      dispatch({ type: "click" });
    } else {
      dispatch({ type: "click" });
    }
    setMobShake(true);
    setSlashKey(k => k + 1);
    setTimeout(() => setMobShake(false), 250);
    const id = Date.now() + Math.random();
    setFloats(f => [...f, { id, value: dmg, x: 30 + Math.random() * 40, y: 25, crit }]);
    setTimeout(() => setFloats(f => f.filter(x => x.id !== id)), 1000);
  }

  return (
    <main className={`min-h-screen px-3 py-4 max-w-2xl mx-auto relative ${screenFlash ? "screen-flash" : ""}`}>
      {/* Top bar */}
      <header className="flex items-center justify-between mb-3">
        <Link to="/" className="text-sm text-muted-foreground hover:text-primary transition-colors">
          ← Wróć
        </Link>
        <h1 className="font-display text-2xl text-primary tracking-wider drop-shadow-[0_0_12px_oklch(0.72_0.13_135/0.6)]">
          ⚔️ ARENA
        </h1>
        <Badge variant="secondary" className="text-base px-3 py-1">
          <span className="text-gold mr-1">🪙</span>{state.gold}
        </Badge>
      </header>

      {/* Player + XP */}
      <div className="grid grid-cols-[auto_1fr] items-center gap-3 mb-3">
        <span className="font-display text-lg whitespace-nowrap">Lvl {state.level}</span>
        <div>
          <Progress value={(state.xp / xpNeed) * 100} className="h-2" />
          <div className="text-[10px] text-muted-foreground text-right mt-0.5">{state.xp}/{xpNeed} xp</div>
        </div>
      </div>

      {/* Battle Stage */}
      <Card className="relative overflow-hidden mb-4 border-moss/50 bg-card/70 backdrop-blur">
        {/* Ambient swamp scene */}
        <div className="absolute inset-0 opacity-40 pointer-events-none battle-bg" />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-swamp/90 to-transparent pointer-events-none" />

        <div className="relative px-4 pt-4 pb-2 flex items-center justify-between text-xs text-muted-foreground">
          <span>🗺️ {zone.name}</span>
          <span>Mob {state.mobIndex + 1}/{MOBS_PER_BOSS}</span>
          <span>Auto: <b className="text-primary">{dps}</b> dps</span>
        </div>

        {/* Mob */}
        <div className="relative h-64 flex flex-col items-center justify-center">
          {floats.filter(f => f.y < 50).map(f => (
            <div
              key={f.id}
              className={`absolute text-3xl font-display pointer-events-none animate-float-up ${f.crit ? "text-destructive drop-shadow-[0_0_8px_oklch(0.58_0.22_25)]" : "text-gold"}`}
              style={{ left: `${f.x}%`, top: `${f.y}%` }}
            >
              {f.crit ? "CRIT! " : ""}-{f.value}
            </div>
          ))}
          {/* Slash effect */}
          <div key={`slash-${slashKey}`} className="absolute inset-0 pointer-events-none flex items-center justify-center">
            {slashKey > 0 && <div className="slash-fx" />}
          </div>
          <button
            key={popKey}
            onClick={attack}
            aria-label={`Atakuj ${currentMob.name}`}
            className={`relative text-[7rem] leading-none transition-transform active:scale-95 cursor-pointer animate-pop ${mobShake ? "animate-shake" : ""}`}
          >
            <span className="absolute inset-0 blur-2xl opacity-50" aria-hidden>{currentMob.emoji}</span>
            <span className="relative">{currentMob.emoji}</span>
          </button>
          <div className={`mt-2 font-display text-xl ${isBoss ? "text-destructive" : ""}`}>
            {isBoss && "👑 "}{currentMob.name}
          </div>
        </div>

        {/* Mob HP bar */}
        <div className="relative px-4 pb-4">
          <div className="relative h-5 rounded-md overflow-hidden border border-border bg-secondary/50">
            <div
              className={`absolute inset-y-0 left-0 transition-[width] duration-200 ease-out ${isBoss ? "hp-bar-boss" : "hp-bar-normal"}`}
              style={{ width: `${hpPct}%` }}
            />
            <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-foreground drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
              {state.mobHp.toLocaleString()} / {state.mobMaxHp.toLocaleString()} HP
            </div>
          </div>
        </div>
      </Card>

      {/* Player */}
      <Card className="relative overflow-hidden mb-3 border-moss/50 bg-card/70 backdrop-blur">
        <div className="relative flex items-center gap-3 p-3">
          <div className={`relative text-5xl ${playerHit ? "animate-player-hit" : ""}`}>
            <span className="absolute inset-0 blur-xl opacity-40 text-primary" aria-hidden>🦆</span>
            <span className="relative">🦆</span>
            {playerHit && <span className="absolute -top-2 -right-2 text-xl animate-float-up">💥</span>}
          </div>
          <div className="flex-1">
            <div className="flex items-baseline justify-between">
              <span className="font-display text-lg">Kaczy Bohater</span>
              <span className="text-xs text-muted-foreground">⚔️ {clickDmg} · 🏹 {dps}/s</span>
            </div>
            <div className="text-xs text-muted-foreground mt-0.5">
              💪 {state.stats.strength} · 🏹 {state.stats.dexterity} · ❤️ {state.stats.vitality}
            </div>
          </div>
          {/* Player damage numbers */}
          {floats.filter(f => f.y >= 50).map(f => (
            <div
              key={f.id}
              className="absolute text-xl font-display text-destructive pointer-events-none animate-float-up"
              style={{ left: `${f.x}%`, top: `${f.y}%` }}
            >
              -{f.value}
            </div>
          ))}
        </div>
      </Card>

      {/* Attack button */}
      <Button
        onClick={attack}
        size="lg"
        className="w-full font-display text-2xl tracking-widest h-16 attack-btn"
      >
        ⚔️ ATAKUJ
      </Button>
      <p className="text-center text-xs text-muted-foreground mt-2">
        15% szansy na CRIT (×2 obrażeń)
      </p>
    </main>
  );
}
