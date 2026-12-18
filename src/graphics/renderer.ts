import {
  Container,
  Sprite,
  Texture,
  WebGLRenderer,
  autoDetectRenderer,
  Filter,
  GlProgram,
  defaultFilterVert,
} from "pixi.js";
import {
  scenes,
  weatherAt,
  qualityStep,
  type Landmark,
  type GraphicsQuality,
  type GraphicsRenderer,
  type CombatVisualEvent,
} from "./scenes";
import { createWaterRipples } from "./water";

function makeTexture(shape: "halo" | "ring" | "bird" | "leaf" | "coin") {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const p = c.getContext("2d")!;
  p.fillStyle = p.strokeStyle = "#fff";
  if (shape === "halo") {
    const gradient = p.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, "#fff");
    gradient.addColorStop(0.33, "#ffffff65");
    gradient.addColorStop(1, "#ffffff00");
    p.fillStyle = gradient;
    p.fillRect(0, 0, 64, 64);
  } else if (shape === "ring") {
    p.lineWidth = 3;
    p.beginPath();
    p.arc(32, 32, 29, 0, 2 * Math.PI);
    p.stroke();
  } else if (shape === "bird") {
    p.fill(new Path2D("M0 10 Q22 9 32 35 Q42 9 64 10 Q43 17 32 54 Q21 17 0 10"));
  } else if (shape === "coin") {
    p.fillStyle = "#b17828";
    p.beginPath();
    p.arc(32, 32, 27, 0, Math.PI * 2);
    p.fill();
    p.fillStyle = "#fff2ac";
    p.beginPath();
    p.arc(30, 29, 22, 0, Math.PI * 2);
    p.fill();
    p.strokeStyle = "#bb8b41";
    p.lineWidth = 3;
    p.beginPath();
    p.arc(30, 29, 15, 0, Math.PI * 2);
    p.stroke();
  } else p.fill(new Path2D("M2 62 Q0 4 62 2 Q60 60 2 62"));
  return Texture.from(c);
}
const colors: Record<CombatVisualEvent, number> = {
  furia: 0xff6a24,
  fala: 0xffd24b,
  wir: 0x9feaff,
  critical: 0xffed87,
  victory: 0xffcc48,
  hit: 0xffefda,
  discover: 0xaaffed,
  guarded: 0x92d6ff,
  exposed: 0x9cffcf,
};
export async function createRenderer(
  host: HTMLElement,
  quality: GraphicsQuality,
  signal: AbortSignal,
): Promise<GraphicsRenderer | undefined> {
  const canvas = document.createElement("canvas");
  const pauseSignal = document.createElement("span");
  pauseSignal.className = "city-graphics-pause-signal";
  const options = { canvas, backgroundAlpha: 0, antialias: false, width: 1, height: 1 };
  async function webGL() {
    const gl = new WebGLRenderer();
    await gl.init({ ...options, powerPreference: "low-power" });
    return gl;
  }
  const experimental =
    quality === "ultra" && new URLSearchParams(location.search).get("gpu") === "webgpu";
  const gpu = experimental
    ? await autoDetectRenderer({ ...options, preference: ["webgpu", "webgl"] }).catch(webGL)
    : await webGL();
  canvas.dataset.backend = gpu instanceof WebGLRenderer ? "webgl" : "webgpu";
  if (signal.aborted) {
    gpu.destroy();
    return;
  }
  const stage = new Container();
  const halo = makeTexture("halo"),
    bird = makeTexture("bird"),
    leaf = makeTexture("leaf"),
    ring = makeTexture("ring"),
    coin = makeTexture("coin");
  const sprite = (tex: Texture) => {
    const s = new Sprite(tex);
    s.anchor.set(0.5);
    stage.addChild(s);
    return s;
  };
  const sun = sprite(halo);
  sun.blendMode = "add";
  const lightFilter =
    quality === "ultra" && gpu instanceof WebGLRenderer
      ? new Filter({
          glProgram: GlProgram.from({
            preferredFragmentPrecision: "highp",
            vertex: defaultFilterVert,
            fragment: `
    in vec2 vTextureCoord;
    out vec4 finalColor;
    uniform sampler2D uTexture;
    uniform vec4 uInputSize;
    uniform vec4 uOutputFrame;
    uniform float uTime;
    void main() {
      vec2 p = vTextureCoord*uInputSize.xy/uOutputFrame.zw - 0.5;
      float angle=atan(p.y,p.x);
      float shafts=0.76+0.14*sin(23.0*angle+0.3*uTime)+0.1*sin(41.0*angle-0.18*uTime);
      finalColor=texture(uTexture,vTextureCoord)*mix(1.0,shafts,smoothstep(0.03,0.2,length(p)));
    }`,
          }),
          resources: { lightUniforms: { uTime: { value: 0, type: "f32" } } },
        })
      : undefined;
  if (lightFilter) sun.filters = [lightFilter];
  const glints = Array.from({ length: 24 }, () => sprite(halo));
  const waterRipples = createWaterRipples(stage, ring, halo);
  const motes = Array.from({ length: 64 }, () => sprite(halo));
  const burst = Array.from({ length: 32 }, () => sprite(leaf));
  let tier = { auto: 2, low: 0, standard: 1, high: 2, ultra: 3 }[quality];
  let w = 1,
    h = 1,
    raf = 0,
    prev = 0,
    clock = 0,
    count = 0,
    total = 0,
    lastFrame = 0;
  let centerX = 0.5,
    centerY = 0.5;
  let currentLandmark: Landmark | undefined;
  let visible = false;
  let running = false;
  let destroyed = false;
  let event: CombatVisualEvent = "hit",
    since = -10,
    offset = 0,
    aim = 0,
    bossFocus = 0;
  function resize() {
    w = Math.max(host.clientWidth, 1);
    h = Math.max(host.clientHeight, 1);
    gpu.resize(w, h, Math.min(devicePixelRatio, [1, 1, 1.5, 2][tier]));
    waterRipples.resize(host, host.dataset.panorama as Landmark, w, h);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && entry.intersectionRatio > 0;
    syncRendering();
  });
  // Follow the same pause signal as CSS without watching every combat DOM update.
  const modal = new ResizeObserver(syncRendering);
  const point = (e: PointerEvent) => {
    aim = (e.clientX - host.getBoundingClientRect().left) / w - 0.5;
  };
  const parent = host.parentElement!;
  parent.addEventListener("pointermove", point);
  parent.addEventListener("pointerdown", point);
  function emit(next: CombatVisualEvent) {
    if (!running || destroyed) return;
    if (next === "hit" && event !== "hit" && clock - since < 0.55) return;
    const target = parent.querySelector(".combat-target-art")?.getBoundingClientRect();
    if (target) {
      const frame = host.getBoundingClientRect();
      centerX = (target.left + target.width / 2 - frame.left) / w;
      centerY = (target.top + target.height / 2 - frame.top) / h;
    }
    canvas.dataset.effect = next;
    if (next === "fala" || next === "victory" || next === "discover") {
      waterRipples.disturb(clock, centerX * w);
    }
    event = next;
    since = clock;
  }

  // Keep moving highlights away from the center of the boss composition.
  function ambientOpacity(sprite: Sprite) {
    const horizontal = Math.abs(sprite.x / w - 0.5) / 0.42;
    const vertical = Math.abs(sprite.y / h - 0.54) / 0.38;
    const distance = Math.min(1, horizontal * horizontal + vertical * vertical);
    return 1 - bossFocus * (1 - distance) * 0.72;
  }

  function draw(now: number) {
    const dt = prev ? now - prev : 17;
    const cadence = lastFrame ? now - lastFrame : 17;
    lastFrame = now;
    if (quality === "auto") {
      total += cadence;
      if (++count >= 120) {
        const next = qualityStep(tier, total / count);
        if (next !== tier) {
          tier = next;
          resize();
        }
        count = total = 0;
      }
    }
    if (prev && dt < 1000 / (tier ? 60 : 30) - 1) {
      raf = requestAnimationFrame(draw);
      return;
    }
    prev = now;
    clock += Math.min(50, dt) / 1000;
    if (canvas.dataset.tier !== String(tier)) canvas.dataset.tier = String(tier);
    if (lightFilter) lightFilter.resources.lightUniforms.uniforms.uTime = clock;
    const id = host.dataset.panorama as Landmark,
      scene = scenes[id];
    if (id !== currentLandmark) {
      currentLandmark = id;
      waterRipples.resize(host, id, w, h);
    }
    const { intensity, storm, wind } = weatherAt(id, Date.now());
    const t = clock,
      age = t - since;
    const focusTarget = host.hasAttribute("data-boss-scene") ? 1 : 0;
    bossFocus += (focusTarget - bossFocus) * Math.min(1, dt / 160);
    const desiredOffset = aim * (1 - 0.75 * bossFocus);
    if (Math.abs(desiredOffset - offset) > 0.001) {
      offset += (desiredOffset - offset) * 0.06;
      host.style.setProperty("--drift", offset * 5 + "px");
    }

    const [x, y] = scene.source;
    const night = host.dataset.light === "night";
    const waterfront = waterRipples.draw(clock, tier, wind, offset * 5, night);
    sun.position.set(w * x - offset * 10, h * y);
    sun.width = w * (night ? 0.36 : 0.75);
    sun.height = h * (night ? 0.48 : 1.2);
    sun.tint = scene.light;
    sun.alpha =
      0.24 +
      0.055 * Math.sin(t * 1.6) +
      (storm ? 0.14 * Math.pow(Math.max(0, Math.sin(t * 0.43)), 32) * (1 - bossFocus * 0.75) : 0) +
      (event === "discover" ? 0.35 * Math.max(0, 1 - age) : 0);
    const water = scene.water;
    glints.forEach((s, i) => {
      s.visible = !waterfront && i < 6 + tier * 6;
      if (!s.visible) return;
      const a = t * (0.65 + (i % 4) * 0.14) + i * 21;
      s.tint = i % 3 ? scene.light : 0xfff9e3;
      s.alpha = (0.28 + 0.26 * Math.sin(a)) * (water ? 1 : 0.6);
      s.width = water ? 12 + (i % 7) * 4 : 5 + (i % 4) * 3;
      s.height = water ? 2.5 : s.width;
      s.position.set(
        w * ((i * 0.618) % 1) + 6 * Math.sin(a) - offset * 12,
        h * (water ? water + (1 - water) * ((i * 0.43) % 1) : 0.16 + 0.67 * ((i * 0.71) % 1)) +
          3 * Math.cos(a),
      );
      s.alpha *= ambientOpacity(s);
    });
    const rain = scene.weather === "rain",
      birds = scene.foreground === "birds";
    motes.forEach((s, i) => {
      const flight = birds && i < 4;
      s.visible =
        flight ||
        i < (rain ? (12 + 16 * tier) * (0.55 + 0.45 * intensity) : birds ? 4 : 5 + tier * 4);
      if (!s.visible) return;
      const speed = 0.7 + (i % 6) * 0.1,
        phase = i * 2.39 + t * speed;
      s.rotation = 0;
      if (flight) {
        s.texture = bird;
        s.tint = night ? 0xcbd8db : 0x223044;
        s.alpha = 0.72;
        s.width = 10 + i * 2;
        s.height = 7 + 5 * Math.sin(phase * 4);
        s.position.set(
          w * ((t * 0.045 + i * 0.055) % 1),
          h * (0.18 + i * 0.033) +
            Math.sin(phase) * 5 -
            (event === "discover" ? Math.max(0, 1 - age) * 30 : 0),
        );
      } else if (rain) {
        const f = (t * speed * 1.42 + i * 0.377) % 1;
        const splash = f > 0.89;
        s.texture = splash ? ring : halo;
        s.tint = 0xd4edff;
        s.alpha = splash ? (1 - f) * 3 : 0.34;
        s.width = splash ? (f - 0.89) * 150 : 1.7;
        s.height = splash ? s.width * 0.25 : 15 + speed * 7;
        s.rotation = splash ? 0 : 0.13 + wind * 0.12;
        s.position.set(
          w * ((i * 0.613 + 1 - f * 0.09) % 1),
          h * ((splash ? 0.89 : f) + 0.09 * ((i * 0.31) % 1)),
        );
      } else {
        const falling = scene.foreground === "leaves";
        s.texture = falling ? leaf : halo;
        s.tint = falling ? 0xffbe55 : scene.light;
        s.alpha = 0.48 + 0.26 * Math.sin(phase);
        s.width = falling ? 6 + 3 * Math.sin(phase) : 5 + (i % 6);
        s.height = falling ? 10 : s.width;
        s.rotation = phase;
        const progress = (t * 0.065 * speed + i * 0.739) % 1;
        s.position.set(
          w * ((i * 0.618) % 1) + 18 * Math.sin(phase) + wind * progress * 26 - offset * 22,
          h * (falling ? progress : 1 - progress),
        );
      }
      s.alpha *= ambientOpacity(s);
    });
    const duration = event === "hit" ? 0.24 : event === "furia" ? 0.36 : event === "victory" ? 1.1 : 0.7;
    const progress = age / duration;
    burst.forEach((s, i) => {
      s.visible = progress < 1 && i < (event === "hit" ? 7 : 12 + 6 * tier);
      if (!s.visible) return;
      if (event === "guarded" || event === "exposed") {
        const guarding = event === "guarded";
        const count = tier > 1 ? 12 : 8;
        const radius = Math.min(w, h) * (guarding ? .29 - .11 * progress : .16 + .26 * progress);
        const angle = i / count * Math.PI * 2;
        s.visible = i <= count;
        s.texture = i === count ? ring : leaf;
        s.tint = colors[event];
        s.alpha = Math.sin(progress * Math.PI) * (i === count ? .42 : .82);
        s.width = i === count ? radius * 2 : 5;
        s.height = i === count ? radius * 1.65 : 12;
        s.rotation = i === count ? 0 : angle + Math.PI / 2;
        s.position.set(
          centerX * w + (i === count ? 0 : Math.cos(angle) * radius),
          centerY * h + (i === count ? 0 : Math.sin(angle) * radius * .82),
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
    try {
      gpu.render(stage);
    } catch {
      destroy();
      return;
    }
    raf = requestAnimationFrame(draw);
  }
  function syncRendering() {
    const shouldRender = !destroyed && visible && !document.hidden && pauseSignal.offsetWidth === 0;
    if (shouldRender === running) return;
    running = shouldRender;
    host.dataset.rendering = running ? "active" : "paused";
    cancelAnimationFrame(raf);
    prev = lastFrame = count = total = 0;
    if (running) {
      raf = requestAnimationFrame(draw);
    } else {
      since = -10;
      delete canvas.dataset.effect;
    }
  }
  function destroy() {
    if (destroyed) return;
    destroyed = true;
    cancelAnimationFrame(raf);
    observer.disconnect();
    visibility.disconnect();
    modal.disconnect();
    document.removeEventListener("visibilitychange", syncRendering);
    parent.removeEventListener("pointermove", point);
    parent.removeEventListener("pointerdown", point);
    canvas.removeEventListener("webglcontextlost", destroy);
    host.style.removeProperty("--drift");
    delete host.dataset.rendering;
    canvas.remove();
    pauseSignal.remove();
    stage.destroy({ children: true });
    lightFilter?.destroy();
    [halo, bird, leaf, ring, coin].forEach((tex) => tex.destroy(true));
    gpu.destroy();
  }
  canvas.className = "city-gpu";
  host.dataset.rendering = "paused";
  host.append(canvas, pauseSignal);
  resize();
  visibility.observe(host);
  modal.observe(pauseSignal);
  canvas.addEventListener("webglcontextlost", destroy);
  document.addEventListener("visibilitychange", syncRendering);
  return { emit, destroy };
}
