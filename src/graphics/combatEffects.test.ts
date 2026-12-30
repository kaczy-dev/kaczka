import { describe, expect, it } from "vitest";
import type { Sprite, Texture } from "pixi.js";
import { combatEffectDuration, drawCombatEffects } from "./combatEffects";
import type { CombatVisualEvent } from "./scenes";

const textures = {
  halo: {} as Texture,
  ring: {} as Texture,
  leaf: {} as Texture,
  coin: {} as Texture,
};

function render(event: CombatVisualEvent, tier: number, age = .1) {
  const sprites = Array.from({ length: 30 }, () => ({
    visible: false,
    texture: textures.halo,
    position: { x: 0, y: 0, set(x: number, y: number) { this.x = x; this.y = y; } },
  }));
  drawCombatEffects(sprites as unknown as Sprite[], textures, {
    event, tier, age, width: 360, height: 480, centerX: .5, centerY: .5,
  });
  return sprites.filter(sprite => sprite.visible);
}

describe("directional combat effects", () => {
  it("sends counter sparks right and critical sparks left from the target", () => {
    const counter = render("counter", 2);
    const critical = render("critical", 2);
    expect(counter.every(sprite => sprite.position.x >= 180)).toBe(true);
    expect(critical.every(sprite => sprite.position.x <= 180)).toBe(true);
    expect(critical.filter(sprite => sprite.texture === textures.ring)).toHaveLength(1);
    expect(counter.some(sprite => sprite.texture === textures.ring)).toBe(false);
  });

  it("scales the particle count by quality and hides particles when the effect expires", () => {
    expect(render("critical", 2).length).toBeGreaterThan(render("critical", 0).length);
    expect(render("counter", 2, combatEffectDuration("counter"))).toHaveLength(0);
  });

  it.each(["guarded", "exposed"] as const)("keeps the %s ring visible at every quality level", event => {
    for (const [tier, count] of [[0, 9], [1, 9], [2, 13], [3, 13]]) {
      const sprites = render(event, tier);
      expect(sprites).toHaveLength(count);
      expect(sprites.filter(sprite => sprite.texture === textures.ring)).toHaveLength(1);
    }
  });
});
