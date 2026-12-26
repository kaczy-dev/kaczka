import { writeFile } from "node:fs/promises";
import {
  BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, Quaternion, Vector3,
} from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// GLTFExporter uses FileReader in browsers. Node's Blob provides the same bytes.
globalThis.FileReader = class {
  readAsArrayBuffer(blob) {
    void blob.arrayBuffer().then((bytes) => {
      this.result = bytes;
      this.onloadend?.();
    });
  }
};

const steel = 0x794659;
const lime = 0xcbb16a;
const dark = 0x263244;
const cabin = 0x467c78;
const glass = 0xa2e9df;
let groups = new Map();
const cube = new BoxGeometry();

function box(color, center, size, rotation = new Quaternion()) {
  const mesh = new Mesh(cube);
  mesh.position.set(...center);
  mesh.scale.set(...size);
  mesh.quaternion.copy(rotation);
  mesh.updateMatrix();
  const parts = groups.get(color) ?? [];
  parts.push(cube.clone().applyMatrix4(mesh.matrix));
  groups.set(color, parts);
}

function beam(color, from, to, width) {
  const start = new Vector3(...from);
  const end = new Vector3(...to);
  const direction = end.clone().sub(start);
  const orientation = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), direction.clone().normalize());
  box(color, start.lerp(end, 0.5).toArray(), [width, direction.length(), width], orientation);
}

for (const z of [-0.62, 0.62]) {
  box(dark, [-0.44, 0.04, z], [2.4, 0.08, 0.18]);
  beam(steel, [-1.22, 0.13, z], [-0.91, 1.53, z * 0.67], 0.15);
  beam(steel, [0.32, 0.13, z], [-0.08, 1.53, z * 0.67], 0.15);
  beam(steel, [-1.16, 0.52, z], [-0.13, 1.33, z * 0.74], 0.065);
  beam(steel, [0.18, 0.52, z], [-0.85, 1.33, z * 0.74], 0.065);
}

box(steel, [-0.51, 1.55, 0], [1.32, 0.18, 1.05]);
box(dark, [-0.59, 1.7, 0], [0.75, 0.16, 0.78]);
box(cabin, [-0.67, 1.99, 0], [0.97, 0.5, 0.83]);
box(dark, [-0.67, 2.26, 0], [1.03, 0.08, 0.87]);
box(glass, [-0.17, 2.05, 0], [0.035, 0.24, 0.58]);
for (const z of [-0.423, 0.423]) {
  box(glass, [-0.53, 2.05, z], [0.48, 0.23, 0.025]);
  box(cabin, [-0.53, 2.05, z * 1.05], [0.035, 0.24, 0.035]);
}

const model = new Group();
model.name = "Dźwigozaur";
function addParts(parent) {
  for (const [color, parts] of groups) {
    parent.add(new Mesh(mergeGeometries(parts), new MeshStandardMaterial({ color, roughness: 0.73 })));
  }
  groups = new Map();
}
addParts(model);

// Two trussed sides taper into the boom tip.
for (const side of [-1, 1]) {
  for (let i = 0; i < 5; i++) {
    const point = (index, upper) => [
      -0.5 + index * 0.43,
      2.22 + index * 0.24 + (upper ? 0.44 - index * 0.07 : 0),
      side * (0.32 - index * 0.045),
    ];
    beam(lime, point(i, false), point(i + 1, false), 0.064);
    beam(lime, point(i, true), point(i + 1, true), 0.064);
    beam(lime, point(i, true), point(i + 1, false), 0.047);
    beam(lime, point(i, false), point(i, true), 0.047);
  }
}
const boom = new Group();
boom.name = "CraneBoom";
addParts(boom);

beam(dark, [1.65, 3.48, 0], [1.65, 1.93, 0], 0.025);
const cable = new Group();
cable.name = "CraneCable";
addParts(cable);
box(steel, [1.65, 1.89, 0], [0.18, 0.12, 0.14]);
beam(dark, [1.65, 1.88, 0], [1.65, 1.68, 0], 0.055);
beam(dark, [1.65, 1.68, 0], [1.78, 1.68, 0], 0.055);
beam(dark, [1.78, 1.68, 0], [1.81, 1.76, 0], 0.055);

const hook = new Group();
hook.name = "CraneHook";
addParts(hook);
boom.add(cable, hook);
model.add(boom);
const platform = new Mesh(new CylinderGeometry(1.95, 2.04, 0.12, 32),
  new MeshStandardMaterial({ color: 0x465063, roughness: 0.95 }));
platform.position.y = -0.065;
model.add(platform);
const buffer = await new GLTFExporter().parseAsync(model, { binary: true });
await writeFile(new URL("../../src/assets/dzwigozaur-pilot.glb", import.meta.url), Buffer.from(buffer));
