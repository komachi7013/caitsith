import * as T from "three";
import { GLTFLoader } from "../model-loader.js";
import url from "./Skyline.glb?url";
import { deckHeight, fireEscape } from "./roof-run.js";
import roofs from "./roofs.json";
export const shift = roofs[0].front + 8.7;
export const roofIndex = (z) =>
  Math.max(
    0,
    roofs.findLastIndex((r) => z <= r.front + 0.01),
  );
const skyline = new T.Group();
let distant, beacon;
skyline.name = "Skyline";
export async function loadSkyline(finish) {
  const { scene: roofs } = await new GLTFLoader().loadAsync(url);
  roofs.traverse(configure);
  beacon = roofs.getObjectByName("Relay_Air_traffic")?.material;
  finish(roofs);
  skyline.add(roofs);
  distant.add(roofs.clone());
  return roofs;
}
function configure(o) {
  if (!o.isMesh) return;
  const m = o.material;
  if (m.map) m.map.anisotropy = 4;
  if (m.name === "Membrane" || m.name === "Weathered enamel") {
    m.onBeforeCompile = (shader) => {
      shader.vertexShader =
        "varying vec3 deck;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\ndeck=position;",
        );
      shader.fragmentShader =
        "varying vec3 deck;\n" +
        shader.fragmentShader
          .replace(
            "#include <color_fragment>",
            `
     #include <color_fragment>
     float oxide=texture2D(map,vec2((deck.x+deck.z)*.87,deck.y*.095)).r;
     float stain=texture2D(map,deck.xz*.097+.18*texture2D(map,deck.xz*.34).rg).r;
     float damp=smoothstep(.18,.57,stain);
     diffuseColor.rgb*=mix(vec3(.68,.72,.79),vec3(1.),damp)*(.86+.39*oxide);
     `,
          )
          .replace(
            "#include <roughnessmap_fragment>",
            `
     #include <roughnessmap_fragment>
     roughnessFactor*=.56+.65*damp;
     `,
          );
    };
  }
  if (m.name === "Weathered enamel") m.side = T.DoubleSide;
}
export function distantCity(block) {
  distant = new T.Group();
  distant.name = "Skyline";
  distant.position.z = -shift;
  block.add(distant);
  return distant;
}
export function city(scene, hit, halo) {
  scene.add(skyline);
  for (const [i, r] of roofs.entries()) {
    const { x, y, w, front, edge } = r,
      z = (front + edge) / 2;
    const roof = hit(x, y - 5, z, w, 10, front - edge);
    if (r.steps) roof.tread = true;
    for (const s of [-1, 1]) {
      hit(x + s * (w / 2 - 0.09), y + 1, z, 0.18, 3, front - edge).cameraPass =
        true;
      if (i < 6) {
        const span = w / 2 + s * x - 2.54;
        hit(s * (2.54 + span / 2), y + 1, edge + 0.1, span, 3, 0.1).cameraPass =
          true;
      }
      if (i < 6) halo(s * 2.47, y + 0.31, edge + 0.128, 0xff7520, 1);
      if (i) halo(s * 1.59, y + 0.08, front - 0.31, 0x53dfff, 0.66);
    }
  }
  hit(0, 5.55, 55.84, 13, 3, 0.16).cameraPass = true;
  const plane = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const shade = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader:
      "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:
      "varying vec2 v;void main(){vec2 d=max(vec2(0.),abs(v-.5)-.22);gl_FragColor=vec4(.008,.009,.033,.72*(1.-smoothstep(0.,.27,length(d))));}",
  });
  for (const [i, x, offset, w, h, d] of [
    [1, -3.73, -0.39, 3.03, 1.2, 1.54],
    [3, 2.71, -0.39, 1.45, 1.2, 1.54],
    [5, 2.69, -0.39, 1.45, 1.2, 1.54],
    [2, 3.41, -0.2, 2.99, 4.49, 3.73],
    [4, -3.51, -0.33, 2.99, 4.49, 3.73],
    [4, -3.44, 1.12, 3.55, 1.38, 0.21],
    [5, -2.64, 0, 0.81, 0.53, 3.74],
    [1, 2.81, 0.18, 1.06, 5, 1.12],
    [3, -2.86, 0.18, 1.06, 5, 1.12],
    [4, 2.46, 0.18, 1.06, 5, 1.12],
  ]) {
    const r = roofs[i];
    const z = (r.front + r.edge) / 2 + offset;
    hit(x, r.y + h / 2, z, w, h, d);
    const contact = new T.Mesh(plane, shade);
    contact.position.set(x, r.y + 0.006, z);
    contact.scale.set(
      Math.min(w + 1.28, r.w - 2 * Math.abs(x - r.x)),
      1,
      Math.min(d + 1.24, r.front - r.edge - 2 * Math.abs(offset)),
    );
    skyline.add(contact);
  }
  // Blender and the collision surfaces use the same landing and riser count.
  const { edge, y: height, foot } = roofs.at(-1);
  // The capsule spans more than one tread. Join the two landings with
  // a continuous support plane and place individual paws on the steps.
  const run = fireEscape.end - fireEscape.start;
  const slope = -Math.atan2(height, run);
  const flight = hit(
    0,
    height / 2 - 0.05 * Math.cos(slope),
    (edge + foot) / 2 - 0.05 * Math.sin(slope),
    4.92,
    0.1,
    Math.hypot(run, height),
  );
  Object.assign(flight, { slope, flight: true, tread: true, cameraPass: true });
  for (const s of [-1, 1])
    hit(s * 2.27, 2, (edge + foot) / 2, 0.13, 9, edge - foot + 0.3).cameraPass =
      true;
  const lamps = [];
  for (const [x, y, z, c] of [
    [-2, 6.5, 46, 0xff8437],
    [2, 7.6, 40.8, 0xff9f59],
    [-2.1, 7.5, 32, 0x44bbff],
    [-2.3, 7, 25.7, 0xff8833],
    [2, 6.8, 19.7, 0x76dbff],
  ]) {
    const l = new T.PointLight(c, 10, 6);
    l.position.set(x, y, z);
    scene.add(l);
    lamps.push(l);
  }
  // Keep the two roads at four draw calls, including front and tail lights.
  const fleet = [];
  function part(color, y, z, w, h, d, lit = false) {
    const mesh = new T.InstancedMesh(
      new T.BoxGeometry(w, h, d),
      lit
        ? new T.MeshBasicMaterial({ color })
        : new T.MeshStandardMaterial({ color }),
      lit ? 32 : 16,
    );
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    skyline.add(mesh);
    fleet.push({ mesh, y, z, lit });
    return mesh;
  }
  const body = part(0xffffff, 0, 0, 0.93, 0.46, 2.1);
  for (let i = 0; i < 16; i++)
    body.setColorAt(i, new T.Color(i % 3 ? 0x626e82 : 0xc7c0aa));
  part(0x1e2738, 0.31, 0, 0.83, 0.26, 1.22);
  part(0xffeac0, 0.08, 1.06, 0.21, 0.13, 0.05, true);
  part(0xff1f10, 0.08, -1.06, 0.21, 0.13, 0.05, true);
  const matrix = new T.Matrix4();

  return (t, p) => {
    skyline.visible = p.z > -27;
    if (beacon)
      beacon.emissiveIntensity = 2 + 9 * Math.max(0, Math.sin(t * 3.4)) ** 6;
    for (const { mesh, y, z, lit } of fleet) {
      mesh.visible = p.z > 10;
      if (!mesh.visible) continue;
      for (let j = 0; j < mesh.count; j++) {
        const i = lit ? j >> 1 : j,
          s = i % 2 ? 1 : -1;
        const x =
          (i % 4 < 2 ? 8.6 : -8.6) +
          s * 0.94 +
          (lit ? (j % 2 ? 0.31 : -0.31) : 0);
        const lane = 29 + s * (((i * 13.7 + t * 5.6) % 64) - 32 + z);
        mesh.setMatrixAt(j, matrix.makeTranslation(x, -13.76 + y, lane));
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
    // Keep light count constant so crossing a roof cannot trigger shader recompilation.
    for (const l of lamps)
      l.intensity =
        10 * (1 - T.MathUtils.smoothstep(Math.abs(l.position.z - p.z), 5, 7));
  };
}
// Sumi leads by one roof and waits facing the player.
export function scout(root, p, dt, open) {
  const pos = root.position;
  const index = roofIndex(p.z),
    goal = roofs[Math.min(6, index + 1)];
  const stop = index >= 4 ? (open ? 14.54 : 18.33) : goal.edge + 2.25;
  const lane = pos.z > 29 ? 1.36 : pos.z > 15.65 ? -0.71 : -1.44;
  const walking = pos.z > stop + 0.03;
  // On reaching the landing, look back for the player, then turn to the stairs.
  const stairs = open && !walking && p.z < 15.55;
  const angle = stairs
    ? 0
    : walking
      ? Math.atan2(pos.x - lane, Math.min(2, pos.z - stop))
      : Math.atan2(pos.x - p.x, pos.z - p.z);
  const turn = Math.atan2(
    Math.sin(angle - root.rotation.y),
    Math.cos(angle - root.rotation.y),
  );
  root.rotation.y += T.MathUtils.clamp(turn, -dt * 7, dt * 7);
  const speed =
    walking && Math.abs(turn) < 0.38 ? (pos.z < 18.4 ? 1.58 : 3.26) : 0;
  pos.z -= Math.cos(root.rotation.y) * speed * dt;
  pos.x -= Math.sin(root.rotation.y) * speed * dt;
  const i = roofIndex(pos.z + 0.6),
    r = roofs[i],
    next = roofs[i + 1];
  const hop =
    next && i !== 5
      ? T.MathUtils.clamp(
          (r.edge + 0.74 - pos.z) / (r.edge - next.front + 1.34),
          0,
          1,
        )
      : 0;
  pos.y =
    r.y + 0.009 + (next ? hop * (next.y - r.y) + 3.9 * hop * (1 - hop) : 0);
  if (i === 5) pos.y = deckHeight(pos.z) + 0.007;
  if (
    Math.abs(pos.y - p.y) < 0.6 &&
    Math.abs(pos.z - p.z) < 1.2 &&
    Math.abs(pos.x - p.x) < 1.2
  ) {
    const side = pos.x >= p.x ? 1 : -1;
    const span = Math.sqrt(1.2 ** 2 - (pos.z - p.z) ** 2);
    if (Math.abs(pos.x - p.x) < span) {
      const target = p.x + side * span;
      const limit = pos.z < 17.2 && pos.z > 15.6 ? 1.04 : 1.65;
      const offset = Math.abs(target) > limit ? p.x - side * span : target;
      pos.x = Math.max(-limit, Math.min(limit, offset));
    }
  }
  return { speed, turn, hop };
}
