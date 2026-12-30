import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { exposureWindow, perfectWindow, dodgeRecovery, counterWindow, warningWindow } from "@/game/bossReaction";
import { Button } from "@/components/ui/button";
import { useAttackButton } from "@/hooks/useCombatInput";
import { useDodgeInput } from "@/hooks/useDodgeInput";
import type { useBossReaction } from "@/hooks/useBossReaction";
import { CraneCombatPilot } from "./CraneCombatPilot";
import "./boss-reaction.css";

type Reaction = ReturnType<typeof useBossReaction>;

export function BossDodge({ reaction }: { reaction: Reaction }) {
  return reaction.directional ? <DirectionalDodge reaction={reaction} /> : <TapDodge reaction={reaction} />;
}

function DirectionalDodge({ reaction }: { reaction: Reaction }) {
  const input = useDodgeInput(reaction.warningEndsAt, reaction.dodgeWithDirection);
  const target = reaction.phase === "warning" ? reaction.dodgeTarget : undefined;
  return (
    <Button {...input} type="button" variant="outline" aria-keyshortcuts="D ArrowLeft ArrowRight"
      aria-disabled={!target} data-ready={!!target} data-directional="true" data-dodge-target={target}
      title="Stuknij, aby wykonać unik. Przesuń zgodnie ze strzałką lub użyj klawisza strzałki, aby wzmocnić kontrę."
      className="boss-dodge min-h-11 min-w-11">
      Unik
      {target && <span className="dodge-arrow" aria-hidden="true">{target === "left" ? "←" : "→"}</span>}
    </Button>
  );
}

function TapDodge({ reaction }: { reaction: Reaction }) {
  const input = useAttackButton(reaction.dodge);
  return (
    <Button {...input} type="button" variant="outline" aria-keyshortcuts="D"
      aria-disabled={reaction.phase !== "warning"} data-ready={reaction.phase === "warning"}
      className="boss-dodge min-h-11 min-w-11">
      Unik
    </Button>
  );
}

export function BossReactionCue({ reaction, embeddedCrane = false }: { reaction: Reaction; embeddedCrane?: boolean }) {
  if (!reaction.config || !reaction.move) return null;
  const text = reaction.phase === "warning" ? reaction.move.warning
    : reaction.phase === "dodged" ? (reaction.perfect ? "Idealny unik!" : "Unik udany")
    : reaction.phase === "counter" ? (reaction.perfect
      ? reaction.directionBonus ? "Idealna kontra +70%" : "Idealna kontra +60%"
      : reaction.directionBonus ? "Kontra +45%" : "Kontra +35%")
    : reaction.phase === "exposed" ? "Boss odsłonięty · ataki +25%"
    : reaction.phase === "missed" ? "Okno uniku minęło" : "";
  const { kind } = reaction.config;
  const quip = reaction.phase === "missed" ? reaction.move.missed
    : reaction.phase === "counter" ? reaction.move.counter : undefined;
  return <>
    {kind === "hook" && !embeddedCrane && <CraneCombatPilot warningEndsAt={reaction.warningEndsAt} />}
    <div className="boss-reaction-cue" role="status" data-phase={reaction.phase} data-kind={kind}
      data-dodge-target={reaction.dodgeTarget} data-dodge-direction={reaction.dodgeDirection}
      data-direction-bonus={reaction.directionBonus || undefined}
      data-perfect={reaction.perfect || undefined} data-second-move={reaction.isSecondMove || undefined}>
      {kind === "hook" && <HookShadow warningEndsAt={reaction.warningEndsAt} counterEndsAt={reaction.counterEndsAt} />}
      {kind === "hook" && reaction.phase === "warning" && <span className="boss-hook" aria-hidden="true" />}
      {text && (
        <span className="boss-reaction-message">
          {reaction.phase === "warning" && <strong>Unik{reaction.dodgeTarget && (reaction.dodgeTarget === "left" ? " w lewo" : " w prawo")}</strong>}
          {reaction.directional && reaction.perfect && <span aria-hidden="true">★</span>}
          <span>{reaction.phase === "warning" && reaction.move.phaseNumber && `${reaction.move.phaseNumber}/3 · `}{text}</span>
        </span>
      )}
      {reaction.phase === "warning" && <ReactionTimer />}
      {reaction.phase === "counter" && <ReactionTimer counter />}
      {reaction.phase === "exposed" && <ReactionTimer exposed />}
      {quip && <small className="boss-reaction-quip">{quip}</small>}
    </div>
  </>;
}

function HookShadow({ warningEndsAt, counterEndsAt }: Pick<Reaction, "warningEndsAt" | "counterEndsAt">) {
  const shadow = useRef<HTMLSpanElement>(null);
  const deadline = warningEndsAt ?? counterEndsAt;
  const duration = warningEndsAt === null ? counterWindow - dodgeRecovery : warningWindow;

  useLayoutEffect(() => {
    if (deadline === null || !shadow.current) return;
    const remaining = Math.max(0, Math.min(duration, deadline - performance.now()));
    shadow.current.style.setProperty("--hook-window", `${duration}ms`);
    shadow.current.style.setProperty("--hook-delay", `${remaining - duration}ms`);
  }, [deadline, duration]);

  if (deadline === null) return null;
  return <span key={deadline} ref={shadow} className="boss-hook-shadow" aria-hidden="true" />;
}

export function ReactionTimer({ counter = false, exposed = false }: { counter?: boolean; exposed?: boolean } = {}) {
  return <span className="boss-warning-timer" aria-hidden="true"
    style={{ "--perfect-zone": counter || exposed ? "0%" : `${100 * perfectWindow / warningWindow}%`, "--warning-window": `${exposed ? exposureWindow : counter ? counterWindow - dodgeRecovery : warningWindow}ms` } as CSSProperties} />;
}
