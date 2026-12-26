import { Container, Graphics, Sprite, type Texture } from "pixi.js";
import type { Landmark } from "./scenes";

type Point = readonly [number, number];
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
      [0.99, 0.73],
      [1, 0.74],
      [1, 1],
      [0.34, 1],
      [0.57, 0.935],
      [0.77, 0.87],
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

  let scene: Landmark | undefined;
  let surface: Surface | undefined;
  let rows: Array<{ y: number; left: number; right: number }> = [];
  let disturbance: { time: number; x: number } | undefined;

  function resize(host: HTMLElement, landmark: Landmark, width: number, height: number) {
    if (landmark !== scene) disturbance = undefined;
    scene = landmark;
    surface = surfaces[landmark];
    layer.visible = false;
    rows = [];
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
    const rowAt = (depth: number) => rows[Math.floor(depth * (rows.length - 1))];
    highlights.forEach((sprite, index) => {
      sprite.visible = index < 6 + tier * 4;
      if (!sprite.visible) return;
      const depth = ((index + 0.5) * 0.618) % 1;
      const row = rowAt(depth);
      const phase = time * (speed + depth) + index * 2.4;
      const x = row.left + (row.right - row.left) * ((index * 0.41 + 0.13) % 1);
      // Neighboring highlights rise together as the breeze crosses the lake.
      const swell = swells ? Math.sin(time * 1.15 - depth * 8 + x / 62) : 0;
      sprite.position.set(x + Math.sin(phase * 2) * (3 + 5 * depth), row.y + Math.cos(phase) * 2 + swell * depth * 4);
      sprite.width = (pavement ? 4 + 8 * depth : 10 + 22 * depth) * (0.8 + 0.2 * Math.cos(phase));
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
