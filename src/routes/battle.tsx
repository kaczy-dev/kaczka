import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useGameState } from "@/game/useGameState";
import { ZONES, MOBS_PER_BOSS, xpForLevel } from "@/game/data";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import swampArena from "@/assets/arena-gold.jpg";
import duckHero from "@/assets/duck-hero-gold.png";
import { DropReveal } from "@/components/DropReveal";
import { BarTooltip } from "@/components/BarTooltip";
import { XpBar } from "@/components/XpBar";
import { useHotkeys } from "@/hooks/useHotkeys";
import { SkillBar } from "@/components/SkillBar";
import { MobAffixChip } from "@/components/MobAffixChip";

export const Route = createFileRoute("/battle")({
  head: () => ({
    meta: [
      { title: "Kaczygang — Arena Walki" },
      { name: "description", content: "Dedykowany ekran walki w bagiennej arenie Kaczygangu — atakuj moby i unikaj kontry." },
    ],
  }),
  component: BattlePage,
});

interface FloatNum { id: number; value: number; x: number; y: number; kind: "hit" | "crit" | "combo" | "player" | "reward"; text?: string }
interface Particle { id: number; angle: number; dist: number; emoji: string }

function BattlePage() {
  const { state, dispatch, clickDmg, dps } = useGameState();
  const navigate = useNavigate();
  const [floats, setFloats] = useState<FloatNum[]>([]);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [mobShake, setMobShake] = useState(false);
  const [playerHit, setPlayerHit] = useState(false);
  const [slashKey, setSlashKey] = useState(0);
  const [screenFlash, setScreenFlash] = useState(false);
  const [popKey, setPopKey] = useState(0);
  const [combo, setCombo] = useState(0);
  const [reward, setReward] = useState<{ kind: "boss" | "level"; text: string; key: number } | null>(null);

  const comboTimer = useRef<number | null>(null);
  const lastIndexRef = useRef(state.mobIndex);
  const lastZoneRef = useRef(state.zoneId);
  const lastLevelRef = useRef(state.level);
  const attackBtnRef = useRef<HTMLButtonElement>(null);

  const zone = ZONES[state.zoneId];
  const isBoss = state.mobIndex === MOBS_PER_BOSS - 1;
  const currentMob = isBoss ? zone.boss : zone.mobs[state.mobIndex % zone.mobs.length];
  const xpNeed = xpForLevel(state.level);
  const hpPct = (state.mobHp / state.mobMaxHp) * 100;

  // Mob change pop + kill rewards
  useEffect(() => {
    setPopKey(k => k + 1);
    if (state.mobIndex !== lastIndexRef.current || state.zoneId !== lastZoneRef.current) {
      const wasBoss = lastIndexRef.current === MOBS_PER_BOSS - 1;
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

      if (wasBoss) {
        setReward({ kind: "boss", text: "BOSS POKONANY! 🎁 Epicki Łup!", key: Date.now() });
        setTimeout(() => setReward(null), 2200);
      }
      lastIndexRef.current = state.mobIndex;
      lastZoneRef.current = state.zoneId;
    }
  }, [state.mobIndex, state.zoneId]);

  // Level up reward
  useEffect(() => {
    if (state.level > lastLevelRef.current) {
      setReward({ kind: "level", text: `⬆️ LEVEL UP! Poziom ${state.level} (+1 punkt)`, key: Date.now() });
      setTimeout(() => setReward(null), 2000);
      lastLevelRef.current = state.level;
    }
  }, [state.level]);

  // Mob counter-attack visual every ~3s
  useEffect(() => {
    const id = setInterval(() => {
      if (state.mobHp <= 0) return;
      setPlayerHit(true);
      setScreenFlash(true);
      const fid = Date.now() + Math.random();
      const cdmg = Math.max(1, Math.round(2 + state.zoneId * 1.5 + (isBoss ? 5 : 0)));
      setFloats(f => [...f, { id: fid, value: cdmg, x: 50, y: 70, kind: "player" }]);
      setTimeout(() => setPlayerHit(false), 350);
      setTimeout(() => setScreenFlash(false), 200);
      setTimeout(() => setFloats(f => f.filter(x => x.id !== fid)), 1000);
    }, 3000);
    return () => clearInterval(id);
  }, [state.mobHp, state.zoneId, isBoss]);

  function attack() {
    // combo
    setCombo(c => {
      const nc = c + 1;
      if (comboTimer.current) window.clearTimeout(comboTimer.current);
      comboTimer.current = window.setTimeout(() => setCombo(0), 1500);
      return nc;
    });
    const newCombo = combo + 1;
    const comboBonus = Math.floor(newCombo / 5); // every 5 hits = +1 extra click
    const crit = Math.random() < 0.15;

    // Damage clicks (base + crit gives +1, combo bonus gives +N)
    const totalClicks = 1 + (crit ? 1 : 0) + comboBonus;
    for (let i = 0; i < totalClicks; i++) dispatch({ type: "click" });
    const dmg = clickDmg * totalClicks;

    setMobShake(true);
    setSlashKey(k => k + 1);
    setTimeout(() => setMobShake(false), 250);
    const id = Date.now() + Math.random();
    setFloats(f => [...f, {
      id, value: dmg,
      x: 30 + Math.random() * 40, y: 25,
      kind: crit ? "crit" : "hit",
    }]);
    if (newCombo > 0 && newCombo % 5 === 0) {
      const cid = id + 1;
      setFloats(f => [...f, { id: cid, value: 0, x: 50, y: 10, kind: "combo", text: `${newCombo}× COMBO!` }]);
      setTimeout(() => setFloats(f => f.filter(x => x.id !== cid)), 1100);
    }
    setTimeout(() => setFloats(f => f.filter(x => x.id !== id)), 1000);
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
  }, [combo, clickDmg]);

  return (
    <main id="main-content" className={`min-h-screen px-3 py-4 max-w-2xl mx-auto relative ${screenFlash ? "screen-flash" : ""}`}>
      {/* Top bar */}
      <header className="flex items-center justify-between mb-3">
        <Link to="/" className="text-sm text-muted-foreground hover:text-primary transition-colors">
          ← Wróć
        </Link>
        <h1 className="font-display text-2xl text-primary tracking-wider drop-shadow-[0_0_12px_oklch(0.72_0.13_135/0.6)]">
          ⚔️ ARENA
        </h1>
        <Badge variant="secondary" className="text-base px-3 py-1 gold-badge">
          <span className="text-gold mr-1">🪙</span>{state.gold}
        </Badge>
      </header>

      {/* Player + XP */}
      <div className="grid grid-cols-[auto_1fr_auto] items-center gap-3 mb-3">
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
      <Card className="relative overflow-hidden mb-4 border-moss/50 bg-card/70 backdrop-blur shadow-[0_0_40px_oklch(0.30_0.08_145/0.5)]">
        {/* Painted swamp background */}
        <div
          className="absolute inset-0 pointer-events-none bg-cover bg-center opacity-80"
          style={{ backgroundImage: `url(${swampArena})` }}
        />
        <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-card/60 via-transparent to-card/85" />
        <div className="absolute inset-0 pointer-events-none firefly-layer" />

        <div className="relative px-4 pt-4 pb-2 flex items-center justify-between text-xs text-foreground/80">
          <span className="font-display tracking-wider">🗺️ {zone.name}</span>
          <span>Mob {state.mobIndex + 1}/{MOBS_PER_BOSS}</span>
          <span>Auto: <b className="text-primary">{dps}</b> dps</span>
        </div>

        {/* Mob */}
        <div className="relative h-72 flex flex-col items-center justify-center">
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
            <div
              key={f.id}
              className={`absolute font-display pointer-events-none animate-float-up ${
                f.kind === "crit" ? "text-3xl text-destructive drop-shadow-[0_0_10px_oklch(0.58_0.22_25)]" :
                f.kind === "combo" ? "text-2xl text-gold drop-shadow-[0_0_12px_oklch(0.82_0.15_85)]" :
                "text-2xl text-foreground"
              }`}
              style={{ left: `${f.x}%`, top: `${f.y}%`, transform: "translateX(-50%)" }}
            >
              {f.text ?? `${f.kind === "crit" ? "CRIT! " : ""}-${f.value}`}
            </div>
          ))}

          {/* Slash */}
          <div key={`slash-${slashKey}`} className="absolute inset-0 pointer-events-none flex items-center justify-center">
            {slashKey > 0 && <div className="slash-fx" />}
          </div>

          {/* Reward banner */}
          {reward && (
            <div key={reward.key} className="absolute top-3 left-1/2 -translate-x-1/2 z-10 reward-banner font-display text-base px-4 py-2 rounded-md whitespace-nowrap">
              {reward.text}
            </div>
          )}

          <button
            key={popKey}
            onClick={attack}
            aria-label={`Atakuj ${currentMob.name}`}
            className={`relative text-[7rem] leading-none transition-transform active:scale-95 cursor-pointer animate-pop ${mobShake ? "animate-shake" : ""} ${isBoss ? "boss-aura" : ""}`}
          >
            <span className="absolute inset-0 blur-2xl opacity-60" aria-hidden>{currentMob.emoji}</span>
            <span className="relative drop-shadow-[0_4px_12px_rgba(0,0,0,0.7)]">{currentMob.emoji}</span>
          </button>
          <div className={`mt-2 font-display text-xl ${isBoss ? "text-destructive drop-shadow-[0_0_10px_oklch(0.58_0.22_25)]" : ""}`}>
            {isBoss && "👑 "}{currentMob.name}
          </div>
          {state.mobAffix && <MobAffixChip affix={state.mobAffix} className="mt-1" />}
        </div>


        {/* Mob HP bar */}
        <div className="relative px-4 pb-4">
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
            <div className={`relative h-7 rounded-full overflow-hidden border border-border/80 hp-track ${hpPct < 25 && state.mobHp > 0 ? "hp-alert" : ""}`}>
              <div
                className={`absolute inset-y-0 left-0 rounded-full transition-[width] duration-300 ease-out ${
                  isBoss ? "hp-bar-boss" : "hp-bar-normal"
                } ${hpPct < 25 ? "hp-bar-low" : ""}`}
                style={{ width: `${hpPct}%` }}
              />
              <div className="absolute inset-0 hp-shine pointer-events-none rounded-full" />
              <div className="absolute inset-0 flex items-center justify-center text-sm font-bold text-white tabular-nums tracking-wide drop-shadow-[0_1px_3px_rgba(0,0,0,1)]">
                {state.mobHp.toLocaleString()} / {state.mobMaxHp.toLocaleString()} HP
              </div>
            </div>
          </BarTooltip>
          {hpPct < 25 && state.mobHp > 0 && (
            <div className="absolute left-1/2 -translate-x-1/2 -top-2 hp-warn-label text-[11px] font-display tracking-widest px-3 py-0.5 rounded-full pointer-events-none z-10">
              ⚠ KRYTYCZNE HP
            </div>
          )}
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
      <SkillBar state={state} onCast={(id) => dispatch({ type: "castSkill", id })} />
      <Button
        ref={attackBtnRef}
        onClick={attack}
        size="lg"
        className="w-full font-display text-2xl tracking-widest h-16 attack-btn"
      >
        ⚔️ ATAKUJ
      </Button>
      <p className="text-center text-xs text-muted-foreground mt-2">
        15% CRIT (×2) · Combo co 5 trafień daje bonusowe uderzenie · ⌨️ <kbd className="px-1 border border-border rounded">Q/W/T</kbd> skille, <kbd className="px-1 border border-border rounded">Esc</kbd> powrót
      </p>

      <DropReveal
        drop={state.lastDrop}
        onClose={() => dispatch({ type: "dismissDrop" })}
        onEquip={(id) => dispatch({ type: "equip", itemId: id })}
      />
    </main>
  );
}
