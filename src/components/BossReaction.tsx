import type { CSSProperties } from "react";
import { warningWindow } from "@/game/bossReaction";
import { Button } from "@/components/ui/button";
import { useAttackButton } from "@/hooks/useCombatInput";
import type { useBossReaction } from "@/hooks/useBossReaction";
import { CraneCombatPilot } from "./CraneCombatPilot";
import "./boss-reaction.css";

type Reaction = ReturnType<typeof useBossReaction>;

export function BossDodge({ reaction }: { reaction: Reaction }) {
  const input = useAttackButton(reaction.dodge);
  return (
    <Button {...input} type="button" variant="outline" aria-keyshortcuts="D"
      aria-disabled={reaction.phase !== "warning"} data-ready={reaction.phase === "warning"}
      className="boss-dodge min-h-11 min-w-11">
      Unik
    </Button>
  );
}

export function BossReactionCue({ reaction }: { reaction: Reaction }) {
  if (!reaction.config || !reaction.move) return null;
  const text = reaction.phase === "warning" ? reaction.move.warning
    : reaction.phase === "dodged" ? "Unik udany"
    : reaction.phase === "counter" ? "Kontra gotowa"
    : reaction.phase === "missed" ? "Okno uniku minęło" : "";
  const { kind } = reaction.config;
  const quip = reaction.phase === "missed" ? reaction.move.missed
    : reaction.phase === "counter" ? reaction.move.counter : undefined;
  return <>
    {kind === "hook" && <CraneCombatPilot warning={reaction.phase === "warning"} />}
    <div className="boss-reaction-cue" role="status" data-phase={reaction.phase} data-kind={kind}
      data-second-move={reaction.isSecondMove || undefined}>
      {kind === "hook" && reaction.phase === "warning" && <span className="boss-hook" aria-hidden="true" />}
      {text && <span>{text}</span>}
      {reaction.phase === "warning" && <ReactionTimer />}
      {quip && <small className="boss-reaction-quip">{quip}</small>}
    </div>
  </>;
}

export function ReactionTimer() {
  return <span className="boss-warning-timer" aria-hidden="true"
    style={{ "--warning-window": `${warningWindow}ms` } as CSSProperties} />;
}
