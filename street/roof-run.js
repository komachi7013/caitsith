import { roofGust } from "./wind.js";
import { bolts } from "./fasteners.js";
import { pullCord } from "./pull-cord.js";
import * as T from "three";
import roofs from "./roofs.json";

const tower = roofs[2],
  lip = roofs[5],
  landing = roofs[6];
const run = lip.edge - landing.front,
  drop = lip.y - landing.y;
const angle = -Math.atan2(drop, run),
  length = Math.hypot(run, drop);
const ease = T.MathUtils.smoothstep;
const { sin, cos, PI } = Math;
const stairRun = (landing.edge - landing.foot) / landing.steps;
const stairRise = landing.y / (landing.steps + 1);
export const fireEscape = {
  start: landing.foot,
  end: landing.edge,
  // The body moves continuously while paws land on the individual treads.
  height(z) {
    return T.MathUtils.clamp((z - this.start) * landing.y / (this.end - this.start), 0, landing.y);
  },
};
export function treadHeight(z) {
  const index = Math.ceil((z - landing.foot) / stairRun);
  return T.MathUtils.clamp(index * stairRise, 0, landing.y);
}
export function deckHeight(z) {
  if (z > lip.edge + 1e-6) return lip.y;
  if (z < landing.front - 1e-6) return landing.y;
  return lip.y + 0.018 - drop * (lip.edge - z) / run;
}
export function roofRun(scene, hit, box, plain, light) {
  const metal = 0x647887,
    black = 0x21303b,
    yellow = 0xffac37,
    aqua = 0x60e6ef;
  // The duct screens a second take-off lane beside the tank.
  const screen = hit(0.78, 6.45, 37.9, 0.14, 1.58, 3.82);
  box(black, screen.x, screen.y, screen.z, 0.1, screen.h, screen.d);
  for (let i = 0; i < 13; i++)
    box(metal, 0.78, 5.73 + i * 0.121, 37.9, 0.15, 0.052, 3.82);
  for (const z of [36.02, 37.9, 39.78])
    box(metal, 0.78, 6.45, z, 0.18, 1.6, 0.064);
  for (let i = 0; i < 9; i++)
    for (const sign of [-1, 1])
      box(
        aqua,
        1.39 + sign * 0.084,
        5.675,
        40.5 - i * 0.51,
        0.033,
        0.012,
        0.24,
        light,
        0,
        sign * 0.8,
      );
  // A sagging antenna line with pegged towels. Displace each row about
  // the line so the cloth stays pinned even at peak gust.
  const line = new T.Mesh(
    new T.PlaneGeometry(5.4, 0.022, 44, 1),
    new T.MeshStandardMaterial({ color: metal, side: T.DoubleSide }),
  );
  scene.add(line);
  for (const x of [-3.1, 2.3]) {
    box(metal, x, 7.25, 32.92, 0.042, 1.9, 0.042);
    hit(x, 7.25, 32.92, 0.05, 1.9, 0.05);
  }
  line.name = "Roof clothesline";
  const clips = new T.InstancedMesh(
    new T.BoxGeometry(0.032, 0.106, 0.042),
    new T.MeshStandardMaterial({ color: 0xd2af76, roughness: 0.76 }),
    8,
  );
  clips.name = "Roof clothes pegs";
  clips.frustumCulled = false;
  clips.material.transparent = true;
  clips.instanceMatrix.setUsage(T.DynamicDrawUsage);
  line.add(clips);
  const clipPose = new T.Matrix4();
  const fabrics = [line];
  for (let j = 0; j < 4; j++) {
    const cloth = new T.Mesh(
      new T.PlaneGeometry(0.64, 0.78, 12, 10),
      new T.MeshStandardMaterial({
        color: [0x72abd8, 0xffe1b2, 0xf67954, 0xfff4e2][j],
        side: T.DoubleSide,
      }),
    );
    cloth.name = "Roof towel " + j;
    scene.add(cloth);
    fabrics.push(cloth);
  }
  for (const f of fabrics) {
    f.material.transparent = true;
    f.frustumCulled = false;
    f.geometry.attributes.position.setUsage(T.DynamicDrawUsage);
  }
  function flutter(t, w, z) {
    fabrics.forEach((mesh, i) => {
      const geo = mesh.geometry,
        { position, uv } = geo.attributes;
      mesh.material.opacity = ease(z, 31.5, 33.1) * (1 - ease(z, 49, 54));
      if (!i) clips.material.opacity = mesh.material.opacity;
      mesh.visible = mesh.material.opacity > 0.01;
      if (!mesh.visible) return;
      const wire = line.geometry.attributes.position;
      for (let j = 0; j < position.count; j++) {
        const u = uv.getX(j),
          v = 1 - uv.getY(j),
          x = i ? -2.97 + i * 0.86 + (u - 0.5) * 0.64 : -3.1 + u * 5.4;
        const slack = 1 - ((x + 0.4) / 2.7) ** 2;
        // Follow the actual piecewise-linear wire, including its sag.
        const at = ((x + 3.1) / 5.4) * 44;
        const k = Math.floor(at);
        const f = at - k;
        const a =
          roofGust(t - v * (0.15 + i * 0.032)) *
            (1.13 + 0.16 * sin(t * 8 + x * 4 - v * 5)) +
          0.06 * sin(t * 4 + x * 3);
        if (!i) {
          position.setXYZ(
            j,
            x - 0.13 * w * slack,
            8.2 - 0.15 * slack - 0.022 * v,
            32.92 + slack * (0.025 + 0.13 * w) * sin(t * 4 + x),
          );
          continue;
        }
        const h = v * (i === 3 ? 0.94 : 0.7);
        const X = T.MathUtils.lerp(wire.getX(k), wire.getX(k + 1), f);
        const Y = T.MathUtils.lerp(wire.getY(k), wire.getY(k + 1), f) - 0.011;
        const Z = T.MathUtils.lerp(wire.getZ(k), wire.getZ(k + 1), f);
        position.setXYZ(
          j,
          X - h * sin(a),
          Y - h * cos(a),
          Z + h * (0.06 * sin(u * 20) + 0.14 * w * sin(t * 10 - v * 6)),
        );
        if (j === 1 || j === 11) {
          clipPose.makeRotationZ(-a * 0.45).setPosition(X, Y, Z);
          clips.setMatrixAt((i - 1) * 2 + (j === 11 ? 1 : 0), clipPose);
        }
      }
      position.needsUpdate = true;
      geo.computeVertexNormals();
    });
    if (line.visible) clips.instanceMatrix.needsUpdate = true;
  }
  const leaf = new T.Group();
  leaf.position.set(0, lip.y + 0.018, lip.edge);
  scene.add(leaf);
  const panel = (col, x, y, z, w, h, d, m = plain) =>
    box(col, x, y, z, w, h, d, m, 0, 0, 0, leaf);
  panel(metal, 0, -0.045, -length / 2, 2.68, 0.082, length);
  for (let i = 0; i < 13; i++)
    panel(black, 0, 0, (-(i + 0.5) * length) / 13, 2.49, 0.009, 0.024);
  for (const s of [-1, 1]) {
    panel(yellow, s * 1.27, 0.008, -length / 2, 0.105, 0.02, length);
    panel(black, s * 0.94, -0.098, -length / 2, 0.096, 0.07, length);
    for (let i = 0; i < 6; i++)
      panel(
        black,
        s * 1.27,
        0.02,
        (-(i + 0.5) * length) / 6,
        0.109,
        0.005,
        0.068,
      );
    box(metal, s * 1.08, lip.y + 0.038, lip.edge + 0.05, 0.32, 0.085, 0.15);
  }
  const fixings = [];
  for (const s of [-1, 1]) {
    for (let j = 0; j < 13; j++)
      fixings.push([s * 1.17, 0, (-(j + 0.5) * length) / 13]);
    const pin = new T.Mesh(
      new T.CylinderGeometry(0.052, 0.052, 0.33, 24),
      new T.MeshStandardMaterial({ color: metal, metalness: 0.48 }),
    );
    pin.rotation.z = PI / 2;
    pin.position.set(1.08 * s, -0.015, 0);
    leaf.add(pin);
  }
  bolts(leaf, fixings, 0.017);
  // The top face of the Rapier slab follows the hinge-to-landing slope.
  const slab = hit(
    0,
    (lip.y + landing.y) / 2 + 0.018 - 0.04 * cos(angle),
    lip.edge - run / 2 - 0.04 * sin(angle),
    2.68,
    0.08,
    length,
  );
  Object.assign(slab, {
    slope: angle,
    surface: deckHeight,
    tread: true,
    disabled: true,
    cameraPass: true,
  });
  const upright = hit(0, lip.y + length / 2, lip.edge, 2.68, length, 0.11);
  const reel = new T.Group();
  reel.position.set(1.92, 5.69, 18.55);
  scene.add(reel);
  box(black, 2.045, 5.62, 18.55, 0.23, 0.98, 0.41);
  hit(2.045, 5.62, 18.55, 0.23, 0.98, 0.41);
  const rim = new T.MeshStandardMaterial({ color: yellow });
  const hub = new T.MeshStandardMaterial({
    color: black,
    roughness: 0.48,
    metalness: 0.53,
  });
  function drumPart(x, r, width, m) {
    const part = new T.Mesh(new T.CylinderGeometry(r, r, width, 40), m);
    part.rotation.z = PI / 2;
    part.position.x = x;
    reel.add(part);
  }
  drumPart(0, 0.127, 0.25, hub);
  for (const s of [-1, 1]) {
    drumPart(s * 0.125, 0.21, 0.025, rim);
    drumPart(s * 0.142, 0.085, 0.025, hub);
    drumPart(s * 0.16, 0.043, 0.03, rim);
  }
  bolts(
    reel,
    Array.from({ length: 6 }, (_, i) => [
      -0.154,
      0.064 * cos((i * PI) / 3),
      0.064 * sin((i * PI) / 3),
      -1,
      0,
      0,
    ]),
    0.012,
  );
  const wound = new T.CatmullRomCurve3(
    Array.from({ length: 161 }, (_, i) => {
      const a = (i * PI) / 10;
      return new T.Vector3(
        -0.1 + (i * 0.2) / 160,
        0.138 * cos(a),
        0.138 * sin(a),
      );
    }),
  );
  reel.add(
    new T.Mesh(
      new T.TubeGeometry(wound, 208, 0.013, 8, false),
      new T.MeshStandardMaterial({ color: 0xcb4023, roughness: 0.61 }),
    ),
  );
  const lead = new T.Group();
  scene.add(lead);
  const red = new T.MeshStandardMaterial({
    color: 0xff4c16,
    emissive: 0x852204,
  });
  const setCord = pullCord(
    lead,
    "Reel",
    new T.Vector3(1.82, 5.69, 18.55),
    red,
    rim,
    0.114,
    0.023,
    0.017,
  );
  setCord(1.67, 5.46, 18.55);
  // Keep the cable chase on saddles and terminate it inside the winch.
  box(black, 1.72, 5.19, 17.69, 0.06, 0.06, 1.68);
  box(black, 1.87, 5.19, 18.53, 0.35, 0.065, 0.064);
  for (const z of [16.92, 17.68, 18.44])
    box(metal, 1.72, 5.152, z, 0.142, 0.052, 0.064);
  const signal = new T.Mesh(
    new T.SphereGeometry(0.069),
    new T.MeshBasicMaterial(),
  );
  signal.position.set(2, 6.14, 18.55);
  scene.add(signal);
  let elapsed = -1,
    open = false,
    wind = 0,
    brace = 0;
  function pose() {
    leaf.rotation.x = T.MathUtils.lerp(
      PI / 2,
      angle,
      ease(elapsed, 0.38, 1.65),
    );
    reel.rotation.x = elapsed < 0 ? 0 : elapsed * 9;
    lead.visible = !open;
    setCord(1.67 - 0.24 * sin(PI * ease(elapsed, 0, 0.59)), 5.46, 18.55);
    signal.material.color.set(open ? aqua : 0xff5314);
  }
  return {
    get open() {
      return open;
    },
    get wind() {
      return wind;
    },
    get elapsed() {
      return elapsed;
    },
    reset(sim, lowered) {
      for (const mesh of fabrics) mesh.visible = false;
      elapsed = lowered ? 1.65 : -1;
      open = lowered;
      brace = 0;
      sim.enable(slab, open);
      sim.enable(upright, !open);
      pose();
    },
    action(p) {
      return (
        elapsed < 0 &&
        Math.abs(p.y - lip.y) < 0.09 &&
        p.x < 1.67 &&
        Math.hypot(p.x - 1.67, p.z - 18.55) < 0.86
      );
    },
    pull() {
      elapsed = 0;
    },
    step(t, p, dt, sim) {
      wind = roofGust(t);
      if (p.z > 29 && p.z < 54) flutter(t, wind, p.z);
      else for (const mesh of fabrics) mesh.visible = false;
      brace = Math.max(0, brace - dt);
      if (elapsed < 0 || open) return;
      elapsed = Math.min(1.65, elapsed + dt);
      pose();
      if (elapsed === 1.65) {
        open = true;
        sim.enable(upright, false);
        sim.enable(slab, true);
        return true;
      }
    },
    before(sim, dir, jump) {
      const { p } = sim;
      if (!sim.motion.air)
        sim.motion.crosswind =
          p.z >= tower.edge && p.z < tower.edge + 1.65 && p.x < 0.78 ? wind : 0;
      if (
        jump &&
        !sim.motion.air &&
        p.z >= tower.edge &&
        p.z < tower.edge + 1.65 &&
        p.x < 0.78 &&
        dir.z < -0.3 &&
        wind > 0.38
      ) {
        brace = 0.34;
        return false;
      }
      return jump;
    },
    animate(m, p) {
      if (brace > 0) m.load = Math.max(m.load, 0.85 * sin((PI * brace) / 0.34));
      m.lean = m.air ? -0.24 * (m.crosswind || 0) : 0;
      m.tilt = p.z > 35 && p.z < 40 && p.x < 0.78 ? wind * 0.13 : 0;
      if (elapsed >= 0 && elapsed < 0.72) {
        m.swat = sin((PI * elapsed) / 0.72) ** 2;
        m.nod = 0.38 * m.swat;
      }
    },
    hint(p) {
      if (p.z > 35.8 && p.z < 42.1) {
        if (p.x > 0.9 && p.x < 2.36)
          return "風よけの内側　青い矢印の先からジャンプ";
        if (p.z > 39.85) return "右の青い矢印は風よけの道";
        return wind > 0.38
          ? "横風が強い　洗濯物が垂れるまで待とう"
          : "風がやんだ　前へジャンプ";
      }
      if (p.z >= 15.95 && p.z <= 21.08)
        return open
          ? "スミと並んで点検板を渡ろう"
          : elapsed >= 0
            ? "点検板が下りていく"
            : "右の室外機の赤いひもを探そう";
    },
  };
}
