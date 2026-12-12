import { useMobileCombat } from "@/hooks/use-mobile";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { nextPassportZone } from "@/game/cityPassport";
import { ZONES, zoneTier } from "@/game/data";
import { lootUpgrade, type GameState } from "@/game/useGameState";

const REWARD_TOAST = "combat-reward";

export function CombatRewardFeedback({ state, onTravel }: { state: GameState; onTravel: (zoneId: number) => void }) {
  const previous = useRef(state);
  const pendingVictory = useRef<(() => void) | null>(null);
  const mobile = useMobileCombat();
  const lootOpen = !mobile && !!lootUpgrade(state, state.lastDrop);
  useEffect(() => () => {
    pendingVictory.current = null;
    toast.dismiss(REWARD_TOAST);
  }, [state.zoneId]);

  useEffect(() => {
    const before = previous.current;
    previous.current = state;
    if (before.lastSavedTs !== state.lastSavedTs || state.offlineSummary) return;

    const newStamp = state.cityStamps.length > before.cityStamps.length;
    const drop = state.lastDrop?.item.id !== before.lastDrop?.item.id ? state.lastDrop : null;
    const legendary = drop?.item.tier === "duck";
    const autoEquipImpact = drop?.autoEquipImpact;
    const equipMessage = autoEquipImpact
      ? `Założono ${drop.item.name} · ${autoEquipImpact.label} +${autoEquipImpact.delta}`
      : null;
    const reward = state.roundHistory[0];
    if (reward && state.lastRoundRewardIsLive && state.totals.roundsWon > before.totals.roundsWon) {
      const completed = reward.passportGold > 0;
      const missing = newStamp ? nextPassportZone(state.cityStamps) : undefined;
      const next = missing && zoneTier(missing) <= state.unlockedZone ? missing : undefined;
      const details = [
        newStamp && `Pieczątka · ${ZONES[reward.zoneId].name}`,
        completed && `Paszport · +${reward.passportGold} złota`,
        reward.expeditionGold > 0 && `Wyprawa · +${reward.expeditionGold} złota`,
        equipMessage ?? (drop && `${legendary ? "Legendarny łup" : "Łup"} · ${drop.item.name}`),
        next && `Kolejna pieczątka · ${next.name}`,
      ].filter(Boolean).join(" · ");
      const showVictory = () => toast.success(completed ? "Paszport Szczecina ukończony!" : "Runda wygrana!", {
        id: REWARD_TOAST,
        duration: next ? (mobile ? 6500 : 14000) : completed ? 5000 : 3500,
        description: (
          <div>
            <div className="font-semibold tabular-nums">
              {reward.gilded && "Pozłacany boss · "}+{reward.gold.toLocaleString("pl-PL")} złota · +{reward.xp.toLocaleString("pl-PL")} XP
            </div>
            {!mobile && details && <div>{details}</div>}
            {mobile && (
              <div>{[
                reward.expeditionGold > 0 && `Wyprawa +${reward.expeditionGold} 🪙`,
                completed && `Paszport +${reward.passportGold} 🪙`,
                equipMessage,
                newStamp && (next ? `📍 ${next.name}` : "Nowa pieczątka"),
              ].filter(Boolean).join(" · ")}</div>
            )}
          </div>
        ),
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
  }, [state, onTravel, lootOpen, mobile]);

  useEffect(() => {
    if (lootOpen || state.offlineSummary) return;
    const showVictory = pendingVictory.current;
    pendingVictory.current = null;
    showVictory?.();
  }, [lootOpen, state.offlineSummary]);

  return null;
}
