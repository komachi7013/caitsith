import { airTime, slipstream, windGLSL } from "../street/wind.js";
import { bolts } from "../street/fasteners.js";
import * as T from "three";
const { sin, cos, PI } = Math;
const smooth = T.MathUtils.smoothstep;
const near = (p, x, z, r) => Math.hypot(p.x - x, p.z - z) < r;
const turnTo = (root, a, dt) => {
  const diff = a - root.rotation.y;
  root.rotation.y += T.MathUtils.clamp(
    Math.atan2(sin(diff), cos(diff)),
    -dt * 6,
    dt * 6,
  );
};

export function firstLight(scene, hit, box, rod, label, plain, light) {
  const steel = 0x355264,
    dark = 0x18292f,
    brass = 0xc58839;
  const V = T.Vector3;
  // A low longitudinal divider leaves the two cats in sight of each other.
  for (const y of [0.15, 0.58]) box(steel, 0, y, -18, 0.055, 0.045, 7.8);
  for (let i = 0; i <= 10; i++)
    box(steel, 0, 0.29, -14.1 - i * 0.78, 0.065, 0.58, 0.065);
  hit(0, 0.72, -18, 0.065, 1.44, 7.8).cameraPass = true;
  function hatch(x, z) {
    const leaf = new T.Group();
    leaf.position.set(x, 0, z);
    scene.add(leaf);
    const part = (c, u, y, w, h, d) =>
      box(c, u, y, 0, w, h, d, plain, 0, 0, 0, leaf);
    part(dark, 0, 0.71, 1.32, 1.04, 0.064);
    for (let i = 0; i < 10; i++)
      part(steel, 0, 0.26 + i * 0.099, 1.27, 0.072, 0.088);
    for (const s of [-1, 1]) {
      box(steel, x + s * 0.642, 1.19, z, 0.063, 2.38, 0.115);
      part(brass, s * 0.572, 0.71, 0.095, 1.04, 0.105);
      for (let j = 0; j < 5; j++)
        part(dark, s * 0.572, 0.28 + j * 0.2, 0.098, 0.084, 0.11);
    }
    box(steel, x, 2.42, z, 1.37, 0.1, 0.14);
    part(brass, 0, 0.21, 1.29, 0.054, 0.105);
    const studs = [];
    for (const side of [-1, 1]) {
      for (let j = 0; j < 5; j++)
        studs.push([side * 0.572, 0.28 + j * 0.2, 0.055, 0, 0, 1]);
      for (const depth of [-0.064, 0.064])
        box(dark, x + side * 0.645, 1.19, z + depth, 0.095, 2.38, 0.016);
    }
    bolts(leaf, studs, 0.023);
    const lamp = new T.Mesh(
      new T.BoxGeometry(0.32, 0.06, 0.13),
      new T.MeshBasicMaterial(),
    );
    lamp.position.set(0, 1.15, 0);
    leaf.add(lamp);
    const door = hit(x, 1, z, 1.32, 2, 0.1);
    return {
      set(sim, v) {
        leaf.position.y = 1.15 * smooth(v, 0, 1);
        lamp.material.color.set(v > 0 ? 0x72efff : 0xff6c36);
        if (door.disabled !== (v === 1)) sim.enable(door, v !== 1);
      },
    };
  }
  const first = hatch(0.7, -16.76),
    second = hatch(-0.7, -19.34);
  const pads = [
    [-0.7, -18.14],
    [0.7, -20.36],
  ].map(([x, z]) => {
    box(dark, x, 0.022, z, 0.95, 0.042, 1.08);
    const base = hit(x, 0.026, z, 0.95, 0.052, 1.08);
    base.tread = true;
    const panel = new T.Group();
    scene.add(panel);
    panel.position.set(x, 0.052, z);
    // Keep the fixed capsule proxy, but solve toe contact against the
    // brass ribs as they sink with the pressure plate.
    base.pad = panel;
    box(steel, 0, 0, 0, 0.84, 0.027, 0.94, plain, 0, 0, 0, panel);
    for (let j = -3; j <= 3; j++)
      box(
        brass,
        0,
        0.019,
        j * 0.127,
        0.72,
        0.011,
        0.045,
        plain,
        0,
        0,
        0,
        panel,
      );
    bolts(
      panel,
      [-1, 1].flatMap((s) => [-1, 1].map((t) => [s * 0.38, 0.013, t * 0.43])),
      0.019,
    );
    // Raised opposing chevrons are pressed into the seven moving treads.
    for (let i = -3; i <= 3; i++)
      for (let j = -6; j <= 6; j++)
        box(
          dark,
          j * 0.051,
          0.0245,
          i * 0.127,
          0.008,
          0.002,
          0.039,
          plain,
          0,
          j % 2 ? 0.59 : -0.59,
          0,
          panel,
        );
    for (const s of [-1, 1])
      box(0xffb641, x + s * 0.447, 0.054, z, 0.034, 0.025, 1, light);
    return panel;
  });
  const trail = new T.Group();
  scene.add(trail);
  for (let i = 0; i < 6; i++)
    for (const s of [-1, 1])
      box(
        0x6cefff,
        0.7 + s * 0.081,
        0.014,
        -17.18 - i * 0.41,
        0.036,
        0.013,
        0.244,
        light,
        0,
        s * 0.82,
        0,
        trail,
      );
  // The two paths skirt the station garden, within the platform fence.
  box(0x725140, 0, 0.28, -34.73, 1.28, 0.56, 2.32);
  box(0x423729, 0, 0.575, -34.73, 1.18, 0.036, 2.23);
  for (const s of [-1, 1]) {
    box(0x986c47, s * 0.64, 0.57, -34.73, 0.08, 0.087, 2.39);
    for (let i = 0; i < 6; i++)
      box(steel, s * 0.655, 0.285, -33.68 - i * 0.41, 0.049, 0.57, 0.06);
  }
  hit(0, 0.3, -34.73, 1.36, 0.6, 2.4);
  label("← 駅舎　　柵沿い →", 0, 0.32, -33.552, 1.19, 0.29);
  // A dropped ticket under the eaves, or loose seed heads caught in the fence.
  box(0x51352c, -2.66, 1.05, -34.48, 0.13, 2.1, 3.5);
  hit(-2.66, 1.05, -34.48, 0.13, 2.1, 3.5);
  box(0x45362d, -1.72, 2.17, -34.48, 2.1, 0.14, 3.64);
  hit(-1.72, 2.17, -34.48, 2.1, 0.14, 3.64);
  for (let i = 0; i < 11; i++)
    box(0x9f693b, -2.57, 1.02, -32.98 - i * 0.306, 0.075, 2.04, 0.068);
  for (let i = 0; i < 14; i++)
    box(steel, 2.59, 0.46, -32.95 - i * 0.261, 0.045, 0.92, 0.055);
  for (const h of [0.16, 0.88]) box(steel, 2.59, h, -34.64, 0.078, 0.074, 3.55);
  hit(2.59, 0.46, -34.64, 0.12, 0.92, 3.55).cameraPass = true;
  const ticket = new T.Group();
  scene.add(ticket);
  box(0xffe2ac, 0, 0.006, 0, 0.35, 0.009, 0.17, light, 0, 0, 0, ticket);
  for (const x of [-0.135, 0.112])
    box(0x77463a, x, 0.013, 0, 0.016, 0.006, 0.17, plain, 0, 0, 0, ticket);
  for (let j = 0; j < 3; j++)
    box(
      steel,
      -0.014,
      0.013,
      0.044 * j - 0.05,
      0.17 - 0.04 * j,
      0.004,
      0.013,
      plain,
      0,
      0,
      0,
      ticket,
    );
  for (let i = 0; i < 16; i++) {
    const u = 2.23 + 0.14 * sin(i * 8),
      z = -34.4 + 0.36 * cos(i * 6.77);
    rod(
      new V(u, 0, z),
      new V(u - 0.22, 0.36 + 0.12 * sin(i), z),
      0.015,
      0x98a454,
    );
    box(
      0xffcf77,
      u - 0.22,
      0.36 + 0.12 * sin(i),
      z,
      0.044,
      0.145,
      0.032,
      plain,
      0,
      0,
      0.62,
    );
  }
  const seeds = new T.Group();
  scene.add(seeds);
  const grass = new T.Group();
  grass.position.x = -1.27;
  scene.add(grass);
  const tips = new T.Group();
  scene.add(tips);
  // Stalk and seed head share an XZ pivot. Positions are still in unit
  // cube space at begin_vertex, so undo the batch scale after rotating.
  const stems = plain.clone();
  stems.onBeforeCompile = shader => {
    shader.uniforms.airTime = airTime;
    shader.vertexShader = windGLSL + shader.vertexShader.replace(
      "#include <begin_vertex>", `#include <begin_vertex>
      vec3 anchor = instanceMatrix[3].xyz;
      vec2 gust = airflow(anchor.xz, .19, 0.);
      float tilt = -.52*gust.x + .09*sin(airTime*4.1+anchor.z*2.);
      vec2 sizeXY = vec2(instanceMatrix[0].x,instanceMatrix[1].y);
      vec2 local = position.xy*sizeXY + vec2(0.,anchor.y);
      vec2 bent = mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*local;
      transformed.xy += (bent-local)/sizeXY;`);
  };
  for (let i = 0; i < 46; i++) {
    const x = 0.22 * sin(i * 12.37),
      z = 0.25 * cos(i * 6.61);
    box(
      0xfce098,
      x,
      0.045,
      z,
      0.015,
      0.021,
      0.078,
      plain,
      0,
      i * 1.8,
      0.46,
      seeds,
    );
    const h = 0.16 + 0.19 * (0.5 + 0.5 * sin(i * 3.26));
    const u = x,
      w = -40.4 - (i % 9) * 0.47 + z;
    box(0x97a64b, u, h / 2, w, 0.015, h, 0.018, stems, 0, 0, 0, grass);
    box(0xfad37b, u, h, w, 0.036, 0.085, 0.032, stems, 0, 0, 0, grass);
    if (i % 3 === 0)
      box(
        0xffecac,
        u - 1.02,
        0.34 + 0.07 * sin(i),
        w,
        0.022,
        0.02,
        0.046,
        light,
        0,
        i,
        0,
        tips,
      );
  }
  // Twisted boughs leave a single low saddle in the trunk.
  for (const [x, w] of [
    [-2.61, 1.78],
    [1.54, 3.82],
  ]) {
    hit(x, 0.93, -45.3, w, 1.86, 0.49);
  }
  let elapsed,
    called,
    left,
    right,
    replied,
    stopped,
    path,
    guide,
    answer,
    ending,
    nap;
  function reset(sim, stage) {
    elapsed = 0;
    called = stage > 18;
    left = right = called ? 1 : 0;
    replied = called;
    stopped = stage >= 20;
    path = null;
    guide = false;
    answer = 0;
    ending = null;
    nap = 0;
    first.set(sim, left);
    second.set(sim, right);
    for (const pad of pads) pad.position.y = called ? 0.028 : 0.052;
    trail.visible = false;
    ticket.position.set(-1.66, .001, -34.56);
    ticket.rotation.x = 0;
    ticket.rotation.y = 0.34;
    ticket.visible = true;
    seeds.visible = grass.visible = tips.visible = false;
  }
  function step(stage, p, dt, sim, cat, arrival, fx) {
    elapsed += dt;
    if (stage === 18) {
      if (called && cat.z <= -17.96) {
        if (!replied) {
          replied = true;
          fx.reply();
          fx.say("スミが踏み板に乗った。青い矢印をたどろう。", 2.2);
        }
        left = Math.min(1, left + dt * 1.38);
      }
      if (
        left === 1 &&
        right === 0 &&
        near(p, 0.7, -20.36, 0.59) &&
        !sim.motion.air &&
        p.y < 0.16
      ) {
        right = 0.001;
        fx.tone(328, 0.29, 650);
        fx.say("カチッ。向こうの扉も開いた。", 2);
      }
      if (right > 0) right = Math.min(1, right + dt * 1.38);
      first.set(sim, left);
      second.set(sim, right);
      pads[0].position.y = left > 0 ? 0.028 : 0.052;
      pads[1].position.y = right > 0 ? 0.028 : 0.052;
    }
    trail.visible = stage === 18 && left > 0 && right === 0;
    stopped = arrival >= 3.6;
    if (stage === 20) {
      const wake = slipstream.value.y * (1 - smooth(Math.abs(slipstream.value.x - 4.765 - ticket.position.z), 9, 14));
      const flutter = .5 + .5 * sin(airTime.value * 3.2 + .7 * sin(airTime.value * 5));
      ticket.rotation.x = (.15 + .47 * wake) * flutter;
      ticket.position.y = .001 + .085 * sin(ticket.rotation.x);
      if (path === "hall" && ticket.position.x > -2.36) {
        ticket.position.x = Math.max(-2.36, ticket.position.x - dt);
        ticket.rotation.y += dt * 3;
      }
    }
    seeds.visible = (stage === 19 && stopped) || (stage === 20 && !path);
    if (seeds.visible)
      seeds.position.set(
        stage === 19 ? 0.88 : 0,
        0.013 + 0.02 * sin(elapsed * 4),
        stage === 19 ? -30.92 : -32.88,
      );
    grass.visible = stage >= 20 && p.z < -30;
    tips.visible = stage === 21 && guide;
    tips.position.y = 0.14 + 0.09 * sin(elapsed * 4);
    if (answer > 0 && (answer -= dt) <= 0) {
      fx.reply();
      fx.say("ミャア。左の穂が、倒木の低いところまで続いている。", 3);
    }
    if (ending) ending.age += dt;
    if (nap) nap += dt;
  }
  function action(p, stage) {
    if (p.y > 0.17) return;
    if (stage === 18 && !called && p.z < -14.82 && p.x > 0)
      return "扉の隙間からスミを呼ぶ";
    if (stage === 19 && stopped && near(p, 1, -30.98, 1.34))
      return "ベンチの下の匂いを嗅ぐ";
    if (stage === 20 && !path && p.z < -33.35 && Math.abs(p.x) > 0.75)
      return p.x < 0 ? "落ちた切符の匂いを嗅ぐ" : "柵に絡んだ穂の匂いを嗅ぐ";
    if (stage === 21 && !guide && p.z < -40 && p.z > -45)
      return "スミに道を聞く";
  }
  function guard(p, stage) {
    if (stage === 18) {
      if (p.z < -11.3 && p.z > -22.18)
        p.x = Math.max(
          p.x,
          T.MathUtils.lerp(-2.12, 0.36, smooth(-p.z, 11.3, 13.85)),
        );
      if (right < 1) p.z = Math.max(-20.74, p.z);
    }
    if (stage === 19) p.z = Math.max(-32.34, p.z);
    if (stage === 20) {
      p.z = Math.max(path ? -40.09 : -35.09, p.z);
    }
  }
  function goal(p, stage) {
    if (stage === 18)
      return !called
        ? ["月見川の右の点検扉へ", 0.7, -16.3]
        : left < 1
          ? ["スミの返事を待つ", -0.7, -18.14]
          : right === 0
            ? ["青い矢印の先の踏み板に乗る", 0.7, -20.36]
            : ["二匹で月見川を渡る", 0.68, -23.6];
    if (stage === 19)
      return [
        stopped
          ? "青いベンチの下を調べる"
          : "始発が止まるのを待ち、青いベンチへ",
        0.96,
        -30.54,
      ];
    if (stage === 20 && !path)
      return ["駅舎の切符か柵の穂を調べる", p.x < 0 ? -1.66 : 2.14, -34.5];
    if (stage === 21)
      return [
        guide ? "金色の穂を追って倒木を越える" : "草の揺れを読むか、スミを呼ぶ",
        -1,
        -44.7,
      ];
  }
  return {
    reset,
    step,
    action,
    guard,
    goal,
    sniff(p) {
      path = p.x < 0 ? "hall" : "fence";
    },
    get path() {
      return path;
    },
    get ready() {
      return right === 1;
    },
    get called() {
      return called;
    },
    guideFloor(z) {
      const dz = Math.abs(z + 18.14);
      return (pads[0].position.y + .0245) * (1 - smooth(dz, 0.4, 0.74));
    },
    get stop() {
      return right === 1 ? -25.5 : called ? -18.14 : -16.48;
    },
    call(stage) {
      if (stage === 18) called = true;
      else {
        guide = true;
        answer = 0.63;
      }
    },
    get guided() {
      return guide;
    },
    get ending() {
      return ending;
    },
    get nap() {
      return nap;
    },
    begin(p, cat, morning = { index: 0 }) {
      ending = {
        morning,
        age: 0,
        offset: cat.clone().sub(p),
        side: cat.x >= p.x ? 1 : -1,
      };
    },
    get settled() {
      return ending && ending.age >= 4.1 && !nap;
    },
    sleep() {
      nap = 0.001;
    },
    release() {
      ending = null;
      nap = 0;
    },
  };
}

// Preserve the approach direction at the moment of contact. Swing the
// companion around the player on an arc before both look east.
export function greet(pair, p, hero, sumi, dt, t, sleeping) {
  const { age, offset, side, morning = {} } = pair;
  const friends = morning.index & 1;
  const lights = morning.index & 2;
  const from = Math.atan2(offset.x, offset.z);
  const theta = T.MathUtils.lerp(
    from,
    (side * PI) / 2,
    smooth(age, 1.94, 3.38),
  );
  const radius =
    T.MathUtils.lerp(
      Math.hypot(offset.x, offset.z),
      1.1,
      smooth(age, 0.44, 1.46),
    ) -
    0.39 * smooth(age, 2.04, 3.35) -
    (friends ? smooth(age, .64, 1.55) * (.095 - .04 * smooth(age, 2, 3)) : 0);
  const cat = sumi.root,
    old = cat.position.clone();
  cat.position.set(p.x + radius * sin(theta), 0.007, p.z + radius * cos(theta));
  const pace = cat.position.distanceTo(old) / dt;
  turnTo(hero, age < 2.03 ? theta + PI : 0, dt);
  const stride = old.sub(cat.position);
  turnTo(
    cat,
    age < 1.93 ? theta : pace > 0.023 ? Math.atan2(stride.x, stride.z) : 0,
    dt,
  );
  const sit = smooth(age, 3.28, 4.07) * (1 - smooth(sleeping, 0, 0.84));
  // Sumi initiates a slow blink. The player answers a beat later.
  const glance = lights ? smooth(age, 2.74, 3.45) * (1 - smooth(age, 3.74, 4.38)) : 0;
  function expression(delay, direction) {
    const time = age - delay;
    const blink = smooth(time, 1.09, 1.39) *
      (1 - smooth(time, morning.blink ? 1.76 : 1.57, 1.91));
    const settle = morning.nap ? smooth(age, 3.55, 4.1) * (1 - smooth(sleeping, 0, .65)) : 0;
    return {
      sit,
      blink: blink + settle * .42,
      happy: 1 - sit,
      tilt: direction * (blink * .11 + glance * .09 + settle * .07),
      nod: -.09 * blink + .12 * glance - .07 * settle,
      gaze: side * glance * .47,
      tailSide: direction,
    };
  }
  const pose = expression(0, side);
  sumi.animate(
    t,
    pace,
    sleeping > 0.21,
    0,
    false,
    false,
    false,
    { ...pose, air: 0, turn: 0, sneak: false, tailLift: false, vy: 0 },
    dt,
  );
  sumi.floor = 0;
  return expression(friends ? .36 : 0, -side);
}
export function meadowView(pair, camera, p, cat, sleeping, reduced = false) {
  const { age, side, offset } = pair;
  const settle = smooth(age, 1.85, 4.45);
  const nap = smooth(sleeping, 0, 2.35);
  const centre = p.clone().lerp(cat.position, .5);
  centre.y = .39 - .13 * nap;
  // Enter from the actual player orbit. Interpolating Cartesian positions
  // across a reverse angle would drive the lens through the cats.
  if (!pair.entry) {
    const v = camera.position.clone().sub(centre);
    pair.entry = {
      azimuth: Math.atan2(v.x,v.z),
      radius: Math.hypot(v.x,v.z),
      height: v.y,
      aim: camera.getWorldDirection(new T.Vector3()).multiplyScalar(v.length()).add(camera.position).sub(centre),
    };
  }
  const entry = pair.entry;
  const u = smooth(age,0,1.28);
  const profile = Math.atan2(offset.x,offset.z) - side*PI/2;
  const start = reduced ? .08 : profile + side*.09;
  const arc = Math.atan2(sin(start-entry.azimuth),cos(start-entry.azimuth));
  const angle = entry.azimuth + u*arc + (.08-start)*settle;
  const portrait = Math.max(1, .91 / camera.aspect);
  const dist = (reduced ? 2.55 : 1.69+.99*settle+.95*nap)*portrait;
  const radius = T.MathUtils.lerp(entry.radius,dist,u);
  camera.position.copy(centre);
  camera.position.x += sin(angle)*radius;
  camera.position.z += cos(angle)*radius;
  camera.position.y += T.MathUtils.lerp(entry.height,.21+.16*settle+.22*nap,u);
  centre.addScaledVector(entry.aim,1-u);
  centre.x -= .48*nap;
  centre.y += .245*settle+.18*nap;
  camera.lookAt(centre);
}
