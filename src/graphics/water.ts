import { Sprite, type Container, type Texture } from "pixi.js";
import type { Landmark } from "./scenes";

// Coordinates in the landscape before the responsive cover crop.
const surfaces: Partial<Record<Landmark, readonly [number, number, number, number]>> = {
  "waly-chrobrego": [0.05, 0.72, 0.95, 0.96],
  "park-kasprowicza": [0.4, 0.65, 0.91, 0.86],
  szmaragdowe: [0.26, 0.53, 0.89, 0.77],
  lasztownia: [0.65, 0.85, 0.97, 0.97],
};

export function createWaterRipples(stage: Container, texture: Texture) {
  const rings = Array.from({ length: 9 }, () => {
    const ring = new Sprite(texture);
    ring.anchor.set(0.5);
    ring.visible = false;
    stage.addChild(ring);
    return ring;
  });
  let bounds: readonly [number, number, number, number] | undefined;
  let scene: Landmark | undefined;
  let disturbance: { time: number; xRatio: number } | undefined;

  function resize(host: HTMLElement, landmark: Landmark, width: number, height: number) {
    if (landmark !== scene) disturbance = undefined;
    scene = landmark;
    const surface = surfaces[landmark];
    if (!surface) {
      bounds = undefined;
      return;
    }
    const styles = getComputedStyle(host);
    const scale = Math.max(width / 1280, height / 853);
    const imageWidth = 1280 * scale;
    const imageHeight = 853 * scale;
    const left = ((width - imageWidth) * parseFloat(styles.getPropertyValue("--panorama-x"))) / 100;
    const top =
      ((height - imageHeight) * parseFloat(styles.getPropertyValue("--panorama-y"))) / 100;
    const xMin = Math.max(12, left + imageWidth * surface[0]);
    const yMin = Math.max(0, top + imageHeight * surface[1]);
    const xMax = Math.min(width - 12, left + imageWidth * surface[2]);
    const yMax = Math.min(height - 6, top + imageHeight * surface[3]);
    bounds = xMax > xMin && yMax > yMin ? [xMin, yMin, xMax, yMax] : undefined;
  }

  function disturb(time: number, targetX: number) {
    if (!bounds) return;
    const [left, , right] = bounds;
    disturbance = { time, xRatio: Math.max(0, Math.min(1, (targetX - left) / (right - left))) };
  }

  function draw(time: number, tier: number, wind: number) {
    rings.forEach((ring, index) => {
      const impact = index >= 6;
      ring.visible = false;
      if (!bounds || (!impact && index >= 2 + tier * 2)) return;
      const [left, top, right, bottom] = bounds;
      const age = impact
        ? (time - (disturbance?.time ?? -10) - (index - 6) * 0.14) / 1.15
        : (time * 0.46 + index * 0.381) % 1;
      if (age < 0 || age >= 1) return;
      const depth = impact ? 0.28 : (index * 0.618 + 0.21) % 1;
      const x =
        left +
        (right - left) * (impact && disturbance ? disturbance.xRatio : (index * 0.37 + 0.15) % 1);
      const y = top + (bottom - top) * depth;
      ring.visible = true;
      ring.width = 3 + age * (impact ? 105 : 29 + depth * 32);
      ring.height = Math.min(ring.width * (0.12 + depth * 0.14), Math.max(1, (y - top) * 2));
      ring.alpha = Math.sin(Math.PI * age) * (impact ? 0.5 : 0.25);
      ring.tint = 0xcdf6ff;
      ring.position.set(x + wind * age * 5, y);
    });
  }

  return { resize, disturb, draw };
}
