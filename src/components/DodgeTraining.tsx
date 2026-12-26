import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { bossReaction } from "@/game/bossReaction";
import { MOBS_PER_BOSS, ZONES } from "@/game/data";
import { useBossReaction } from "@/hooks/useBossReaction";
import { useAttackButton } from "@/hooks/useCombatInput";
import { ReactionTimer } from "./BossReaction";

const bossIndex = MOBS_PER_BOSS - 1;

export function DodgeTraining({ zoneId }: { zoneId: number }) {
  const place = ZONES[zoneId]?.landmark;
  const config = bossReaction(zoneId, bossIndex);
  if (!config || (place !== "lasztownia" && place !== "dworzec-niebuszewo")) return null;

  return (
    <Dialog key={zoneId}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" className="min-h-11">Ćwicz unik</Button>
      </DialogTrigger>
      <DialogContent data-dodge-training>
        <DialogTitle>Trening uniku · {ZONES[zoneId].name}</DialogTitle>
        <DialogDescription>Po sygnale dotknij „Unik” lub naciśnij D. Kontra daje +35% obrażeń. Unik w turkusowej strefie w ostatnich 200 ms daje +60%.</DialogDescription>
        <TrainingSession zoneId={zoneId} threshold={config.threshold} />
      </DialogContent>
    </Dialog>
  );
}

function TrainingSession({ zoneId, threshold }: { zoneId: number; threshold: number }) {
  const [attempt, setAttempt] = useState(0);
  return (
    <>
      <TrainingAttempt key={attempt} zoneId={zoneId} threshold={threshold} />
      <Button type="button" variant="outline" className="min-h-11" onClick={() => setAttempt(value => value + 1)}>
        Powtórz próbę
      </Button>
    </>
  );
}

function TrainingAttempt({ zoneId, threshold }: { zoneId: number; threshold: number }) {
  const [hp, setHp] = useState(threshold + 0.02);
  const [result, setResult] = useState("");
  const reaction = useBossReaction({
    zoneId, mobIndex: bossIndex, mobMaxHp: 1, mobHp: hp, totals: { kills: 0 }, lastSavedTs: 0,
  }, counter => { if (counter) setResult(counter === "perfect" ? "Idealna kontra +60%" : "Kontra zaliczona"); }, true);
  const dodgeInput = useAttackButton(reaction.dodge);
  const attackInput = useAttackButton(reaction.attack);
  const previousPhase = useRef(reaction.phase);

  useEffect(() => {
    const timer = window.setTimeout(() => setHp(threshold), 650);
    return () => window.clearTimeout(timer);
  }, [threshold]);

  // Keep the result readable after the combat cue clears.
  useEffect(() => {
    if (reaction.phase === "missed") setResult("Za późno na unik");
    if (reaction.phase === "idle" && (previousPhase.current === "dodged" || previousPhase.current === "counter")) {
      setResult(current => current || "Okno kontry minęło");
    }
    previousPhase.current = reaction.phase;
  }, [reaction.phase]);

  useEffect(() => {
    function handleDodge(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey ||
          event.key.toLowerCase() !== "d") return;
      event.preventDefault();
      reaction.dodge();
    }
    // Capture before the live arena's keyboard shortcuts.
    document.addEventListener("keydown", handleDodge, true);
    return () => document.removeEventListener("keydown", handleDodge, true);
  }, [reaction.dodge]);

  const canCounter = reaction.phase === "dodged" || reaction.phase === "counter";
  const message = result || (reaction.phase === "warning" ? reaction.config?.warning
    : reaction.phase === "dodged" ? (reaction.perfect ? "Idealny unik!" : "Unik udany")
    : reaction.phase === "counter" ? (reaction.perfect ? "Idealna kontra +60%" : "Kontra +35%")
    : hp > threshold ? "Przygotuj się…" : "Powtórz próbę, aby spróbować ponownie.");

  return (
    <>
      <p className="min-h-6 font-semibold" role="status">{message}</p>
      <div className="min-h-2">{reaction.phase === "warning" && <ReactionTimer />}</div>
      <div className="grid grid-cols-2 gap-2">
        <Button {...dodgeInput} type="button" aria-keyshortcuts="D"
          aria-disabled={reaction.phase !== "warning"} variant={reaction.phase === "warning" ? "default" : "outline"}
          className="min-h-11 touch-manipulation">Unik</Button>
        <Button {...attackInput} type="button" disabled={!canCounter} className="min-h-11 touch-manipulation">Kontra</Button>
      </div>
    </>
  );
}
