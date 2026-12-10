import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { PASSPORT_REWARD, PASSPORT_ZONES } from "@/game/cityPassport";
import { ZONES, zoneTier } from "@/game/data";
import { EXPEDITION_MILESTONES } from "@/game/expedition";
import { lootUpgrade, type GameState } from "@/game/useGameState";

const REWARD_TOAST = "combat-reward";

export function CombatRewardFeedback({ state, onTravel }: { state: GameState; onTravel: (zoneId: number) => void }) {
  const previous = useRef(state);
  const pendingVictory = useRef<(() => void) | null>(null);
  const lootOpen = !!lootUpgrade(state, state.lastDrop);
  useEffect(() => () => {
    pendingVictory.current = null;
    toast.dismiss(REWARD_TOAST);
  }, [state.zoneId]);

  useEffect(() => {
    const before = previous.current;
    previous.current = state;
    if (before.lastSavedTs !== state.lastSavedTs || state.offlineSummary) return;

    const rounds = state.totals.roundsWon;
    const newStamp = state.cityStamps.length > before.cityStamps.length;
    const drop = state.lastDrop?.item.id !== before.lastDrop?.item.id ? state.lastDrop : null;
    const legendary = drop?.item.tier === "duck";
    const autoEquipImpact = drop?.autoEquipImpact;
    const equipMessage = autoEquipImpact
      ? `Założono ${drop.item.name} · ${autoEquipImpact.label} +${autoEquipImpact.delta}`
      : null;
    if (rounds > before.totals.roundsWon) {
      const progress = rounds - state.expedition.startRounds;
      const milestone = EXPEDITION_MILESTONES.find(stop => stop.rounds === progress);
      const completed = newStamp && state.cityStamps.length === PASSPORT_ZONES.length;
      const next = newStamp ? PASSPORT_ZONES.find(zone =>
        zone.id !== state.zoneId && zoneTier(zone) <= state.unlockedZone && !state.cityStamps.includes(zone.landmark)
      ) : undefined;
      const details = [
        newStamp && `Pieczątka · ${ZONES[state.zoneId].name}`,
        completed && `Paszport · +${PASSPORT_REWARD} złota`,
        milestone && `Wyprawa · +${milestone.gold} złota`,
        equipMessage ?? (drop && `${legendary ? "Legendarny łup" : "Łup"} · ${drop.item.name}`),
        next && `Kolejna pieczątka · ${next.name}`,
      ].filter(Boolean).join(" · ");
      const showVictory = () => toast.success(completed ? "Paszport Szczecina ukończony!" : "Runda wygrana!", {
        id: REWARD_TOAST,
        duration: next ? 14000 : completed ? 5000 : 2300,
        description: details || undefined,
        closeButton: !!next,
        action: next ? {
          label: "Walcz tam",
          onClick: () => onTravel(next.id),
        } : undefined,
      });
      if (lootOpen) pendingVictory.current = showVictory;
      else showVictory();
    } else if (equipMessage) {
      toast.success(equipMessage, { id: "combat-reward", duration: 2200 });
    } else if (legendary) {
      toast.success("Legendarny łup!", { id: "combat-reward", duration: 2200, description: drop.item.name });
    } else if (state.daily.day === before.daily.day &&
      state.daily.quests.some(quest => quest.claimed && before.daily.quests.some(old => old.id === quest.id && !old.claimed))) {
      toast.success("Nagroda za misję odebrana", { id: "combat-reward", duration: 1900 });
    }
  }, [state, onTravel, lootOpen]);

  useEffect(() => {
    if (lootOpen || state.offlineSummary) return;
    const showVictory = pendingVictory.current;
    pendingVictory.current = null;
    showVictory?.();
  }, [lootOpen, state.offlineSummary]);

  return null;
}
