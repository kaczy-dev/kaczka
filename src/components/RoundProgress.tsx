import { memo } from "react";
import { Info } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ROUND_POINTS_ELITE_BONUS, ROUND_POINTS_PER_MOB, type GameState, type RoundState } from "@/game/useGameState";
import { bossAffix, GILDED_BOSS_AFFIX, ZONES, type AffixId, type Zone } from "@/game/data";
import { ROUND_MARKS, roundPhase, roundVictoryLine } from "@/game/roundPresentation";
import { cityCombatEvent, cityEventEnd, cityEventStart, cityFuryBonus } from "@/game/cityCombatEvents";

interface Props extends RoundState {
  isBoss: boolean;
  round: number;
  landmark?: Zone["landmark"];
  mobAffix: AffixId | null;
  history: GameState["roundHistory"];
}

const formatNumber = new Intl.NumberFormat("pl-PL");

export const RoundProgress = memo(function RoundProgress({ points, target, isBoss, round, landmark, mobAffix, history }: Props) {
  const progress = Math.min(points, target);
  const percent = isBoss ? 100 : (progress / target) * 100;
  const phase = roundPhase(percent, isBoss, landmark);
  const localEvent = isBoss ? null : cityCombatEvent(landmark, round, points, target);
  const cityEvent = localEvent?.timing === "active" ? localEvent.name : null;
  const gilded = (isBoss ? mobAffix : bossAffix(round - 1)) === GILDED_BOSS_AFFIX.id;
  const gildedPreview = !isBoss && gilded;
  const gildedBonus = `+${Math.round((GILDED_BOSS_AFFIX.hpMul - 1) * 100)}% HP · ×${GILDED_BOSS_AFFIX.goldMul} złota`;
  const remaining = target - progress;
  const bossName = gilded ? "Pozłacany boss" : "Walka z bossem";
  const firstRoundGuide = round === 1 && !isBoss && remaining > 0;
  const firstBoss = round === 1 && isBoss;
  const roundNote = firstRoundGuide ? `Zwykły wróg +${ROUND_POINTS_PER_MOB} pkt`
    : firstBoss ? "Sprzęt za wygraną"
    : cityEvent ? `Furia +${cityFuryBonus}%` : `Runda ${round} · ${phase}`;

  return (
    <Popover>
      <div className="relative flow-root min-w-0">
        <div
          className={`round-track ${isBoss ? "is-boss-round" : ""}`}
          data-gilded={gilded || undefined}
          data-city-event={cityEvent || undefined}
          role="progressbar"
          aria-label={`Postęp rundy ${round}`}
          aria-valuemin={0}
          aria-valuemax={target}
          aria-valuenow={isBoss ? target : progress}
          aria-valuetext={isBoss
            ? `${bossName}. Pokonaj bossa, aby wygrać rundę.${firstBoss ? " Boss zawsze zostawia sprzęt." : ""}`
            : `${progress} z ${target} punktów. ${firstRoundGuide ? `Pokonaj przeciwnika, aby zdobyć ${ROUND_POINTS_PER_MOB} punktów lub więcej.` : phase}${cityEvent ? `. ${cityEvent}. Furia daje dodatkowe ${cityFuryBonus}% obrażeń kliku.` : ""}${gildedPreview ? `. Nadchodzi pozłacany boss. ${GILDED_BOSS_AFFIX.desc}` : ""}`}
        >
          <div className="round-track-fill" style={{ width: `${percent}%` }} />
          <span className="round-track-label">
            <span>{isBoss ? `${gilded ? "🪙" : "💀"} ${bossName}` : `${progress} / ${target} pkt do bossa`}</span>
            <span className={cityEvent ? "round-track-note round-track-city-event" : firstRoundGuide || firstBoss ? "round-track-note round-track-first-guide" : "round-track-note"}>{roundNote}</span>
            {gildedPreview && <span className="round-track-note round-track-gilded-note">🪙 Pozłacany boss · {gildedBonus}</span>}
          </span>
          {ROUND_MARKS.map(mark => (
            <span key={mark} aria-hidden="true" className="round-track-mark" data-reached={percent >= mark} style={{ left: `${mark}%` }} />
          ))}
        </div>
        <PopoverTrigger
          type="button"
          className="absolute inset-0 flex w-full items-center justify-end rounded-full pe-1.5 text-muted-foreground focus-visible:outline-2 focus-visible:outline-primary"
          aria-label="Szczegóły rundy"
        >
          <Info size={14} aria-hidden />
        </PopoverTrigger>
      </div>
      <PopoverContent
        aria-label="Szczegóły rundy"
        side="bottom"
        sideOffset={6}
        collisionPadding={8}
        tabIndex={0}
        className="max-h-[var(--radix-popover-content-available-height)] max-w-[calc(100vw-1rem)] space-y-3 overflow-y-auto overscroll-contain text-sm"
      >
        <div className="space-y-1">
          <h3 className="font-display text-base text-primary">Runda {round}</h3>
          <p>
            {isBoss ? "Pokonaj bossa, żeby zakończyć rundę."
              : remaining > 0 ? `Do bossa brakuje ${formatNumber.format(remaining)} pkt.`
              : "Pokonaj obecnego przeciwnika, żeby pojawił się boss."}
          </p>
          {!isBoss && (
            <p className="text-muted-foreground">
              Za zwykłego przeciwnika {ROUND_POINTS_PER_MOB} pkt. Za przeciwnika z odznaką {ROUND_POINTS_PER_MOB + ROUND_POINTS_ELITE_BONUS} pkt.
            </p>
          )}
          {round === 1 && <p className="text-muted-foreground">Po pokonaniu bossa dostaniesz sprzęt.</p>}
          {localEvent && localEvent.timing !== "passed" && (
            <p><strong>{localEvent.name}</strong> · Furia Dzioba daje dodatkowe {cityFuryBonus}% obrażeń kliku
              {localEvent.timing === "active"
                ? ` do ${cityEventEnd}% postępu rundy.`
                : ` w przedziale od ${cityEventStart}% do ${cityEventEnd}% postępu rundy.`}
            </p>
          )}
        </div>
        {history.length > 0 && (
          <section aria-label="Ostatnie rundy" className="space-y-2 border-t pt-2">
            <h4 className="font-semibold">Ostatnie rundy</h4>
            <ol className="space-y-2">
              {history.map(reward => (
                <li key={reward.round} className="space-y-0.5 rounded-md border p-2 text-xs">
                  <h5 className="font-semibold">Nagroda za rundę {reward.round}</h5>
                  <p className="text-muted-foreground">{ZONES[reward.zoneId].name}</p>
                  {!!reward.perfectGold && <p>★ 3 kontry · w tym {reward.perfectGold} złota premii</p>}
                  <p>{reward.gilded ? "Pozłacany boss" : "Boss"} · +{formatNumber.format(reward.gold)} złota · +{formatNumber.format(reward.xp)} XP</p>
                  {reward.expeditionGold > 0 && <p>Wyprawa · +{formatNumber.format(reward.expeditionGold)} złota</p>}
                  {reward.passportGold > 0 && <p>Paszport · +{formatNumber.format(reward.passportGold)} złota</p>}
                  <p className="italic text-muted-foreground">{roundVictoryLine(ZONES[reward.zoneId].landmark)}</p>
                </li>
              ))}
            </ol>
          </section>
        )}
      </PopoverContent>
    </Popover>
  );
});
