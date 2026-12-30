import { Button } from "@/components/ui/button";
import { equipmentImpact, lootUpgrade, type GameState } from "@/game/useGameState";
import { SKILL_BY_ID } from "@/game/skills";

export function FirstRoundHint({
  state,
  onEquip,
}: {
  state: GameState;
  onEquip: (itemId: string) => void;
}) {
  const roundsWon = state.totals.roundsWon;
  if (roundsWon > 1 || lootUpgrade(state, state.lastDrop)) return null;
  if (roundsWon === 1 && Object.values(state.equipped).some(Boolean)) return null;

  const improvement = state.inventory.find(item => equipmentImpact(state, item).delta > 0);

  if (improvement) {
    const { label, before, after } = equipmentImpact(state, improvement);
    return (
      <section aria-label="Sprzęt do założenia" className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-md border border-primary/40 bg-background/85 px-2 py-1.5 text-xs">
        <p className="min-w-0 flex-1 basis-32">
          <strong className="block">{improvement.name}</strong>
          <span className="tabular-nums">{label} {before} → <b className="text-primary">{after}</b></span>
        </p>
        <Button
          size="sm"
          variant="outline"
          className="min-h-[44px] shrink-0"
          aria-label={`Załóż ${improvement.name}`}
          onClick={() => onEquip(improvement.id)}
        >
          Załóż
        </Button>
      </section>
    );
  }

  if (roundsWon > 0 || state.totals.kills === 0 || state.totals.skillCasts > 0) return null;

  return (
    <p className="mb-2 rounded-md border border-primary/40 bg-background/85 px-2 py-1.5 text-xs">
      Użyj <strong>{SKILL_BY_ID.furia.name}</strong> i atakuj. Przez{" "}
      {SKILL_BY_ID.furia.durationMs / 1000} s zadasz większe obrażenia.
    </p>
  );
}
