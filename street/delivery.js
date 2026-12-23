import { pullCord, pullPoint } from "./pull-cord.js";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import kraftURL from "./maps/kraft.jpg";
import { laneCenter } from "./housing-layout.js";

// The two routes meet behind the delivery racks. Keep the original chapter
// numbers so saves from the old two-step opening still load.
export const errands = [
  ["赤い空き缶を転がす", 0.17, 70.43],
  ["魚の匂いを追う　左の自販機で匂いを嗅ぐ", -1.3, 59.3],
  ["左の紙を破ってくぐるか、右の木箱を越える", -1.48, 57.35],
  ["格子の向こうの子猫に鳴きかける", 0, 51],
  ["右の室外機を２段登り、赤いひもを引く", 2.1, 53.13],
  ["開いた格子を抜け、月見横丁へ", 0, 45.5],
];
export function delivery(scene, solids) {
  const lane = new T.Group();
  lane.name = "NightDeliveries";
  scene.add(lane);
  const steel = new T.MeshStandardMaterial({
    color: 0x475362,
    metalness: 0.68,
    roughness: 0.38,
  });
  const trim = new T.MeshStandardMaterial({ color: 0x96734c, metalness: 0.4 });
  const wood = new T.MeshStandardMaterial({ color: 0x98552c, roughness: 0.89 });
  const kraft = new T.MeshStandardMaterial({
    color: 0xc6965c,
    roughness: 0.92,
  });
  const paperTexture = new T.TextureLoader().load(kraftURL);
  paperTexture.colorSpace = T.SRGBColorSpace;
  const corrugated = new T.MeshStandardMaterial({map:paperTexture,roughness:.94});
  kraft.name = "Pine lid";
  const dark = new T.MeshStandardMaterial({ color: 0x302937 });
  const gold = new T.MeshStandardMaterial({
    color: 0xe3ab58,
    metalness: 0.54,
    roughness: 0.33,
  });
  const red = new T.MeshStandardMaterial({
    color: 0xef3719,
    emissive: 0x771506,
    roughness: 0.73,
  });
  steel.name = "Blued steel";
  wood.name = "Packing pine";
  const batches = new Map();
  function box(mat, x, y, z, w, h, d, group = lane) {
    if (!batches.has(group)) batches.set(group, new Map());
    const parts = batches.get(group);
    if (!parts.has(mat)) parts.set(mat, []);
    parts.get(mat).push(new T.BoxGeometry(w, h, d).translate(x, y, z));
  }
  function obstacle(x, z, w, d, top, base = 0) {
    const body = {
      x,
      z,
      w,
      d,
      top,
      h: top - base,
      y: (top + base) / 2,
      disabled: true,
    };
    solids.push(body);
    bodies.push(body);
    return body;
  }
  const bodies = [];
  for (const side of [-1, 1]) obstacle(side * 3.15, 55, 0.5, 18.4, 10);
  obstacle(2.88, 59.26, 0.29, 4.51, 2.62);
  obstacle(-2.84, 52.76, 0.36, 5.52, 2.68);
  for (const z of [58.88, 60.24]) obstacle(-2.56, z, 0.925, 1.31, 2.04);
  for (let i = 0; i < 3; i++) {
    const top = 0.62 * (i + 1);
    obstacle(
      2.0975,
      laneCenter + 0.25 - i * 1.52,
      1.435,
      1.24,
      top,
      top - 0.64,
    );
  }
  // Timber fish crates with slats, corner straps and nail heads.
  function crate(x, z, w, d, h) {
    obstacle(x, z, w, d, h);
    box(dark, x, h / 2, z, w - 0.05, h - 0.02, d - 0.05);
    for (const side of [-1, 1]) {
      for (let j = 0; j < Math.round(h / 0.19); j++) {
        const y = 0.095 + j * 0.19;
        box(wood, x, y, z + side * (d / 2 - 0.02), w, 0.176, 0.04);
        box(wood, x + side * (w / 2 - 0.02), y, z, 0.04, 0.176, d);
        for (const end of [-1, 1])
          box(
            steel,
            x + end * (w / 2 - 0.09),
            y,
            z + side * (d / 2 + 0.03),
            0.023,
            0.023,
            0.01,
          );
      }
      for (const end of [-1, 1])
        box(
          kraft,
          x + end * (w / 2 - 0.09),
          h / 2,
          z + side * (d / 2 + 0.01),
          0.112,
          h,
          0.032,
        );
    }
    // Folded corner straps and a recessed top seam around the load-bearing lid.
    for (const end of [-1,1]) {
      for (const side of [-1,1]) {
        const X=x+end*(w/2-.012), Z=z+side*(d/2-.012);
        box(steel,X,h/2,Z-side*.044,.029,h-.024,.111);
        box(steel,X-end*.044,h/2,Z,.111,h-.024,.029);
        for (const y of [.08,h-.08]) {
          box(trim,X+end*.018,y,Z-side*.048,.011,.027,.027);
          box(trim,X-end*.042,y,Z+side*.018,.027,.027,.011);
        }
      }
      box(wood,x,h-.073,z+end*(d/2+.005),w-.212,.028,.012);
    }
    for (let j = 0; j < 7; j++)
      box(kraft, x + ((j - 3) * w) / 7, h - 0.018, z, w / 7 - 0.008, 0.036, d);
  }
  crate(1.33, 58.69, 1.32, 0.99, 0.57);
  crate(1.33, 57.43, 1.47, 1.3, 1.14);
  for (const [x, w] of [
    [-2.4, 1],
    [-0.23, 1.66],
    [2.54, 0.94],
  ]) {
    obstacle(x, 57.45, w, 0.4, 2.34);
    box(dark, x, 1.17, 57.45, w, 2.34, 0.39);
    for (let i = 0; i < 12; i++)
      box(steel, x, 0.1 + 0.194 * i, 57.66, w, 0.17, 0.047);
    for (const s of [-1, 1])
      box(trim, x + s * (w / 2 - 0.04), 1.17, 57.7, 0.068, 2.35, 0.06);
  }
  box(wood, -1.48, 1.52, 57.45, 0.84, 1.64, 0.41);
  obstacle(-1.48, 57.45, 0.84, 0.41, 2.34, 0.7).cameraPass = true;
  const flap = new T.Group();
  lane.add(flap);
  flap.position.set(-1.48, 0.71, 57.675);
  box(corrugated, 0, -0.35, 0, 0.848, 0.7, 0.035, flap);
  box(trim, 0, -0.35, 0.02, 0.1, 0.69, 0.01, flap);
  for (let k = -1; k <= 1; k++)
    box(dark, 0.19 + k * 0.043, -0.34, 0.024, 0.014, 0.22, 0.008, flap);
  const paper = obstacle(-1.48, 57.45, 0.84, 0.4, 0.71);
  // Tie the service risers into the masonry with saddles and a header.
  box(steel, 3.96, 7.26, 47.65, 2.18, 0.11, 11);
  for (const z of [55.352, 52.23, 47.95, 45.85]) {
    box(steel, 2.93, 5.29, z, 0.32, 0.17, 0.21);
    box(dark, 2.783, 5.29, z, 0.04, 0.11, 0.16);
    for (let i = 0; i < 7; i++)
      box(
        steel,
        2.925,
        0.397 + i * 0.71,
        z + (i < 3 ? 0.22 : 0),
        0.19,
        0.024,
        0.04,
      );
  }
  for (const z of [52.908, 47.408]) {
    box(steel, 2.926, 2.424, z, 0.224, 0.112, 0.185);
    for (const y of [1, 2]) box(dark, 2.948, y, z, 0.139, 0.055, 0.077);
  }
  for (const z of [51.408, 45.908]) {
    box(dark, 2.978, 4.43, z, 0.073, 0.79, 1.19);
    for (let i = -4; i <= 4; i++)
      box(steel, 2.917, 4.43 + i * 0.08, z, 0.085, 0.029, 1.1);
    for (const side of [-1, 1])
      box(steel, 2.921, 4.43, z + side * 0.557, 0.105, 0.79, 0.052);
  }
  const shutter = new T.Group();
  shutter.name = "AlleyShutter";
  function lift(y) {
    shutter.position.y = y;
    shutter.scale.y = (4.08 - y) / 4.08;
  }
  lane.add(shutter);
  const lock = obstacle(0, 49.35, 6, 0.18, 4.15);
  for (let i = -17; i <= 17; i++)
    box(steel, i * 0.17, 2.04, 49.35, 0.036, 4.08, 0.055, shutter);
  for (const y of [0.08, 0.65, 2.9, 4.06])
    box(trim, 0, y, 49.35, 6, 0.088, 0.08, shutter);
  box(dark, 0, 4.17, 49.35, 6, 0.39, 0.46);
  for (const side of [-1, 1]) box(steel, side * 2.95, 2, 49.35, 0.14, 4, 0.158);
  box(steel, 0, 4.04, 49.59, 6, 0.052, 0.047);
  // Wall console, line housing and a fixed return pulley. The linkage
  // terminates at the stationary shutter header, clear of its moving bars.
  const anchor = new T.Vector3(2.2, 3.3, 52.56);
  box(steel, 2.2, 3.39, 50.95, 0.054, 0.056, 3.21);
  box(dark, 2.2, 3.69, 49.58, 0.17, 0.75, 0.14);
  box(trim, 2.2, 3.39, 49.58, 0.23, 0.18, 0.19);
  for (const z of [50.61, 52.56]) {
    box(steel, 2.61, 3.47, z, 0.91, 0.063, 0.086);
    box(dark, 2.975, 3.44, z, 0.155, 0.32, 0.23);
    for (const y of [3.33, 3.55]) box(trim, 2.89, y, z, 0.032, 0.039, 0.04);
    box(trim, 2.2, 3.413, z, 0.102, 0.124, 0.047);
  }
  box(dark, 2.2, 3.384, 52.56, 0.163, 0.188, 0.201);
  for (const x of [2.113, 2.287]) {
    box(steel, x, 3.39, 52.56, 0.023, 0.21, 0.227);
    box(gold, x, 3.39, 52.56, 0.052, 0.052, 0.052);
  }
  box(gold, 2.2, 3.3, 52.56, 0.078, 0.087, 0.075);
  const setCord = pullCord(
    lane,
    "Alley",
    anchor,
    red,
    gold,
    0.104,
    0.018,
    0.013,
  );
  let released = -Infinity;
  const grip = new T.Vector3(),
    paw = new T.Vector3();
  function hang(step, t, cat) {
    const elapsed = t - released;
    const sway = Math.sin(t * 3.4) * (step === 4 ? 0.126 : 0.026);
    grip.set(anchor.x + sway, 1.75 + 0.32 * sway * sway, anchor.z);
    if (elapsed >= 0 && elapsed < 0.78 && cat) {
      const drop = T.MathUtils.smoothstep(elapsed, 0.14, 0.35);
      if (elapsed <= 0.37)
        pullPoint(paw, drop).applyQuaternion(cat.quaternion).add(cat.position);
      grip.lerp(
        paw,
        T.MathUtils.smoothstep(elapsed, 0, 0.155) *
          (1 - T.MathUtils.smoothstep(elapsed, 0.37, 0.78)),
      );
    }
    setCord(grip.x, grip.y, grip.z);
  }
  const traces = new T.Group();
  lane.add(traces);
  const ink = new T.MeshBasicMaterial({
    color: 0xffcc79,
    transparent: true,
    depthWrite: false,
  });
  const prints = [];
  for (let i = 0; i < 22; i++) {
    const u = i / 21,
      x = -1.53 + 0.13 * Math.sin(i * 1.6),
      z = 62.4 - u * 8.6;
    for (let k = -2; k <= 2; k++) {
      const pad = k === 0;
      prints.push(
        new T.SphereGeometry(1, 10, 6)
          .scale(pad ? 0.057 : 0.015, 0.003, pad ? 0.042 : 0.021)
          .translate(
            x + 0.028 * k,
            0.009,
            z - (pad ? 0 : 0.07 - Math.abs(k) * 0.009),
          ),
      );
    }
  }
  traces.add(new T.Mesh(mergeGeometries(prints), ink));
  for (const [group, mats] of batches)
    for (const [mat, parts] of mats)
      group.add(new T.Mesh(mergeGeometries(parts), mat));
  const lights = [
    [-1.7, 1.6, 59.5, 0x60cafa],
    [2, 2.2, 58.6, 0xff6497],
    [-1.7, 2.2, 52, 0xff7031],
  ].map(([x, y, z, c]) => {
    const l = new T.PointLight(c, 0, 6);
    l.position.set(x, y, z);
    scene.add(l);
    return l;
  });
  function reset(sim, enabled, step) {
    for (const obj of bodies) sim.enable(obj, enabled);
    if (enabled && step >= 3) sim.enable(paper, false);
    if (enabled && step >= 5) sim.enable(lock, false);
    flap.rotation.x = paper.disabled ? Math.PI / 2 : 0;
    lift(lock.disabled ? 3.5 : 0);
    for (const light of lights) light.intensity = 0;
    released = -Infinity;
    hang(step, 0);
    lane.visible = enabled;
    traces.visible = false;
  }
  function update(sim, step, t, dt, scent, cat) {
    const z = sim.p.z;
    lane.visible = z > 18;
    for (const light of lights)
      light.intensity =
        7 * (1 - T.MathUtils.smoothstep(Math.abs(z - light.position.z), 4, 8));
    traces.visible = scent > t;
    ink.opacity = Math.min(1, scent - t) * (0.65 + 0.25 * Math.sin(t * 4));
    if (step >= 3 && !paper.disabled) sim.enable(paper, false);
    flap.rotation.x = T.MathUtils.damp(
      flap.rotation.x,
      paper.disabled ? Math.PI / 2 : 0,
      12,
      dt,
    );
    hang(step, t, cat);
    if (step === 5) lift(Math.min(3.5, shutter.position.y + dt * 2.4));
    if (!lock.disabled && shutter.position.y > 2.5) sim.enable(lock, false);
  }
  return {
    pull(t, cat) {
      released = t;
      paw.copy(grip);
      cat.rotation.y =
        Math.atan2(cat.position.x - grip.x, cat.position.z - grip.z) - 0.24;
    },
    gesture(t) {
      const elapsed = t - released;
      if (elapsed >= 0.54) return null;
      const f = T.MathUtils.smoothstep(elapsed, 0.14, 0.35);
      return {
        weight:
          T.MathUtils.smoothstep(elapsed, 0, 0.155) *
          (1 - T.MathUtils.smoothstep(elapsed, 0.37, 0.54)),
        drop: f,
      };
    },
    reset,
    update,
    tear(sim) {
      sim.enable(paper, false);
    },
    paper,
  };
}
