import type { Sprite, Texture } from "pixi.js";
import type { CombatVisualEvent } from "./scenes";

const colors: Record<CombatVisualEvent, number> = {
  furia: 0xff6a24,
  fala: 0xffd24b,
  wir: 0x9feaff,
  critical: 0xffed87,
  victory: 0xffcc48,
  hit: 0xffefda,
  counter: 0xaaffdf,
  discover: 0xaaffed,
  guarded: 0x92d6ff,
  exposed: 0x9cffcf,
};

export function combatEffectDuration(event: CombatVisualEvent) {
  switch (event) {
    case "hit": return .2;
    case "counter": return .38;
    case "critical": return .42;
    case "furia": return .36;
    case "victory": return 1.1;
    default: return .7;
  }
}

export function drawCombatEffects(
  burst: readonly Sprite[],
  textures: { halo: Texture; ring: Texture; leaf: Texture; coin: Texture },
  frame: {
    event: CombatVisualEvent;
    age: number;
    tier: number;
    width: number;
    height: number;
    centerX: number;
    centerY: number;
  },
) {
  const { halo, ring, leaf, coin } = textures;
  const { event, age, tier, width: w, height: h, centerX, centerY } = frame;

  const impact = event === "hit" || event === "counter" || event === "critical";
  const counter = event === "counter";
  const critical = event === "critical";
  const progress = age / combatEffectDuration(event);
  const guarding = event === "guarded";
  const shield = guarding || event === "exposed";
  const shieldParticles = tier > 1 ? 12 : 8;
  const particleCount = impact ? (counter ? 7 + tier : critical ? 9 + tier : 5)
    : shield ? Math.min(shieldParticles + 1, 12 + 6 * tier) : 12 + 6 * tier;
  const size = Math.min(w, h);
  const originX = centerX * w;
  const originY = centerY * h;
  const fade = impact ? (1 - progress) ** 2 : 0;
  const travel = impact ? size * (.025 + .21 * (1 - fade)) : 0;
  const shieldAlpha = shield ? Math.sin(progress * Math.PI) : 0;
  burst.forEach((s, i) => {
    s.visible = progress < 1 && i < particleCount;
    if (!s.visible) return;
    if (impact) {
      const core = i === 0;
      const shockwave = critical && i === 1;
      const direction = counter ? -.62 : critical ? -2.52 : -.25;
      const angle = direction + ((i * 13) % 17 / 16 - .5) * 1.65;
      const radius = size * (.12 + progress * .24);
      s.texture = shockwave ? ring : core ? halo : leaf;
      s.tint = colors[event];
      s.alpha = fade * (shockwave ? .65 : core ? .8 : .9);
      s.width = shockwave ? radius * 2 : core ? size * (.13 + progress * .22) : 4;
      s.height = shockwave ? radius * 1.35 : core ? size * (counter ? .045 : .095) : 12 - 6 * progress;
      s.rotation = shockwave ? 0 : core ? direction : angle + Math.PI / 2;
      const distance = core || shockwave ? 0 : travel * (.65 + (i % 4) * .17);
      s.position.set(originX + Math.cos(angle) * distance,
        originY + Math.sin(angle) * distance);
      return;
    }
    if (shield) {
      const radius = size * (guarding ? .29 - .11 * progress : .16 + .26 * progress);
      const angle = i / shieldParticles * Math.PI * 2;
      const rim = i === shieldParticles;
      s.texture = rim ? ring : leaf;
      s.tint = colors[event];
      s.alpha = shieldAlpha * (rim ? .42 : .82);
      s.width = rim ? radius * 2 : 5;
      s.height = rim ? radius * 1.65 : 12;
      s.rotation = rim ? 0 : angle + Math.PI / 2;
      s.position.set(
        originX + (rim ? 0 : Math.cos(angle) * radius),
        originY + (rim ? 0 : Math.sin(angle) * radius * .82),
      );
      return;
    }
    if (event === "victory") {
      const distance = Math.min(w, h);
      const spread = ((i * 19) % 31) / 30 - 0.5;
      const lift = 0.64 + ((i * 13) % 17) / 32;
      s.texture = coin;
      s.tint = 0xffffff;
      s.alpha = Math.min(1, (1 - progress) / 0.27);
      s.width = (8 + i % 4) * Math.max(0.25, Math.abs(Math.cos(i + progress * 15)));
      s.height = 9 + i % 4;
      s.rotation = spread + progress;
      s.position.set(
        centerX * w + spread * progress * distance,
        centerY * h + (-lift * progress + 1.07 * progress * progress) * distance,
      );
      return;
    }
    if (event === "fala") {
      const distance = Math.min(w, h);
      const crest = i < 2;
      const age = Math.max(0, (progress - (i === 1 ? 0.19 : 0)) / (i === 1 ? 0.81 : 1));
      const radius = distance * (0.13 + 0.43 * age);
      const angle = i * 2.4;
      s.texture = crest ? ring : leaf;
      s.tint = i % 4 === 0 ? 0xfff0b3 : colors.fala;
      s.alpha = Math.sin(Math.PI * age) * (crest ? 0.73 : 0.88);
      s.width = crest ? radius * 2 : 5 + i % 3;
      s.height = crest ? radius * 0.8 : 9;
      s.rotation = crest ? 0 : angle + Math.PI / 2;
      s.position.set(
        centerX * w + (crest ? 0 : Math.cos(angle) * radius),
        centerY * h + distance * 0.1 + (crest ? 0 : Math.sin(angle) * radius * 0.4 - age * 10),
      );
      return;
    }
    const wave = event === "discover",
      spin = event === "wir",
      fire = event === "furia";
    const distance = Math.min(w, h);
    const a = i * 2.4 + (spin ? progress * 8 : 0);
    const r = (0.15 + progress * (fire ? 0.17 : spin ? 0.24 : 0.5)) * distance;
    s.texture = wave && i === 0 ? ring : fire ? halo : leaf;
    s.tint = colors[event];
    s.alpha = (1 - progress) * (fire ? 0.72 : 0.92);
    s.width = wave && i === 0 ? r * 2 : fire ? 9 + i % 4 : 6;
    s.height = wave && i === 0 ? r * 1.5 : fire ? 17 + i % 5 : 11;
    s.rotation = wave && i === 0 ? 0 : a + progress * 3;
    const dx = Math.cos(a) * r,
      dy = Math.sin(a) * r;
    s.position.set(
      w * centerX + (wave && !i ? 0 : dx),
      h * centerY +
        (wave && !i
          ? 0
          : spin
            ? dy * 0.24 + distance * (0.22 - progress * 0.16)
            : fire
              ? dy * 0.53 - progress * distance * 0.16
              : dy),
    );
  });
}
