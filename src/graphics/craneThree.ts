import {
  BoxGeometry, Color, CylinderGeometry, DirectionalLight, ExtrudeGeometry, Group, HemisphereLight, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Scene,
  Shape, WebGPURenderer, type Material,
} from "three/webgpu";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import modelUrl from "@/assets/dzwigozaur-pilot.glb?url";
import { craneCamera, craneFieldOfView, craneTarget, initialCraneAngle, type QuayView } from "./craneView";
import { quayStops } from "./quayStops";
import { shouldReduceMotion } from "@/lib/reducedMotion";

function createHarborBoat() {
  const boat = new Group();
  const hull = new MeshStandardMaterial({ color: 0x8e3931, roughness: 0.62 });
  const cabin = new MeshStandardMaterial({ color: 0xd1bb97, roughness: 0.74 });
  const glass = new MeshStandardMaterial({ color: 0x375661, roughness: 0.29 });
  const outline = new Shape();
  outline.moveTo(-0.62, -0.15);
  outline.lineTo(0.27, -0.19);
  outline.quadraticCurveTo(0.56, -0.17, 0.72, 0);
  outline.quadraticCurveTo(0.56, 0.17, 0.27, 0.19);
  outline.lineTo(-0.62, 0.15);
  outline.closePath();
  const hullMesh = new Mesh(
    new ExtrudeGeometry(outline, { depth: 0.14, bevelSize: 0.022, bevelThickness: 0.022, bevelSegments: 1, curveSegments: 5 }),
    hull,
  );
  hullMesh.rotation.x = Math.PI / 2;
  hullMesh.position.y = 0.12;
  boat.add(hullMesh);
  for (const [material, width, height, depth, x, y] of [
    [cabin, 0.51, 0.23, 0.31, -0.15, 0.23],
    [glass, 0.39, 0.09, 0.32, -0.15, 0.27],
    [hull, 0.095, 0.16, 0.095, -0.3, 0.4],
  ] as const) {
    const part = new Mesh(new BoxGeometry(width, height, depth), material);
    part.position.set(x, y, 0);
    boat.add(part);
  }
  const vessel = new Group();
  vessel.position.set(0, -0.29, 1.55);
  vessel.add(boat);
  const wakeMaterial = new MeshBasicMaterial({
    color: 0xb6d9d7, transparent: true, opacity: 0.45, depthWrite: false,
  });
  const wakeGeometry = new PlaneGeometry(0.95, 0.033);
  for (const side of [-1, 1]) {
    const foam = new Mesh(wakeGeometry, wakeMaterial);
    foam.rotation.set(-Math.PI / 2, 0, side * 0.21, "YXZ");
    foam.position.set(-1.04, -0.013, side * 0.21);
    vessel.add(foam);
  }
  return { vessel, boat, wakeMaterial };
}

function createQuay(explore: boolean) {
  const quay = new Group();
  const concrete = new MeshStandardMaterial({ color: 0x4c5664, roughness: 0.93 });
  const steel = new MeshStandardMaterial({ color: 0x2d303a, metalness: 0.45, roughness: 0.5 });
  const water = new MeshStandardMaterial({ color: 0x20515c, metalness: 0.3, roughness: 0.34 });

  const block = (
    material: MeshStandardMaterial, width: number, height: number, depth: number,
    x: number, y: number, z: number, tilt = 0,
  ) => {
    const mesh = new Mesh(new BoxGeometry(width, height, depth), material);
    mesh.position.set(x, y, z);
    mesh.rotation.x = tilt;
    quay.add(mesh);
  };
  const length = explore ? 15 : 4.9;
  block(concrete, length, 0.37, 2.2, 0.2, -0.19, -0.12);
  block(water, length, 0.045, explore ? 3.6 : 1.15, 0.2, -0.33, explore ? 2.77 : 1.55);
  for (const z of [-0.62, 0.62]) {
    block(steel, length - 0.3, 0.025, 0.055, 0.2, 0.006, z);
  }
  for (const x of [-1.85, 2.15]) {
    block(steel, 0.12, 0.25, 0.12, x, 0.12, 0.83);
    block(steel, 0.22, 0.07, 0.15, x, 0.25, 0.83);
  }
  if (explore) {
    const mooringIron = new MeshStandardMaterial({ color: 0x3c3936, roughness: 0.67, metalness: 0.48 });
    const wornPaint = new MeshStandardMaterial({ color: 0xb28b43, roughness: 0.78 });
    const mooringPost = new Group();
    mooringPost.position.set(quayStops[1].x + 0.65, 0, 0.85);
    for (const [material, top, base, height, y] of [
      [mooringIron, 0.18, 0.19, 0.055, 0.028],
      [mooringIron, 0.085, 0.13, 0.26, 0.15],
      [wornPaint, 0.16, 0.14, 0.055, 0.29],
      [mooringIron, 0.12, 0.16, 0.06, 0.348],
    ] as const) {
      const piece = new Mesh(new CylinderGeometry(top, base, height, 12), material);
      piece.position.y = y;
      mooringPost.add(piece);
    }
    quay.add(mooringPost);

    const brick = new MeshStandardMaterial({ color: 0x843d33, roughness: 0.95 });
    const trim = new MeshStandardMaterial({ color: 0xac6151, roughness: 0.9 });
    const roof = new MeshStandardMaterial({ color: 0x433941, roughness: 0.85 });
    const glass = new MeshStandardMaterial({ color: 0x894c23, emissive: 0xff9f46, emissiveIntensity: 0.65 });
    const lamp = new MeshStandardMaterial({ color: 0xe9a64e, emissive: 0xff951e, emissiveIntensity: 1.3 });
    const hall = quayStops[0].x;
    block(brick, 3.5, 1.75, 1.5, hall, 0.87, -1.25);
    block(roof, 3.67, 0.09, 0.92, hall, 1.97, -0.83, 0.46);
    block(roof, 3.67, 0.09, 0.92, hall, 1.97, -1.67, -0.46);
    block(concrete, 3.58, 0.17, 0.1, hall, 0.09, -0.48);
    block(trim, 3.55, 0.08, 0.085, hall, 1.62, -0.47);
    for (const x of [-1.59, -0.8, 0.8, 1.59]) {
      block(trim, 0.1, 1.46, 0.09, hall + x, 0.87, -0.46);
    }
    for (const x of [-1.19, -0.43, 0.43, 1.19]) {
      block(glass, 0.30, 0.69, 0.042, hall + x, 1, -0.48);
      block(brick, 0.033, 0.69, 0.06, hall + x, 1, -0.45);
      block(concrete, 0.38, 0.045, 0.12, hall + x, 0.64, -0.45);
      block(trim, 0.37, 0.085, 0.09, hall + x, 1.36, -0.46);
    }
    block(steel, 0.48, 0.95, 0.07, hall, 0.48, -0.47);
    for (const x of [-2.4, 0, 2.4, 5.85]) {
      block(steel, 0.055, 1.63, 0.055, x, 0.82, 0.83);
      block(lamp, 0.17, 0.09, 0.12, x, 1.64, 0.83);
    }
  }
  return quay;
}

export async function createCraneView(
  host: HTMLElement, signal: AbortSignal, mode: "gallery" | "combat" | "explore" = "gallery",
): Promise<QuayView> {
  const transparent = mode === "combat";
  const renderer = new WebGPURenderer({ antialias: true, forceWebGL: true, alpha: mode !== "gallery" });
  const scene = new Scene();
  if (mode === "gallery") scene.background = new Color(0x171f32);
  const camera = new PerspectiveCamera(mode === "explore" ? 46 : craneFieldOfView, 1, 0.1, 50);
  let angle = initialCraneAngle;
  let hookProgress = 0;
  let quayPosition = 0;
  let size: ResizeObserver | undefined;
  let visibility: IntersectionObserver | undefined;
  let motionSettings: MutationObserver | undefined;
  let animation = 0;
  let lastDraw = -Infinity;
  let elapsed = 0;
  let previousFrame: number | undefined;
  let inView = false;
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const boat = mode === "explore" ? createHarborBoat() : undefined;
  if (boat) scene.add(boat.vessel);
  let destroyed = false;
  const canvas = renderer.domElement;

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    size?.disconnect();
    visibility?.disconnect();
    motionSettings?.disconnect();
    if (boat) {
      document.removeEventListener("visibilitychange", syncAnimation);
      motion.removeEventListener("change", syncAnimation);
      cancelAnimationFrame(animation);
    }
    const geometries = new Set<Mesh["geometry"]>();
    const materials = new Set<Material>();
    scene.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      geometries.add(node.geometry);
      for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
        materials.add(material);
      }
    });
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
    canvas.remove();
    renderer.dispose();
  }

  function draw() {
    if (destroyed) return;
    if (mode === "explore") {
      camera.position.set(quayPosition + 0.45, 1.85, 6.7);
      camera.lookAt(quayPosition, 1.12, -0.45);
    } else {
      const approach = transparent ? hookProgress ** 2 * (3 - 2 * hookProgress) : 0;
      const position = craneCamera(angle + 0.12 * approach, camera.aspect);
      const distance = 1 - 0.08 * approach;
      camera.position.set(position.x * distance, position.y - 0.25 * approach, position.z * distance);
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

  function syncAnimation() {
    cancelAnimationFrame(animation);
    previousFrame = undefined;
    lastDraw = -Infinity;
    if (!destroyed && inView && !document.hidden && !shouldReduceMotion()) {
      animation = requestAnimationFrame(animateBoat);
    }
  }

  function animateBoat(now: number) {
    if (!boat || destroyed || !inView || document.hidden) return;
    if (previousFrame !== undefined) elapsed += Math.min(now - previousFrame, 50) / 1000;
    previousFrame = now;
    animation = requestAnimationFrame(animateBoat);
    if (now - lastDraw < 1000 / 30 - 1) return;
    lastDraw = now;
    const course = elapsed / 7;
    boat.vessel.position.x = 5.6 * Math.sin(course);
    boat.vessel.position.z = 2.45 - 0.9 * Math.cos(course);
    boat.vessel.rotation.y = -Math.atan2(0.9 * Math.sin(course), 5.6 * Math.cos(course));
    boat.boat.position.y = 0.027 * Math.sin(elapsed * 2.4);
    boat.boat.rotation.x = 0.06 * Math.sin(elapsed * 1.8);
    boat.wakeMaterial.opacity = 0.4 + 0.12 * Math.sin(elapsed * 2.8);
    draw();
  }

  try {
    // Let initialization finish before disposal even if the model request fails.
    const [rendererReady, modelBytes] = await Promise.allSettled([
      renderer.init(),
      fetch(modelUrl, { signal }).then(response => {
        if (!response.ok) throw new Error("Unable to load crane model");
        return response.arrayBuffer();
      }),
    ]);
    if (rendererReady.status === "rejected") throw rendererReady.reason;
    if (modelBytes.status === "rejected") throw modelBytes.reason;
    signal.throwIfAborted();
    const model = await new GLTFLoader().parseAsync(modelBytes.value, "");
    scene.add(model.scene);
    signal.throwIfAborted();
    if (mode !== "gallery") scene.add(createQuay(mode === "explore"));
    if (mode === "explore") {
      const craneStop = quayStops[2].x;
      model.scene.position.set(craneStop, 0, -0.65);
      for (const offset of [-1.75, 1.65]) {
        const crane = model.scene.clone();
        crane.position.set(craneStop + offset, 0, -1.5);
        crane.scale.setScalar(0.78);
        scene.add(crane);
      }
    }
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
    if (boat) {
      visibility = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        syncAnimation();
      });
      visibility.observe(host);
      motionSettings = new MutationObserver(syncAnimation);
      motionSettings.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
      document.addEventListener("visibilitychange", syncAnimation);
      motion.addEventListener("change", syncAnimation);
    }
    const boom = model.scene.getObjectByName("CraneBoom");
    const hook = model.scene.getObjectByName("CraneHook");
    const cable = model.scene.getObjectByName("CraneCable");
    // The exported cable and hook share the boom's local coordinates.
    const suspension = new Group();
    if (transparent && boom && cable && hook) {
      suspension.position.set(1.65, 3.48, 0);
      boom.add(suspension);
      const rig = new Group();
      rig.position.copy(suspension.position).negate();
      suspension.add(rig);
      rig.add(cable, hook);
    }
    return {
      rotate(next) { angle = next; draw(); },
      moveAlongQuay(position) { quayPosition = position; draw(); },
      lowerHook(progress) {
        hookProgress = progress;
        if (boom) {
          const tilt = 0.09 * Math.sin(Math.PI * progress);
          // Compensate for boom pitch so the line hangs under gravity.
          suspension.rotation.z = tilt + 0.105 * Math.sin(2 * Math.PI * progress);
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
