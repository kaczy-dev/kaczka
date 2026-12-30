import { Container, Graphics, Sprite, Texture, WebGLRenderer } from "pixi.js";

function lightTexture() {
  const image = document.createElement("canvas");
  image.width = image.height = 64;
  const context = image.getContext("2d");
  if (!context) throw new Error("Cannot draw stadium lights");
  const gradient = context.createRadialGradient(32, 32, 2, 32, 32, 32);
  gradient.addColorStop(0, "#ffffffd0");
  gradient.addColorStop(0.24, "#dbe9ff7d");
  gradient.addColorStop(1, "#b2cbff00");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  return Texture.from(image);
}

export async function playStadiumCelebration(
  host: HTMLElement,
  signal: AbortSignal,
  onComplete: () => void,
) {
  const canvas = document.createElement("canvas");
  const renderer = new WebGLRenderer();
  await renderer.init({
    canvas,
    backgroundAlpha: 0,
    antialias: false,
    powerPreference: "low-power",
  });
  if (signal.aborted) {
    renderer.destroy();
    return;
  }

  const stage = new Container();
  const glow = lightTexture();
  const lights = [
    [0.06, 0.41],
    [0.54, 0.52],
    [0.72, 0.43],
    [0.8, 0.26],
    [0.88, 0.14],
  ].map(([x, y]) => {
    const sprite = new Sprite(glow);
    sprite.anchor.set(0.5);
    sprite.blendMode = "add";
    stage.addChild(sprite);
    return { sprite, x, y };
  });
  const scarves = Array.from({ length: 14 }, (_, index) => {
    const stripe = new Graphics()
      .rect(0, -3, 15, 3)
      .fill(0x9b2b60)
      .rect(0, 0, 15, 3)
      .fill(0x25386d)
      .rect(0, -3, 2, 6)
      .fill(0xd0b7bc)
      .rect(13, -3, 2, 6)
      .fill(0xd0b7bc);
    stripe.pivot.set(7.5, 0);
    const x = 0.66 + (index % 7) * 0.046 + (index > 6 ? 0.023 : 0);
    const y = 0.695 - (x - 0.66) * 0.51 - (index > 6 ? 0.044 : 0);
    stage.addChild(stripe);
    return { stripe, x, y };
  });

  let frame = 0;
  let width = 1;
  let height = 1;
  let disposed = false;
  const start = performance.now();
  function resize() {
    width = Math.max(host.clientWidth, 1);
    height = Math.max(host.clientHeight, 1);
    renderer.resize(width, height, Math.min(devicePixelRatio, 1.5));
  }
  const size = new ResizeObserver(resize);

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    size.disconnect();
    signal.removeEventListener("abort", dispose);
    canvas.removeEventListener("webglcontextlost", finish);
    document.removeEventListener("visibilitychange", handleVisibility);
    stage.destroy({ children: true });
    glow.destroy(true);
    renderer.destroy();
    canvas.remove();
  }

  function finish() {
    dispose();
    onComplete();
  }

  function handleVisibility() {
    if (document.hidden) finish();
  }

  function draw(now: number) {
    const elapsed = (now - start) / 1000;
    if (elapsed >= 3.1) {
      finish();
      return;
    }
    const fade = Math.min(1, elapsed * 5, (3.1 - elapsed) * 1.6);
    lights.forEach(({ sprite, x, y }, index) => {
      sprite.position.set(x * width, y * height);
      sprite.width = width * 0.27;
      sprite.height = height * 0.32;
      sprite.alpha = fade * (0.48 + 0.2 * Math.sin(elapsed * 4 - index * 0.7));
    });
    scarves.forEach(({ stripe, x, y }, index) => {
      const local = Math.max(0, elapsed - x * 0.9 + 0.55);
      const lift = Math.sin((Math.min(1, local * 2.4) * Math.PI) / 2);
      const wave = Math.sin(local * 8 + index * 0.7);
      const scale = (width / 480) * (index > 6 ? 0.67 : 0.88);
      stripe.position.set(width * x, height * y - lift * height * 0.026);
      stripe.scale.set(scale * (0.92 + 0.08 * wave), scale);
      stripe.rotation = wave * 0.22;
      stripe.alpha = fade * lift * 0.9;
    });
    try {
      renderer.render(stage);
    } catch {
      finish();
      return;
    }
    frame = requestAnimationFrame(draw);
  }

  canvas.className = "stadium-celebration-canvas";
  canvas.setAttribute("aria-hidden", "true");
  host.append(canvas);
  resize();
  size.observe(host);
  signal.addEventListener("abort", dispose, { once: true });
  canvas.addEventListener("webglcontextlost", finish, { once: true });
  document.addEventListener("visibilitychange", handleVisibility);
  if (document.hidden) finish();
  else frame = requestAnimationFrame(draw);
}
