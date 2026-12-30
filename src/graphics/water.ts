import { Container, Graphics, Sprite, type Texture } from "pixi.js";
import type { Landmark } from "./scenes";

type Point = readonly [number, number];
// Quay lights and their reflection origins in the 640 px panorama.
const quayLights = [
  { x: 379, y: 318, waterY: 375, tint: 0xff45b9 },
  { x: 435, y: 324, waterY: 354, tint: 0x38ffed },
  { x: 465, y: 314, waterY: 346, tint: 0xff83cb },
  { x: 507, y: 308, waterY: 330, tint: 0xffdc98 },
];
type Surface = { shore: readonly Point[]; tint: number; speed: number; pavement?: true; swells?: true };

// Water and pavement traced on the original panoramas.
const surfaces: Partial<Record<Landmark, Surface>> = {
  "waly-chrobrego": {
    shore: [
      [0, 0.68],
      [1, 0.67],
      [1, 1],
      [0, 1],
    ],
    tint: 0xffdb9c,
    speed: 0.55,
  },
  "park-kasprowicza": {
    shore: [
      [0.21, 0.71],
      [0.35, 0.59],
      [0.65, 0.61],
      [1, 0.65],
      [1, 1],
      [0.55, 1],
      [0.43, 0.9],
      [0.33, 0.8],
    ],
    tint: 0xc3e6ba,
    speed: 0.34,
  },
  szmaragdowe: {
    shore: [
      [0.17, 0.54],
      [0.35, 0.515],
      [0.66, 0.512],
      [0.82, 0.54],
      [1, 0.54],
      [1, 0.75],
      [0.86, 0.83],
      [0.76, 0.91],
      [0.59, 0.89],
      [0.43, 0.81],
      [0.32, 0.73],
      [0.21, 0.65],
    ],
    tint: 0x9dffda,
    speed: 0.27,
    swells: true,
  },
  lasztownia: {
    shore: [
      [0.936, 0.71],
      [1, 0.71],
      [1, 1],
      [0.32, 1],
      [0.59, 0.876],
      [0.79, 0.773],
    ],
    tint: 0xffa0e3,
    speed: 0.45,
  },
  lucznicza: {
    shore: [
      [0.05, 0.99],
      [0.42, 0.8],
      [0.66, 0.73],
      [0.81, 0.69],
      [0.7, 1],
    ],
    tint: 0xffdfae,
    speed: 0.86,
    pavement: true,
  },
};

function spanAt(polygon: readonly Point[], y: number, width: number) {
  let left = Infinity;
  let right = -Infinity;
  polygon.forEach(([x1, y1], index) => {
    const [x2, y2] = polygon[(index + 1) % polygon.length];
    if (y1 > y === y2 > y) return;
    const x = x1 + ((x2 - x1) * (y - y1)) / (y2 - y1);
    left = Math.min(left, x);
    right = Math.max(right, x);
  });
  left = Math.max(0, left);
  right = Math.min(width, right);
  return right - left > 4 ? ([left, right] as const) : undefined;
}

export function createWaterRipples(stage: Container, ringTexture: Texture, lightTexture: Texture) {
  const layer = new Container();
  const mask = new Graphics();
  const surfaceLight = new Container();
  layer.addChild(surfaceLight, mask);
  stage.addChild(layer);
  surfaceLight.mask = mask;
  const createSprites = (texture: Texture, count: number) =>
    Array.from({ length: count }, () => {
      const sprite = new Sprite(texture);
      sprite.anchor.set(0.5);
      surfaceLight.addChild(sprite);
      return sprite;
    });
  const highlights = createSprites(lightTexture, 18);
  const rings = createSprites(ringTexture, 9);
  const reflections = new Container();
  const lamps = new Container();
  surfaceLight.addChild(reflections);
  layer.addChild(lamps);
  const dockLights = quayLights.map(light => {
    const glow = new Sprite(lightTexture);
    glow.anchor.set(0.5);
    glow.tint = light.tint;
    lamps.addChild(glow);
    const bands = Array.from({ length: 10 }, () => {
      const band = new Sprite(lightTexture);
      band.anchor.set(0.5);
      band.tint = light.tint;
      reflections.addChild(band);
      return band;
    });
    return { light, glow, bands, start: 0, length: 0 };
  });

  let scene: Landmark | undefined;
  let surface: Surface | undefined;
  let rows: Array<{ y: number; left: number; right: number }> = [];
  let highlightPositions: Array<{ depth: number; x: number; y: number }> = [];
  let disturbance: { time: number; x: number } | undefined;

  function resize(host: HTMLElement, landmark: Landmark, width: number, height: number) {
    if (landmark !== scene) disturbance = undefined;
    scene = landmark;
    surface = surfaces[landmark];
    layer.visible = false;
    rows = [];
    highlightPositions = [];
    if (!surface) return;

    const styles = getComputedStyle(host);
    const cover = Math.max(width / 1280, height / 853);
    const imageWidth = 1280 * cover;
    const imageHeight = 853 * cover;
    const left = ((width - imageWidth) * parseFloat(styles.getPropertyValue("--panorama-x"))) / 100;
    const top =
      ((height - imageHeight) * parseFloat(styles.getPropertyValue("--panorama-y"))) / 100;
    // Match the panorama enlargement used to give parallax room at the edges.
    const scale = 1.02;
    const project = (point: number, center: number) => center + (point - center) * scale;
    lamps.visible = reflections.visible = landmark === "lasztownia";
    if (lamps.visible) {
      for (const dock of dockLights) {
        const { x, y, waterY } = dock.light;
        dock.glow.position.set(project(left + imageWidth * x / 640, width / 2),
          project(top + imageHeight * y / 427, height / 2));
        dock.glow.width = dock.glow.height = imageWidth * 0.065;
        dock.start = project(top + imageHeight * waterY / 427, height / 2);
        dock.length = height - dock.start;
      }
    }
    const polygon = surface.shore.map(
      ([x, y]): Point => [
        project(left + imageWidth * x, width / 2),
        project(top + imageHeight * y, height / 2),
      ],
    );

    const first = Math.max(3, Math.min(...polygon.map((point) => point[1])));
    const last = Math.min(height - 3, Math.max(...polygon.map((point) => point[1])));
    if (last <= first) return;
    for (let index = 0; index < 24; index++) {
      const y = first + ((index + 0.5) / 24) * (last - first);
      const span = spanAt(polygon, y, width);
      if (span) rows.push({ y, left: span[0], right: span[1] });
    }
    if (rows.length) {
      highlightPositions = highlights.map((_, index) => {
        const depth = ((index + 0.5) * 0.618) % 1;
        const row = rows[Math.floor(depth * (rows.length - 1))];
        const x = row.left + (row.right - row.left) * ((index * 0.41 + 0.13) % 1);
        return { depth, x, y: row.y };
      });
    }

    mask.clear().poly(polygon.flat()).fill(0xffffff);
    layer.visible = rows.length > 0;
  }

  function disturb(time: number, targetX: number) {
    if (rows.length) disturbance = { time, x: targetX };
  }

  function draw(time: number, tier: number, wind: number, drift: number, night: boolean) {
    if (!surface) return false;
    if (!rows.length) return true;
    layer.x = drift;
    const { tint, speed, pavement, swells } = surface;
    if (lamps.visible) {
      const age = time - (disturbance?.time ?? -10);
      const glowAlpha = (night ? 0.48 : 0.26) + Math.max(0, 1 - age * 1.4) * 0.32;
      const count = tier > 1 ? 10 : 5;
      for (const { glow, bands, start, length } of dockLights) {
        glow.alpha = glowAlpha;
        const bandHeight = Math.max(2, length / count * 0.83);
        const glowWidth = glow.width;
        const glowX = glow.x;
        const lightPhase = time * 2.8 + glowX * 0.04;
        bands.forEach((band, index) => {
          band.visible = index < count && length > 0;
          if (!band.visible) return;
          const depth = (index + 0.5) / count;
          const phase = lightPhase - depth * 14;
          const crest = Math.sin(phase);
          const flash = Math.max(0, 1 - Math.abs(age - depth * 0.65) * 5);
          band.position.set(glowX + crest * (1 + depth * 4), start + depth * length);
          band.width = glowWidth * (0.32 + depth * 0.6 + crest * 0.16);
          band.height = bandHeight;
          band.alpha = (0.32 + crest * 0.14 + flash * 0.45) * (1 - depth * 0.45);
        });
      }
    }
    const rowAt = (depth: number) => rows[Math.floor(depth * (rows.length - 1))];
    highlights.forEach((sprite, index) => {
      sprite.visible = index < 6 + tier * 4;
      if (!sprite.visible) return;
      const { depth, x, y } = highlightPositions[index];
      const phase = time * (speed + depth) + index * 2.4;
      // Neighboring highlights rise together as the breeze crosses the lake.
      const swell = swells ? Math.sin(time * 1.15 - depth * 8 + x / 62) : 0;
      const crest = Math.cos(phase);
      sprite.position.set(x + Math.sin(phase * 2) * (3 + 5 * depth), y + crest * 2 + swell * depth * 4);
      sprite.width = (pavement ? 4 + 8 * depth : 10 + 22 * depth) * (0.8 + 0.2 * crest);
      sprite.height = pavement ? 2 + depth * 4 : 1.5 + depth * 2.2;
      sprite.alpha = (0.13 + 0.15 * Math.max(0, Math.sin(phase * 3))) * (1 + swell * 0.3) * (night ? 1.15 : 1);
      sprite.tint = index % 4 === 0 ? 0xf0faff : tint;
    });

    rings.forEach((sprite, index) => {
      const impact = index >= 6;
      const age = impact
        ? (time - (disturbance?.time ?? -10) - (index - 6) * 0.13) / 1.2
        : (time * speed + index * 0.381) % 1;
      sprite.visible = age >= 0 && age < 1 && (impact || index < 2 + tier * 2);
      if (!sprite.visible) return;
      const depth = impact ? 0.52 : (index * 0.618 + 0.21) % 1;
      const row = rowAt(depth);
      const x =
        impact && disturbance
          ? Math.max(row.left, Math.min(row.right, disturbance.x - drift))
          : row.left + (row.right - row.left) * ((index * 0.37 + 0.15) % 1);
      const diameter = impact ? 105 : pavement ? 12 + depth * 18 : 21 + depth * 32;
      sprite.width = 3 + age * diameter;
      sprite.height = sprite.width * (0.12 + depth * 0.14);
      sprite.alpha = Math.sin(Math.PI * age) * (impact ? 0.57 : 0.22);
      sprite.tint = impact ? 0xffe6a3 : tint;
      sprite.position.set(x + wind * age * 5, row.y);
    });
    return true;
  }

  function clearDisturbance() {
    disturbance = undefined;
  }

  return { resize, disturb, draw, clearDisturbance };
}
