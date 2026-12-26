import type { CSSProperties } from "react";
import { exposureWindow, perfectWindow, dodgeRecovery, counterWindow, warningWindow } from "@/game/bossReaction";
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

export function BossReactionCue({ reaction, preview3D = false }: { reaction: Reaction; preview3D?: boolean }) {
  if (!reaction.config || !reaction.move) return null;
  const text = reaction.phase === "warning" ? reaction.move.warning
    : reaction.phase === "dodged" ? (reaction.perfect ? "Idealny unik!" : "Unik udany")
    : reaction.phase === "counter" ? (reaction.perfect ? "Idealna kontra +60%" : "Kontra +35%")
    : reaction.phase === "exposed" ? "Boss odsłonięty · ataki +25%"
    : reaction.phase === "missed" ? "Okno uniku minęło" : "";
  const { kind } = reaction.config;
  const quip = reaction.phase === "missed" ? reaction.move.missed
    : reaction.phase === "counter" ? reaction.move.counter : undefined;
  return <>
    {kind === "hook" && <CraneCombatPilot warningEndsAt={reaction.warningEndsAt} preview={preview3D} />}
    <div className="boss-reaction-cue" role="status" data-phase={reaction.phase} data-kind={kind}
      data-perfect={reaction.perfect || undefined} data-second-move={reaction.isSecondMove || undefined}>
      {kind === "hook" && reaction.phase === "warning" && <span className="boss-hook" aria-hidden="true" />}
      {text && (
        <span className="boss-reaction-message">
          {reaction.phase === "warning" && <strong>Unik</strong>}
          <span>{text}</span>
        </span>
      )}
      {reaction.phase === "warning" && <ReactionTimer />}
      {reaction.phase === "counter" && <ReactionTimer counter />}
      {reaction.phase === "exposed" && <ReactionTimer exposed />}
      {quip && <small className="boss-reaction-quip">{quip}</small>}
    </div>
  </>;
}

export function ReactionTimer({ counter = false, exposed = false }: { counter?: boolean; exposed?: boolean } = {}) {
  return <span className="boss-warning-timer" aria-hidden="true"
    style={{ "--perfect-zone": counter || exposed ? "0%" : `${100 * perfectWindow / warningWindow}%`, "--warning-window": `${exposed ? exposureWindow : counter ? counterWindow - dodgeRecovery : warningWindow}ms` } as CSSProperties} />;
}
