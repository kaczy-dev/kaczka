import { frameDeadline } from "./frameDeadline";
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
  createWeatherSampler,
  qualityStep,
  type Landmark,
  type GraphicsQuality,
  type GraphicsRenderer,
  type CombatVisualEvent,
} from "./scenes";
import { createWaterRipples } from "./water";
import { combatEffectDuration, drawCombatEffects } from "./combatEffects";
import { drawWeather } from "./weather";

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
  const sprite = (tex: Texture, parent = stage) => {
    const s = new Sprite(tex);
    s.anchor.set(0.5);
    parent.addChild(s);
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
  const glintOrigins = glints.map(() => ({ x: 0, y: 0 }));
  let glintScene: Landmark | undefined;
  let glintWidth = 0, glintHeight = 0;
  const waterRipples = createWaterRipples(stage, ring, halo);
  const motes = Array.from({ length: 64 }, () => sprite(halo));
  const burstLayer = new Container({ visible: false });
  stage.addChild(burstLayer);
  const burst = Array.from({ length: 32 }, () => sprite(leaf, burstLayer));
  const combatTextures = { halo, ring, leaf, coin };
  const weatherTextures = { halo, ring, leaf, bird };
  const sampleWeather = createWeatherSampler();
  const lightUniforms = lightFilter?.resources.lightUniforms.uniforms;
  let sunWidth = 0;
  let sunHeight = 0;
  let sunNight: boolean | undefined;
  let tier = { auto: 2, low: 0, standard: 1, high: 2, ultra: 3 }[quality];
  canvas.dataset.tier = String(tier);
  let w = 1,
    h = 1,
    raf = 0,
    prev = 0,
    deadline = 0,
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
    effectStartedAt = -Infinity,
    offset = 0,
    aim = 0,
    bossFocus = 0;
  let resolution = 0;
  function resize() {
    const width = Math.max(host.clientWidth, 1);
    const height = Math.max(host.clientHeight, 1);
    const nextResolution = Math.min(devicePixelRatio, [1, 1, 1.5, 2][tier]);
    if (width !== w || height !== h || nextResolution !== resolution) {
      gpu.resize(width, height, nextResolution);
      w = width;
      h = height;
      resolution = nextResolution;
    }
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
  let pendingPointerX: number | undefined;
  const point = (e: PointerEvent) => {
    pendingPointerX = e.clientX;
  };
  const parent = host.parentElement!;
  parent.addEventListener("pointermove", point);
  parent.addEventListener("pointerdown", point);
  function clearCombatEffects() {
    effectStartedAt = -Infinity;
    burstLayer.visible = false;
    waterRipples.clearDisturbance();
    delete canvas.dataset.effect;
  }

  function syncLandmark(id: Landmark) {
    if (id === currentLandmark) return;
    clearCombatEffects();
    currentLandmark = id;
    waterRipples.resize(host, id, w, h);
  }

  function emit(next: CombatVisualEvent) {
    if (!running || destroyed || document.hidden || host.hasAttribute("data-offscreen")) return;
    if (host.dataset.panorama !== host.dataset.landmark) return;
    syncLandmark(host.dataset.panorama as Landmark);
    const now = performance.now();
    if (next === "hit" && event !== "hit" && now - effectStartedAt < 550) return;
    const target = parent.querySelector(".combat-target-art")?.getBoundingClientRect();
    if (target) {
      const frame = host.getBoundingClientRect();
      centerX = (target.left + target.width / 2 - frame.left) / w;
      centerY = (target.top + target.height / 2 - frame.top) / h;
    }
    canvas.dataset.effect = next;
    if (next === "fala" || next === "counter" || next === "victory" || next === "discover") {
      waterRipples.disturb(clock, centerX * w);
    }
    event = next;
    effectStartedAt = now;
  }

  // Keep moving highlights away from the center of the boss composition.
  function ambientOpacity(sprite: Sprite) {
    if (bossFocus === 0) return 1;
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
          canvas.dataset.tier = String(tier);
          deadline = 0;
          resize();
        }
        count = total = 0;
      }
    }
    const nextDeadline = frameDeadline(now, deadline, 1000 / (tier ? 60 : 30));
    if (nextDeadline === null) {
      raf = requestAnimationFrame(draw);
      return;
    }
    deadline = nextDeadline;
    prev = now;
    clock += Math.min(50, dt) / 1000;
    if (lightUniforms) lightUniforms.uTime = clock;
    const id = host.dataset.panorama as Landmark,
      scene = scenes[id];
    if (canvas.dataset.effect && id !== host.dataset.landmark) clearCombatEffects();
    syncLandmark(id);
    const { intensity, storm, wind } = sampleWeather(id, Date.now());
    const t = clock,
      age = Math.max(0, now - effectStartedAt) / 1000;
    const focusTarget = host.hasAttribute("data-boss-scene") ? 1 : 0;
    bossFocus += (focusTarget - bossFocus) * Math.min(1, dt / 160);
    if (pendingPointerX !== undefined) {
      aim = (pendingPointerX - host.getBoundingClientRect().left) / w - 0.5;
      pendingPointerX = undefined;
    }
    const desiredOffset = aim * (1 - 0.75 * bossFocus);
    if (Math.abs(desiredOffset - offset) > 0.001) {
      offset += (desiredOffset - offset) * 0.06;
      host.style.setProperty("--drift", offset * 5 + "px");
    }

    const [x, y] = scene.source;
    const night = host.dataset.light === "night";
    const waterfront = waterRipples.draw(clock, tier, wind, offset * 5, night);
    sun.position.set(w * x - offset * 10, h * y);
    if (sunWidth !== w || sunHeight !== h || sunNight !== night) {
      sun.width = w * (night ? 0.36 : 0.75);
      sun.height = h * (night ? 0.48 : 1.2);
      sunWidth = w;
      sunHeight = h;
      sunNight = night;
    }
    if (sun.tint !== scene.light) sun.tint = scene.light;
    sun.alpha =
      0.24 +
      0.055 * Math.sin(t * 1.6) +
      (storm ? 0.14 * Math.pow(Math.max(0, Math.sin(t * 0.43)), 32) * (1 - bossFocus * 0.75) : 0) +
      (event === "discover" ? 0.35 * Math.max(0, 1 - age) : 0);
    // Glint geometry is static until the panorama or viewport changes.
    if (glintScene !== id || glintWidth !== w || glintHeight !== h) {
      const water = scene.water;
      glints.forEach((s, i) => {
        s.tint = i % 3 ? scene.light : 0xfff9e3;
        s.width = water ? 12 + (i % 7) * 4 : 5 + (i % 4) * 3;
        s.height = water ? 2.5 : s.width;
        glintOrigins[i].x = w * ((i * 0.618) % 1);
        glintOrigins[i].y = h * (water ? water + (1 - water) * ((i * 0.43) % 1) : 0.16 + 0.67 * ((i * 0.71) % 1));
      });
      glintScene = id;
      glintWidth = w;
      glintHeight = h;
    }
    const activeGlints = waterfront ? 0 : 6 + tier * 6;
    for (let i = 0; i < glints.length; i++) {
      const s = glints[i];
      if (s.visible !== (i < activeGlints)) s.visible = i < activeGlints;
      if (!s.visible) continue;
      const a = t * (0.65 + (i % 4) * 0.14) + i * 21;
      const wave = Math.sin(a);
      const origin = glintOrigins[i];
      s.position.set(origin.x + 6 * wave - offset * 12, origin.y + 3 * Math.cos(a));
      s.alpha = (0.28 + 0.26 * wave) * (scene.water ? 1 : 0.6) * ambientOpacity(s);
    }
    drawWeather(motes, weatherTextures, scene, {
      width: w,
      height: h,
      tier,
      time: t,
      intensity,
      wind,
      offset,
      night,
      discoveryLift: event === "discover" ? Math.max(0, 1 - age) * 30 : 0,
    }, ambientOpacity);
    burstLayer.visible = age < combatEffectDuration(event);
    if (burstLayer.visible) {
      drawCombatEffects(burst, combatTextures, { event, age, tier, width: w, height: h, centerX, centerY });
    }
    try {
      gpu.render(stage);
    } catch {
      fallback();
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
    prev = lastFrame = deadline = count = total = 0;
    if (running) {
      raf = requestAnimationFrame(draw);
    } else {
      clearCombatEffects();
    }
  }
  function fallback() {
    host.dataset.quality = "low";
    destroy();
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
    canvas.removeEventListener("webglcontextlost", fallback);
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
  canvas.addEventListener("webglcontextlost", fallback);
  document.addEventListener("visibilitychange", syncRendering);
  return { emit, destroy };
}
