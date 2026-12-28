import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { createInitialState } from "../game/useGameState";
import { ComboMeter } from "./ComboMeter";
import { EnemyHealth } from "./EnemyHealth";

describe("Czytelność walki w kampanii", () => {
  it.each([[4, "1 do +100%"], [5, "5 do +200%"], [14, "1 do +300%"], [15, "Maks."]] as const)(
    "pokazuje następny próg przy combo %i", (combo, text) => {
      const html = renderToStaticMarkup(<ComboMeter state={createInitialState()} combo={combo} />);
      expect(html).toContain(text);
    },
  );

  it("daje pierwszeństwo ciosowi kończącemu nad premią", () => {
    const state = { ...createInitialState(), mobIndex: 9, mobHp: 100, mobMaxHp: 1000 };
    const html = renderToStaticMarkup(<ComboMeter state={state} combo={9} />);
    expect(html).toContain("Cios kończący");
    expect(html).not.toContain("1 do +200%");
  });

  it.each([[101, "&gt;10%"], [100, "· 10%"], [1, "&lt;1%"]] as const)(
    "rozróżnia progi HP bossa przy %i/1000", (current, text) => {
      expect(renderToStaticMarkup(<EnemyHealth boss showPercent current={current} max={1000} />)).toContain(text);
    },
  );
});
