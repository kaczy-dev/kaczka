import type { Sprite, Texture } from "pixi.js";
import type { SceneDefinition } from "./scenes";

export function drawWeather(
  motes: readonly Sprite[],
  textures: { bird: Texture; ring: Texture; halo: Texture; leaf: Texture },
  scene: SceneDefinition,
  frame: {
    width: number;
    height: number;
    tier: number;
    time: number;
    intensity: number;
    wind: number;
    offset: number;
    night: boolean;
    discoveryLift: number;
  },
  ambientOpacity: (sprite: Sprite) => number,
) {
  const { bird, ring, halo, leaf } = textures;
  const { width: w, height: h, time: t, tier, intensity, wind, offset, night, discoveryLift } = frame;
  const rain = scene.weather === "rain",
    birds = scene.foreground === "birds",
    falling = scene.foreground === "leaves";
  const visibleCount = rain ? (12 + 16 * tier) * (0.55 + 0.45 * intensity) : birds ? 4 : 5 + tier * 4;
  const rainRotation = 0.13 + wind * 0.12;
  const windTravel = wind * 26;
  const drift = offset * 22;
  motes.forEach((s, i) => {
    const flight = birds && i < 4;
    s.visible = flight || i < visibleCount;
    if (!s.visible) return;
    const speed = 0.7 + (i % 6) * 0.1,
      phase = i * 2.39 + t * speed;
    if (flight) {
      s.rotation = 0;
      s.texture = bird;
      s.tint = night ? 0xcbd8db : 0x223044;
      s.alpha = 0.72;
      s.width = 10 + i * 2;
      s.height = 7 + 5 * Math.sin(phase * 4);
      s.position.set(
        w * ((t * 0.045 + i * 0.055) % 1),
        h * (0.18 + i * 0.033) +
          Math.sin(phase) * 5 -
          discoveryLift,
      );
    } else if (rain) {
      const f = (t * speed * 1.42 + i * 0.377) % 1;
      const splash = f > 0.89;
      const width = splash ? (f - 0.89) * 150 : 1.7;
      s.texture = splash ? ring : halo;
      s.tint = 0xd4edff;
      s.alpha = splash ? (1 - f) * 3 : 0.34;
      s.width = width;
      s.height = splash ? width * 0.25 : 15 + speed * 7;
      s.rotation = splash ? 0 : rainRotation;
      s.position.set(
        w * ((i * 0.613 + 1 - f * 0.09) % 1),
        h * ((splash ? 0.89 : f) + 0.09 * ((i * 0.31) % 1)),
      );
    } else {
      const sway = Math.sin(phase);
      const width = falling ? 6 + 3 * sway : 5 + (i % 6);
      s.texture = falling ? leaf : halo;
      s.tint = falling ? 0xffbe55 : scene.light;
      s.alpha = 0.48 + 0.26 * sway;
      s.width = width;
      s.height = falling ? 10 : width;
      s.rotation = phase;
      const progress = (t * 0.065 * speed + i * 0.739) % 1;
      s.position.set(
        w * ((i * 0.618) % 1) + 18 * sway + windTravel * progress - drift,
        h * (falling ? progress : 1 - progress),
      );
    }
    s.alpha *= ambientOpacity(s);
  });
}
