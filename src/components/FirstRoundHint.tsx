import { Button } from "@/components/ui/button";
import { lootUpgrade, type GameState } from "@/game/useGameState";
import { itemStat } from "@/game/data";
import { SKILL_BY_ID } from "@/game/skills";

export function FirstRoundHint({
  state,
  onEquip,
}: {
  state: GameState;
  onEquip: (itemId: string) => void;
}) {
  if (state.totals.roundsWon > 0 || lootUpgrade(state, state.lastDrop)) return null;

  const improvement = state.inventory.find((item) => {
    const equipped = state.equipped[item.slot];
    return itemStat(item) > (equipped ? itemStat(equipped) : 0);
  });

  if (improvement) {
    const effect =
      improvement.slot === "weapon" ? "obrażenia od kliknięcia" : "obrażenia automatyczne";
    return (
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-md border border-primary/40 bg-background/85 px-2 py-1.5 text-xs">
        <p className="min-w-0 flex-1 basis-32">
          <strong>{improvement.name}</strong> zwiększa {effect}.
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
      </div>
    );
  }

  if (state.totals.kills === 0 || state.totals.skillCasts > 0) return null;

  return (
    <p className="mb-2 rounded-md border border-primary/40 bg-background/85 px-2 py-1.5 text-xs">
      Użyj <strong>{SKILL_BY_ID.furia.name}</strong> i atakuj. Przez{" "}
      {SKILL_BY_ID.furia.durationMs / 1000} s zadasz większe obrażenia.
    </p>
  );
}
