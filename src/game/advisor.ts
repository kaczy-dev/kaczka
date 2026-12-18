import { MAX_UPGRADE, ZONES, xpForLevel, upgradeCost, type Item } from "./data";
import { EXPEDITION_MILESTONES } from "./expedition";
import { PRESTIGE_MIN_LEVEL, canPrestige, prestigeMultiplier, prestigePointsFor } from "./prestige";
import { SKILL_BY_ID, goldenWaveWindow } from "./skills";
import { autoDps, clickDamage, equipmentImpact, type GameState } from "./useGameState";

export type PlayStyle = "active" | "mixed" | "idle";
export type StrategyGoal = "boss" | "level" | "gold" | "legendary" | "prestige" | "rank" | "idle";

function pointsAdvice(state: GameState, style: PlayStyle) {
  const points = state.unspentPoints;
  const strength = style === "active" ? points : style === "idle" ? 0 : Math.ceil(points / 2);
  return points === 0
    ? `Po następnym awansie wybierz ${style === "idle" ? "zręczność dla auto-DPS" : "siłę dla mocniejszych ataków"}.`
    : `Rozdaj ${points} pkt. Siła +${strength}, zręczność +${points - strength}.`;
}

function equipmentAdvice(state: GameState, style: PlayStyle) {
  let owned: (ReturnType<typeof equipmentImpact> & { item: Item }) | undefined;
  let bestScore = 0;
  for (const item of state.inventory) {
    const impact = equipmentImpact(state, item);
    const preferred = style === "active" && item.slot === "weapon" || style === "idle" && item.slot !== "weapon";
    const score = impact.delta * (preferred ? 2 : 1);
    if (score > bestScore) {
      owned = { ...impact, item };
      bestScore = score;
    }
  }
  if (owned) return `Załóż ${owned.item.name}. ${owned.label} ${owned.before} → ${owned.after}.`;

  const upgrades = Object.values(state.equipped)
    .filter((item): item is Item => !!item && item.level < MAX_UPGRADE)
    .map(item => ({ item, cost: upgradeCost(item), ...equipmentImpact(state, { ...item, level: item.level + 1 }) }))
    .filter(impact => impact.delta > 0)
    .sort((a, b) => b.delta / b.cost - a.delta / a.cost);
  const affordable = upgrades.find(upgrade => upgrade.cost <= state.gold);
  if (affordable) {
    return `Ulepsz ${affordable.item.name} za ${affordable.cost} złota. ${affordable.label} ${affordable.before} → ${affordable.after}.`;
  }
  const next = upgrades[0];
  return next
    ? `Zbierz jeszcze ${Math.ceil(next.cost - state.gold)} złota na ulepszenie ${next.item.name}.`
    : "Pokonaj bossa i porównaj jego łup ze swoim sprzętem.";
}

function bossAdvice(state: GameState) {
  const window = state.level >= SKILL_BY_ID.fala.unlockLevel ? goldenWaveWindow(state) : null;
  if (!window) return "Zachowaj Furię Dzioba na bossa. Po aktywacji masz 5 sekund na wzmocnione ataki.";
  if (window.timing === "active") {
    const fury = window.furyBonus > 0 ? ` Furia daje tu dodatkowe ${window.furyBonus}% obrażeń kliku.` : "";
    return `Boss jest odsłonięty. Jeśli Złota Fala jest gotowa, teraz zada 16× bazowych obrażeń kliku.${fury}`;
  }
  if (window.timing === "passed") return "Okno podatności minęło. Złota Fala zada teraz standardowe 8× bazowych obrażeń kliku.";
  return `Zachowaj Złotą Falę. Premia będzie dostępna ${window.condition}.`;
}

function rebirthAdvice(state: GameState) {
  if (!canPrestige(state.level)) return `Odrodzenie od poziomu ${PRESTIGE_MIN_LEVEL}. Brakuje ${PRESTIGE_MIN_LEVEL - state.level} poziomów.`;
  const gain = prestigePointsFor(state.level);
  const before = prestigeMultiplier(state.prestige);
  const after = prestigeMultiplier({ ...state.prestige, points: state.prestige.points + gain });
  return `Odrodzenie da +${gain} pkt prestiżu i zmieni stały mnożnik z ×${before.toFixed(2)} na ×${after.toFixed(2)}. Poziom, złoto i sprzęt zaczną od nowa.`;
}

export function coachAdvice(state: GameState, style: PlayStyle): string[] {
  return [
    pointsAdvice(state, style), equipmentAdvice(state, style), bossAdvice(state), rebirthAdvice(state),
  ];
}

export function strategySteps(state: GameState, goal: StrategyGoal): string[] {
  const rounds = state.totals.roundsWon - state.expedition.startRounds;
  const milestone = EXPEDITION_MILESTONES.find(stop => stop.rounds > rounds);
  const nextRound = `Wygraj następną rundę w strefie ${ZONES[state.zoneId].name}. Twój atak zadaje bazowo ${clickDamage(state)} obrażeń.`;
  const weeklyGoal = milestone
    ? `Wygraj jeszcze ${milestone.rounds - rounds} rund do nagrody wyprawy · +${milestone.gold} złota.`
    : "Wyprawa tygodniowa ukończona. Wróć po kolejne progi w poniedziałek.";
  const gear = equipmentAdvice(state, goal === "idle" ? "idle" : "mixed");
  switch (goal) {
    case "boss": return [gear, bossAdvice(state), weeklyGoal];
    case "level": return [pointsAdvice(state, "mixed"), `Zdobądź jeszcze ${Math.max(0, xpForLevel(state.level) - state.xp)} XP do poziomu ${state.level + 1}.`, nextRound];
    case "gold": return [`Masz ${Math.floor(state.gold)} złota. ${gear}`, nextRound, weeklyGoal];
    case "legendary": return [gear, "Pokonaj bossa, żeby dostać gwarantowany przedmiot z szansą na legendarny łup.", "Porównaj łupy po trzech wygranych rundach."];
    case "prestige": return [rebirthAdvice(state), gear, nextRound];
    case "rank": return ["Otwórz Arenę rankingową i zaloguj się.", "Zdobądź 1000 pkt w rundzie rankingowej.", "Pokonaj bossa, aby serwer zapisał zwycięstwo."];
    case "idle": return [pointsAdvice(state, "idle"), `Twój bazowy auto-DPS to ${autoDps(state)}. ${gear}`, "Po powrocie sprawdź podsumowanie offline i załóż najlepszy zdobyty sprzęt."];
  }
}
