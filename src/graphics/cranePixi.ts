import { Application, Assets } from "pixi.js";
import { DirectionalLight, Model3D, View3D, type Scene3DSource } from "@pixi/3d";
import modelUrl from "@/assets/dzwigozaur-pilot.glb?url";
import { craneCamera, craneFieldOfView, craneTarget, initialCraneAngle, type CraneView } from "./craneView";

export async function createCraneView(host: HTMLElement, signal: AbortSignal): Promise<CraneView> {
  const app = new Application();
  let initialized = false;
  let loaded = false;
  let destroyed = false;
  let size: ResizeObserver | undefined;

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    size?.disconnect();
    if (initialized) app.destroy({ removeView: true }, { children: true });
    if (loaded) void Assets.unload(modelUrl).catch(() => undefined);
  }

  try {
    await app.init({
      preference: "webgl",
      autoStart: false,
      antialias: true,
      background: 0x171f32,
      resolution: Math.min(window.devicePixelRatio, 1.5),
      autoDensity: true,
    });
    initialized = true;
    signal.throwIfAborted();
    const source = await Assets.load<Scene3DSource>(modelUrl);
    loaded = true;
    signal.throwIfAborted();
    const view = new View3D({
      autoResize: true,
      environment: { skyColor: 0xdce9ff, groundColor: 0x705568, intensity: 1.1 },
    });
    view.camera.fov = craneFieldOfView;
    const sun = new DirectionalLight({ color: 0xffe6c6, intensity: 2.9 });
    sun.position.set(-3, 5, 4);
    sun.lookAt(craneTarget);
    view.root.addChild(new Model3D({ source }), sun);
    app.stage.addChild(view);
    let angle = initialCraneAngle;

    function draw() {
      if (destroyed) return;
      const { width, height } = app.screen;
      const position = craneCamera(angle, width / height);
      view.camera.position.set(position.x, position.y, position.z);
      view.camera.lookAt(craneTarget);
      app.render();
    }

    function resize() {
      app.renderer.resize(Math.max(host.clientWidth, 1), Math.max(host.clientHeight, 1));
      draw();
    }

    app.canvas.setAttribute("aria-hidden", "true");
    app.canvas.dataset.craneRenderer = "pixi";
    host.append(app.canvas);
    resize();
    size = new ResizeObserver(resize);
    size.observe(host);
    return { rotate(next) { angle = next; draw(); }, destroy };
  } catch (error) {
    destroy();
    throw error;
  }
}
