import { useMobileCombat } from "@/hooks/use-mobile";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Compass, Trophy, X } from "lucide-react";
import { DropReveal, type DropProps } from "./DropReveal";
import { shouldReduceMotion } from "@/lib/reducedMotion";
import { toast } from "sonner";
import { paths } from "@/game/campaignMastery";
import { firstVictoryDestination, nextPassportZone, PASSPORT_ZONES } from "@/game/cityPassport";
import { expeditionRoundsLabel, nextExpeditionMilestone } from "@/game/expedition";
import { ZONES, zoneTier } from "@/game/data";
import { equipmentImpact, lootUpgrade, type GameState } from "@/game/useGameState";

const REWARD_TOAST = "combat-reward";
const pubVictoryLines = [
  "Pan Zbyszek: Widziałem gorsze starcia o ostatniego pasztecika.",
  "Barman: Runda dla zwycięzcy. Bramkarzowi proszę podać serwetkę.",
  "Para z Manhattanu: To my poprosimy jeszcze jeden bilet na dogrywkę.",
];

function pubVictoryLine(reward: GameState["roundHistory"][number]) {
  if (ZONES[reward.zoneId]?.landmark !== "pub-klatka-43") return;
  return pubVictoryLines[(reward.round - 1) % pubVictoryLines.length];
}

function revealRoundResult(card: HTMLElement, openLoot: boolean) {
  const equip = openLoot ? card.querySelector<HTMLButtonElement>("[data-equip-loot]") : null;
  const target = equip ?? card;
  target.scrollIntoView({ block: "center", behavior: shouldReduceMotion() ? "instant" : "smooth" });
  target.focus({ preventScroll: true });
}

function RoundResultShortcut({ card, hasLoot }: {
  card: HTMLElement;
  hasLoot: boolean;
}) {
  const shortcutRef = useRef<HTMLButtonElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const shortcut = shortcutRef.current;
    if (!shortcut) return;
    const nav = document.querySelector(".mobile-bottom-nav");
    const combat = card.closest(".arena-diorama, .battle-card");
    const controls = Array.from(combat?.querySelectorAll(".combat-actions, .battle-attack, .skill-bar, .combat-level-notice") ?? []);
    let frame = 0;
    function measure() {
      frame = 0;
      if (!shortcut) return;
      const bounds = shortcut.getBoundingClientRect();
      const visibleBottom = nav?.getBoundingClientRect().top ?? innerHeight;
      const overlapsControls = controls.some(control => {
        const rect = control.getBoundingClientRect();
        return rect.bottom > bounds.top - 4 && rect.top < bounds.bottom + 4 &&
          rect.right > bounds.left && rect.left < bounds.right;
      });
      setVisible(card.getBoundingClientRect().top >= visibleBottom &&
        bounds.bottom <= visibleBottom && !overlapsControls);
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    const observer = new ResizeObserver(schedule);
    for (const element of [card, shortcut, ...controls]) observer.observe(element);
    if (nav) observer.observe(nav);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [card]);

  return createPortal(
    <button ref={shortcutRef} className="round-result-shortcut" data-visible={visible} type="button"
      tabIndex={visible ? 0 : -1} onClick={() => revealRoundResult(card, hasLoot)}>
      <Trophy size={17} aria-hidden />
      {hasLoot ? "Otwórz łup z rundy" : "Zobacz wynik rundy"}
      <ChevronDown size={16} aria-hidden />
    </button>,
    document.body,
  );
}

interface Victory {
  reward: GameState["roundHistory"][number];
  newStamp: boolean;
  next?: (typeof ZONES)[number];
  itemId?: string;
  message: string | null;
  postcard?: string;
}

type Props = Omit<DropProps, "drop" | "showEquipToast"> & {
  onTravel: (zoneId: number) => void;
  onCharacter?: () => void;
};

export function CombatRewardFeedback({ state, onTravel, onCharacter, ...actions }: Props) {
  const [victory, setVictory] = useState<Victory | null>(null);
  const [resultCard, setResultCard] = useState<HTMLElement | null>(null);
  const previous = useRef(state);
  const pendingVictory = useRef<(() => void) | null>(null);
  const mobile = useMobileCombat();
  const lootOpen = !mobile && !!lootUpgrade(state, state.lastDrop);
  useEffect(() => () => {
    pendingVictory.current = null;
    toast.dismiss(REWARD_TOAST);
  }, [state.zoneId]);

  useLayoutEffect(() => {
    const before = previous.current;
    previous.current = state;
    if (before.lastSavedTs !== state.lastSavedTs || state.offlineSummary || before.zoneId !== state.zoneId) {
      setVictory(null);
      pendingVictory.current = null;
      return;
    }

    const path = before.campaignPath;
    if (onCharacter && path && before.mastery !== state.mastery &&
      (before.mastery?.[path] ?? 0) < paths[path].goal && state.mastery?.[path] === paths[path].goal) {
      toast.success(`Nowy tytuł · ${paths[path].title}`, { id: "campaign-mastery", duration: 2800 });
    }
    const newStamp = state.cityStamps.length > before.cityStamps.length;
    const drop = state.lastDrop?.item.id !== before.lastDrop?.item.id ? state.lastDrop : null;
    if (drop || state.totals.roundsWon < before.totals.roundsWon) setVictory(null);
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
      const newPostcard = state.expeditionPostcards.find(postcard => !before.expeditionPostcards.includes(postcard));
      const postcard = PASSPORT_ZONES.find(zone => zone.landmark === newPostcard)?.name;
      if (mobile) {
        const message = equipMessage ?? (drop && !lootUpgrade(state, drop) ? "Łup · " + drop.item.name : null);
        setVictory({ reward, newStamp, next, itemId: drop?.item.id, message, postcard });
        return;
      }
      const pubComment = pubVictoryLine(reward);
      const details = [
        newStamp && `Pieczątka · ${ZONES[reward.zoneId].name}`,
        completed && `Paszport · +${reward.passportGold} złota`,
        reward.expeditionGold > 0 && `Wyprawa · +${reward.expeditionGold} złota`,
        postcard && `Nowa pocztówka · ${postcard}`,
        equipMessage ?? (drop && `${legendary ? "Legendarny łup" : "Łup"} · ${drop.item.name}`),
        next && `Kolejna pieczątka · ${next.name}`,
      ].filter(Boolean).join(" · ");
      const showVictory = () => toast.success(completed ? "Paszport Szczecina ukończony!" : "Runda wygrana!", {
        id: REWARD_TOAST,
        duration: next ? 14000 : completed ? 5000 : 3500,
        description: (
          <div>
            <div className="font-semibold tabular-nums">
              {reward.gilded && "Pozłacany boss · "}+{reward.gold.toLocaleString("pl-PL")} złota · +{reward.xp.toLocaleString("pl-PL")} XP
            </div>
            {!!reward.perfectGold && <div>Perfekcyjne zwycięstwo · w tym {reward.perfectGold} złota za 3 kontry</div>}
            {details && <div>{details}</div>}
            {pubComment && <p className="mt-1 text-muted-foreground">{pubComment}</p>}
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
  }, [state, onTravel, onCharacter, lootOpen, mobile]);

  useEffect(() => {
    if (lootOpen || state.offlineSummary) return;
    const showVictory = pendingVictory.current;
    pendingVictory.current = null;
    showVictory?.();
  }, [lootOpen, state.offlineSummary]);

  const drop = state.offlineSummary ? null : state.lastDrop;
  const firstGoal = firstVictoryDestination(state.totals.roundsWon, state.cityStamps, state.unlockedZone);
  if (!mobile || !victory) {
    return (
      <>
        <DropReveal state={state} drop={drop} {...actions} />
        {firstGoal && !state.offlineSummary && (
          <section aria-label="Następny cel" className="first-victory-goal">
            <div className="min-w-0">
              <span>Następna pieczątka</span>
              <strong>{firstGoal.name}</strong>
              {firstGoal.id === state.zoneId && <p>Pokonaj bossa w tej strefie.</p>}
            </div>
            {firstGoal.id !== state.zoneId && (
              <button type="button" className="first-victory-travel" onClick={() => onTravel(firstGoal.id)}>
                Walcz tam
              </button>
            )}
          </section>
        )}
      </>
    );
  }
  const { reward, newStamp, next, message, postcard } = victory;
  const expedition = nextExpeditionMilestone(state.expedition, state.totals.roundsWon);
  const showExpedition = reward.expeditionGold > 0 || (expedition && (newStamp || expedition.remaining === 1));
  const total = reward.gold + reward.expeditionGold + reward.passportGold;
  const pubComment = pubVictoryLine(reward);
  const upgrade = drop?.item.id === victory.itemId ? lootUpgrade(state, drop) : null;
  function dismiss() {
    setVictory(null);
    if (upgrade) actions.onClose();
    const attack = actions.attackButtonRef.current;
    attack?.scrollIntoView({ block: "nearest", behavior: "instant" });
    attack?.focus({ preventScroll: true });
  }
  return (
    <section key={reward.round} ref={setResultCard} className="round-result" aria-label="Wynik rundy" tabIndex={-1}
      onKeyDown={event => {
        if (event.key !== "Escape" || event.defaultPrevented) return;
        event.preventDefault();
        event.stopPropagation();
        dismiss();
      }}>
      {resultCard && <RoundResultShortcut card={resultCard} hasLoot={!!upgrade} />}
      <div role="status">
        <strong><Trophy size={17} aria-hidden /> Runda {reward.round} wygrana</strong>
        <b>+{total.toLocaleString("pl-PL")} złota · +{reward.xp.toLocaleString("pl-PL")} XP</b>
        {!!reward.perfectGold && <p className="perfect-bounty">★ Trzy kontry · w tym +{reward.perfectGold} złota</p>}
        {reward.passportGold > 0 && <p>Paszport ukończony · w tym {reward.passportGold} złota</p>}
        {newStamp && <p>Pieczątka · {ZONES[reward.zoneId].name}</p>}
        {message && <p>{message}</p>}
      </div>
      {showExpedition && (
        <div className="round-expedition" data-earned={reward.expeditionGold > 0 || undefined}>
          <Compass size={21} aria-hidden />
          <div>
            <strong>{reward.expeditionGold > 0
              ? `${expedition ? "Wyprawa" : "Szlak ukończony"} · doliczono ${reward.expeditionGold} złota`
              : "Cel wyprawy"}</strong>
            {postcard && <p>Nowa pocztówka · {postcard}</p>}
            {!reward.expeditionGold && expedition && (
              <p>Jeszcze {expeditionRoundsLabel(expedition.remaining)} · +{expedition.goal.gold} złota. Liczy się wygrana w dowolnej strefie.</p>
            )}
          </div>
        </div>
      )}
      {pubComment && <p className="rounded-md border border-border px-2 py-1 text-xs text-muted-foreground">{pubComment}</p>}
      {upgrade && (
        <button type="button" className="result-loot" onClick={() => {
          if (resultCard) revealRoundResult(resultCard, true);
        }}>
          Łup <ChevronDown size={16} aria-hidden />
        </button>
      )}
      <button className="result-close" onClick={dismiss} aria-label="Zamknij wynik"><X size={18} /></button>
      {onCharacter && (
        <button type="button" className="result-travel" aria-controls="game-panels" onClick={() => {
          setVictory(null);
          onCharacter();
        }}>
          <span>Postać · poziom {state.level}</span>
          <span className="result-travel-action">{state.unspentPoints ? "Rozdaj punkty" : "Wybierz cel"}</span>
        </button>
      )}
      {upgrade && (
        <DropReveal {...actions} state={state} drop={upgrade} showEquipToast={false}
          onEquip={id => {
            const { label, delta } = equipmentImpact(state, upgrade.item);
            actions.onEquip(id);
            setVictory({ ...victory, message: `Założono ${upgrade.item.name} · ${label} +${delta}` });
          }}
        />
      )}
      {next && (
        <button className="result-travel" onClick={() => { dismiss(); onTravel(next.id); }}>
          <span className="result-travel-destination">
            <small>Następna pieczątka</small>
            <span>{next.name}</span>
          </span>
          <span className="result-travel-action">Walcz tam</span>
        </button>
      )}
    </section>
  );
}
