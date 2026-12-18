import {
  Color, DirectionalLight, HemisphereLight, Mesh, PerspectiveCamera, Scene, WebGPURenderer,
} from "three/webgpu";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import modelUrl from "@/assets/dzwigozaur-pilot.glb?url";
import { craneCamera, craneFieldOfView, craneTarget, initialCraneAngle, type CraneView } from "./craneView";

export async function createCraneView(host: HTMLElement, signal: AbortSignal): Promise<CraneView> {
  const renderer = new WebGPURenderer({ antialias: true, forceWebGL: true });
  const scene = new Scene();
  scene.background = new Color(0x171f32);
  const camera = new PerspectiveCamera(craneFieldOfView, 1, 0.1, 50);
  let angle = initialCraneAngle;
  let size: ResizeObserver | undefined;
  let destroyed = false;
  const canvas = renderer.domElement;

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    size?.disconnect();
    scene.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      node.geometry.dispose();
      for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
        material.dispose();
      }
    });
    canvas.remove();
    renderer.dispose();
  }

  function draw() {
    if (destroyed) return;
    const position = craneCamera(angle, camera.aspect);
    camera.position.set(position.x, position.y, position.z);
    camera.lookAt(craneTarget.x, craneTarget.y, craneTarget.z);
    renderer.render(scene, camera);
  }

  function resize() {
    const width = Math.max(host.clientWidth, 1);
    const height = Math.max(host.clientHeight, 1);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    draw();
  }

  try {
    await renderer.init();
    const response = await fetch(modelUrl, { signal });
    if (!response.ok) throw new Error("Unable to load crane model");
    const model = await new GLTFLoader().parseAsync(await response.arrayBuffer(), "");
    scene.add(model.scene);
    signal.throwIfAborted();
    const sun = new DirectionalLight(0xffe6c6, 2.9);
    sun.position.set(-3, 5, 4);
    scene.add(sun, new HemisphereLight(0xdce9ff, 0x705568, 2.1));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    canvas.setAttribute("aria-hidden", "true");
    canvas.dataset.craneRenderer = "three";
    host.append(canvas);
    resize();
    size = new ResizeObserver(resize);
    size.observe(host);
    return { rotate(next) { angle = next; draw(); }, destroy };
  } catch (error) {
    destroy();
    throw error;
  }
}
