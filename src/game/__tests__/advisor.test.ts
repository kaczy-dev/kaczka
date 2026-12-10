import { describe, expect, it } from "vitest";
import { coachAdvice, strategySteps } from "../advisor";
import { generateItem, upgradeCost } from "../data";
import { suggestShotCaption } from "../gallery";
import { createInitialState } from "../useGameState";

describe("lokalny trener, strateg i galeria", () => {
  it("rozdziela wszystkie punkty i wybiera posiadany sprzęt", () => {
    const item = generateItem(0, "weapon", "rare");
    const advice = coachAdvice({ ...createInitialState(), unspentPoints: 5, inventory: [item] }, "mixed");
    expect(advice[0]).toContain("Siła +3, zręczność +2");
    expect(advice[1]).toContain(item.name);
  });

  it("wylicza rzeczywisty koszt sprzętu i pokazuje trzy kroki strategii", () => {
    const item = { ...generateItem(0, "weapon", "rare"), baseStat: 20 };
    const price = upgradeCost(item);
    const state = { ...createInitialState(), equipped: { weapon: item }, gold: price - 2 };
    expect(coachAdvice(state, "active")[1]).toContain("jeszcze 2 złota");
    expect(strategySteps(state, "gold")).toHaveLength(3);
    expect(strategySteps(state, "rank")[1]).toContain("1000 pkt");
  });

  it("używa strefy zapisanej przy dodaniu zrzutu i obsługuje starszy album", () => {
    const metadata = { level: 12, ts: new Date(2026, 11, 9, 12).getTime() };
    expect(suggestShotCaption({ ...metadata, zoneId: 2 })).toContain("Łucznicza");
    expect(suggestShotCaption(metadata)).toContain("Kaczygang");
  });
});
