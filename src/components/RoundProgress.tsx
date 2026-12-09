import type { RoundState } from "@/game/useGameState";

export function RoundProgress({ points, target, isBoss }: RoundState & { isBoss: boolean }) {
  const progress = Math.min(points, target);

  return (
    <div
      className={`round-track ${isBoss ? "is-boss-round" : ""}`}
      role="progressbar"
      aria-label="Postęp rundy"
      aria-valuemin={0}
      aria-valuemax={target}
      aria-valuenow={progress}
      aria-valuetext={isBoss ? "Pokonaj bossa, aby wygrać rundę" : `${points} z ${target} punktów`}
    >
      <div className="round-track-fill" style={{ width: `${(progress / target) * 100}%` }} />
      <span className="round-track-label">
        {isBoss ? "💀 BOSS — wygraj rundę!" : `🎯 ${points} / ${target} pkt do bossa`}
      </span>
    </div>
  );
}
