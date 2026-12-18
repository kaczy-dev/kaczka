import { Button } from "@/components/ui/button";
import { useAttackButton } from "@/hooks/useCombatInput";
import type { useBossReaction } from "@/hooks/useBossReaction";
import { CraneCombatPilot } from "./CraneCombatPilot";
import "./boss-reaction.css";

type Reaction = ReturnType<typeof useBossReaction>;

export function BossDodge({ reaction }: { reaction: Reaction }) {
  const input = useAttackButton(reaction.dodge);
  if (!reaction.config) return null;
  return (
    <Button {...input} type="button" variant="outline" aria-keyshortcuts="D"
      aria-disabled={reaction.phase !== "warning"} data-ready={reaction.phase === "warning"}
      className="boss-dodge min-h-11 min-w-11">
      Unik
    </Button>
  );
}

export function BossReactionCue({ reaction }: { reaction: Reaction }) {
  if (!reaction.config) return null;
  const text = reaction.phase === "warning" ? reaction.config.warning
    : reaction.phase === "dodged" ? "Unik udany"
    : reaction.phase === "counter" ? "Kontra gotowa"
    : reaction.phase === "missed" ? "Okno uniku minęło" : "";
  const kind = reaction.config.warning === "Nadciąga hak" ? "hook" : "ticket";
  const quip = reaction.phase === "missed"
    ? (kind === "hook" ? "Hak poszedł po bułki." : "Bilet został w drugiej czapce.")
    : reaction.phase === "counter"
      ? (kind === "hook" ? "Proszę nie stukać w kabinę!" : "To nie był przystanek na żądanie!")
      : undefined;
  return <>
    {kind === "hook" && <CraneCombatPilot warning={reaction.phase === "warning"} />}
    <div className="boss-reaction-cue" role="status" data-phase={reaction.phase} data-kind={kind}>
      {kind === "hook" && reaction.phase === "warning" && <span className="boss-hook" aria-hidden="true" />}
      {text}
      {quip && <small className="boss-reaction-quip">{quip}</small>}
    </div>
  </>;
}
