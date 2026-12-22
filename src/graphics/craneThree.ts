import {
  BoxGeometry, Color, DirectionalLight, Group, HemisphereLight, Mesh, MeshStandardMaterial,
  PerspectiveCamera, Scene, WebGPURenderer,
} from "three/webgpu";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import modelUrl from "@/assets/dzwigozaur-pilot.glb?url";
import { craneCamera, craneFieldOfView, craneTarget, initialCraneAngle, type QuayView } from "./craneView";

function createQuay() {
  const quay = new Group();
  const concrete = new MeshStandardMaterial({ color: 0x4c5664, roughness: 0.93 });
  const steel = new MeshStandardMaterial({ color: 0x2d303a, metalness: 0.45, roughness: 0.5 });
  const water = new MeshStandardMaterial({ color: 0x20515c, metalness: 0.3, roughness: 0.34 });

  const block = (
    material: MeshStandardMaterial, width: number, height: number, depth: number,
    x: number, y: number, z: number,
  ) => {
    const mesh = new Mesh(new BoxGeometry(width, height, depth), material);
    mesh.position.set(x, y, z);
    quay.add(mesh);
  };
  block(concrete, 4.9, 0.37, 2.2, 0.2, -0.19, -0.12);
  block(water, 4.9, 0.045, 1.15, 0.2, -0.33, 1.55);
  for (const z of [-0.62, 0.62]) {
    block(steel, 4.6, 0.025, 0.055, 0.2, 0.006, z);
  }
  for (const x of [-1.85, 2.15]) {
    block(steel, 0.12, 0.25, 0.12, x, 0.12, 0.83);
    block(steel, 0.22, 0.07, 0.15, x, 0.25, 0.83);
  }
  return quay;
}

export async function createCraneView(
  host: HTMLElement, signal: AbortSignal, mode: "gallery" | "combat" | "explore" = "gallery",
): Promise<QuayView> {
  const transparent = mode === "combat";
  const renderer = new WebGPURenderer({ antialias: true, forceWebGL: true, alpha: transparent });
  const scene = new Scene();
  if (!transparent) scene.background = new Color(0x171f32);
  const camera = new PerspectiveCamera(craneFieldOfView, 1, 0.1, 50);
  let angle = initialCraneAngle;
  let hookProgress = 0;
  let quayPosition = 0;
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
    if (mode === "explore") {
      camera.position.set(quayPosition, 1.65, 3.2);
      camera.lookAt(quayPosition * 0.55, 1.25, 0);
    } else {
      const position = craneCamera(angle + (transparent ? 0.12 * hookProgress : 0), camera.aspect);
      camera.position.set(position.x, position.y, position.z);
      camera.lookAt(craneTarget.x, craneTarget.y, craneTarget.z);
    }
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
    if (mode !== "gallery") scene.add(createQuay());
    const sun = new DirectionalLight(0xffe6c6, 2.9);
    sun.position.set(-3, 5, 4);
    scene.add(sun, new HemisphereLight(0xdce9ff, 0x705568, 2.1));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, mode === "gallery" ? 1.5 : 1));
    canvas.setAttribute("aria-hidden", "true");
    canvas.dataset.craneRenderer = "three";
    host.append(canvas);
    resize();
    size = new ResizeObserver(resize);
    size.observe(host);
    const boom = model.scene.getObjectByName("CraneBoom");
    const hook = model.scene.getObjectByName("CraneHook");
    const cable = model.scene.getObjectByName("CraneCable");
    return {
      rotate(next) { angle = next; draw(); },
      moveAlongQuay(position) { quayPosition = position; draw(); },
      lowerHook(progress) {
        hookProgress = progress;
        if (boom) {
          const tilt = 0.09 * Math.sin(Math.PI * progress);
          boom.rotation.z = -tilt;
          // Pivot around the back of the boom where it meets the cabin.
          boom.position.set(-0.5 + 0.5 * Math.cos(tilt) - 2.22 * Math.sin(tilt), 2.22 - 0.5 * Math.sin(tilt) - 2.22 * Math.cos(tilt), 0);
        }
        if (cable) {
          cable.scale.y = 1 + (1.05 / 1.55) * progress;
          cable.position.y = 3.48 * (1 - cable.scale.y);
        }
        if (hook) hook.position.y = -1.05 * progress;
        draw();
      },
      destroy,
    };
  } catch (error) {
    destroy();
    throw error;
  }
}
