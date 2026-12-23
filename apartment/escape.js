import { windowCurtain } from "./curtain.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { pullCord } from "../street/pull-cord.js";
import { balconyPots } from "../journey/botany.js";
import * as T from "three";
import cement from "../street/maps/cement.jpg";
import oak from "./maps/oak.jpg";
import loom from "./maps/loom.jpg";

const { smoothstep: smooth, damp, clamp } = T.MathUtils;
const V = T.Vector3;
const seat = new V(4.04, 2.51, -6.29);
const step = new V(5.13, 2.51, -6.38);
const sill = new V(2.19, 2.51, -5.05);
const inside = new V(3.98, 2.51, -5.09);
const roofY = 5.6025;
const near = (p, q, r) => Math.hypot(p.x - q.x, p.z - q.z) < r;

function fixtures(scene, solids) {
  const group = new T.Group();
  scene.add(group);
  group.name = "203 • 風の通り道";
  const bodies = [];
  function hit(x, z, w, d, base, top, props = {}) {
    const item = {
      x,
      z,
      w,
      d,
      y: (top + base) / 2,
      h: top - base,
      top,
      disabled: true,
      ...props,
    };
    solids.push(item);
    bodies.push(item);
    return item;
  }
  const mat = (color, options = {}) =>
    new T.MeshStandardMaterial({ color, ...options });
  const tex = (file) => {
    const m = new T.TextureLoader().load(file);
    m.colorSpace = T.SRGBColorSpace;
    return m;
  };
  const wood = mat(0xffdebe, { map: tex(oak) }),
    cloth = mat(0xb1d5cf, { map: tex(loom), side: T.DoubleSide });
  const brass = mat(0xf1af4d, { roughness: 0.33, metalness: 0.55 }),
    iron = mat(0x435668, { metalness: 0.48 });
  const glaze = mat(0x89bada, {
    transparent: true,
    opacity: 0.34,
    roughness: 0.23,
  });
  wood.name = "Oak";
  cloth.name = "Linen";
  iron.name = "Brushed steel";
  const lit = new T.MeshBasicMaterial({ color: 0xffdc93 });
  const cube = new T.BoxGeometry();
  function bar(parent, m, x, y, z, w, h, d) {
    const mesh = new T.Mesh(cube, m);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    parent.add(mesh);
    return mesh;
  }
  const chair = new T.Group();
  group.add(chair);
  const stool = hit(seat.x, seat.z, 0.82, 0.78, 2.5, 3.047, { dynamic: true, support: true });
  const seatBase = new T.Mesh(
    new RoundedBoxGeometry(0.82, 0.078, 0.78, 3, 0.014),
    wood,
  );
  seatBase.position.y = 0.451;
  const cushion = new T.Mesh(
    new RoundedBoxGeometry(0.79, 0.054, 0.74, 5, 0.026),
    cloth,
  );
  cushion.position.y = 0.51;
  chair.add(seatBase, cushion);
  const path = [];
  for (let i = 0; i < 4; i++)
    for (let j = 0; j <= 10; j++) {
      const a = ((i + j / 10) * Math.PI) / 2;
      path.push(
        new V(
          (i === 0 || i === 3 ? 0.368 : -0.368) + 0.026 * Math.cos(a),
          0.51,
          (i < 2 ? 0.343 : -0.343) + 0.026 * Math.sin(a),
        ),
      );
    }
  chair.add(
    new T.Mesh(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(path, true, "centripetal"),
        112,
        0.0036,
        6,
        true,
      ),
      mat(0x59756c),
    ),
  );
  for (const side of [-1, 1])
    bar(chair, wood, 0.337 * side, 0.18, 0, 0.035, 0.033, 0.612);
  for (const i of [-1, 1]) {
    bar(chair, wood, 0, 0.21, i * 0.302, 0.69, 0.038, 0.042);
    for (const j of [-1, 1]) {
      bar(chair, wood, j * 0.337, 0.237, i * 0.302, 0.053, 0.43, 0.056);
      bar(chair, brass, j * 0.337, 0.031, i * 0.302, 0.062, 0.082, 0.062);
    }
  }
  // A loose reed screen with a torn corner, behind a windblown towel.
  const screen = new T.Group();
  group.add(screen);
  screen.position.set(2.985, 2.5, -4.96);
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = "#24303a";
  for (let i = 0; i < 512; i += 5) {
    g.fillRect(i, 0, 1, 512);
    g.fillRect(0, i, 512, 1);
  }
  g.globalCompositeOperation = "destination-out";
  g.beginPath();
  g.moveTo(100, 512);
  for (let i = 0; i <= 27; i++)
    g.lineTo(
      100 + i * 11,
      512 - 206 * Math.sin((Math.PI * i) / 27) ** 0.42 - 12 * Math.sin(i * 8),
    );
  g.lineTo(397, 512);
  g.fill();
  const net = new T.CanvasTexture(c);
  const mesh = new T.Mesh(
    new T.PlaneGeometry(1.91, 1.61),
    mat(0xa0b0c3, {
      map: net,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
    }),
  );
  mesh.rotation.y = Math.PI / 2;
  mesh.position.y = 0.805;
  screen.add(mesh);
  for (const i of [-1, 1])
    bar(screen, iron, 0, 0.803, i * 0.952, 0.04, 1.61, 0.037);
  bar(screen, iron, 0, 1.59, 0, 0.05, 0.045, 1.93);
  const shutter = bar(screen, wood, 0.016, 0.326, 0.02, 0.032, 0.652, 1.84);
  const curtain = windowCurtain(group,cloth);
  bar(group,brass,3.16,4.11,-4.96,.043,.043,2.04);
  for (const z of [-5.94,-3.98])
    bar(group,iron,3.06,4.11,z,.24,.052,.058);
  const towel = new T.Group();
  group.add(towel);
  towel.position.set(2.79, 4.08, -4.96);
  towel.name = "BalconyTowel";
  bar(group, iron, 2.79, 4.1, -4.96, 0.045, 0.045, 2.23);
  for (const z of [-6.04, -3.88]) {
    bar(group, iron, 2.9, 4.1, z, 0.265, 0.049, 0.054);
    bar(group, brass, 2.935, 4.1, z, 0.054, 0.143, 0.116);
  }
  const surface = new T.PlaneGeometry(1.04, 1.43, 38, 12);
  const pos = surface.attributes.position;
  // Keep the top row on the pole. Bend the fabric in strips of constant
  // length so the hem swings clear without shrinking the cloth.
  const flat = pos.array.slice();
  const rows = surface.parameters.heightSegments;
  const cols = surface.parameters.widthSegments + 1;
  let lift = 0;
  function breeze(gust, t, dt) {
    lift = damp(lift, gust, 9, dt);
    let fall = 0,
      travel = 0;
    for (let row = 0; row <= rows; row++) {
      const u = row / rows;
      if (row) {
        const angle =
          0.04 + lift * (0.69 + 0.67 * u) + 0.085 * u * Math.sin(5 * t - 4 * u);
        fall += (Math.cos(angle) * 1.43) / rows;
        travel += (Math.sin(angle) * 1.43) / rows;
      }
      for (let col = 0; col < cols; col++) {
        const i = row * cols + col;
        const x = flat[i * 3];
        const fold =
          (0.006 + 0.03 * u) * Math.sin(x * 39 + u * Math.sin(3 * t));
        pos.setXYZ(i, x - travel * 0.92, 0.715 - fall, fold - travel * 0.39);
      }
    }
    pos.needsUpdate = true;
    surface.computeVertexNormals();
  }
  breeze(0, 0, 0);
  const sheet = new T.Mesh(surface, cloth);
  sheet.frustumCulled = false;
  sheet.rotation.y = Math.PI / 2;
  sheet.position.y = -0.715;
  towel.add(sheet);
  for (const offset of [-0.34, 0.34]) {
    const z = -4.96 + offset;
    for (const side of [-1, 1]) {
      const jaw = bar(
        group,
        wood,
        2.79 + side * 0.024,
        4.079,
        z,
        0.017,
        0.135,
        0.035,
      );
      jaw.rotation.z = -side * 0.22;
    }
    const spring = new T.Mesh(
      new T.CylinderGeometry(0.016, 0.016, 0.041, 14),
      brass,
    );
    spring.rotation.x = Math.PI / 2;
    spring.position.set(2.79, 4.116, z);
    group.add(spring);
  }
  const gate = hit(3, -4.96, 0.105, 1.98, 2.5, 4.18, { cameraPass: true });
  // Short inner rail, separate from the fall guard along the balcony.
  bar(group, wood, 1.627, 3.024, -4.61, 0.49, 0.069, 1.05);
  for (const z of [-4.98, -4.23])
    bar(group, iron, 1.63, 2.76, z, 0.059, 0.52, 0.065);
  hit(1.627, -4.61, 0.49, 1.05, 2.5, 3.058, { cameraPass: true });
  for (let i = 0; i < 2; i++) {
    const x = 2.58,
      z = -4.14 + i * 0.32;
    const pot = new T.Mesh(
      new T.CylinderGeometry(0.145, 0.098, 0.254, 24),
      mat(0xb4613a),
    );
    pot.position.set(x, 2.636, z);
    group.add(pot);
    const soil = new T.Mesh(
      new T.CylinderGeometry(0.134, 0.134, 0.016, 24),
      mat(0x34251b),
    );
    soil.position.set(x, 2.765, z);
    group.add(soil);
  }
  balconyPots(group);
  hit(2.58, -3.98, 0.29, 0.61, 2.5, 2.94);
  const hatch = new T.Group();
  scene.add(hatch);
  hatch.position.set(6.375, 5.42, -7.27);
  bar(hatch, glaze, 0, 0, 0, 1.65, 0.042, 1.36);
  for (const i of [-1, 1]) {
    bar(hatch, iron, 0.81 * i, 0, 0, 0.047, 0.104, 1.38);
    bar(hatch, iron, 0, 0, 0.67 * i, 1.65, 0.104, 0.045);
  }
  bar(hatch, iron, 0, 0, 0, 0.043, 0.068, 1.38);
  const cord = new T.Group();
  group.add(cord);
  // Fixed catch under the roof lip, independent of the sliding glass.
  bar(group, iron, 5.48, 5.418, -6.56, 0.19, 0.14, 0.18);
  bar(group, brass, 5.52, 5.332, -6.59, 0.046, 0.106, 0.05);
  const setCord = pullCord(
    cord,
    "Hatch",
    new V(5.52, 5.29, -6.59),
    lit,
    brass,
    0.086,
    0.017,
    0.007,
  );
  setCord(5.52, 3.64, -6.59);
  const deck = hit(4.4, -0.61, 6.99, 15.73, 5.422, roofY, { cameraPass: true });
  // Keep the hatch well clear. A weathered strip leads to the lower roof.
  const deckMap = tex(cement);
  deckMap.wrapS = deckMap.wrapT = T.RepeatWrapping;
  deckMap.repeat.set(3, 1);
  const tar = mat(0x969bb0, { map: deckMap, roughness: 0.78 });
  bar(group, tar, 4.39, roofY + 0.001, -5.73, 6.94, 0.002, 1.59);
  bar(group, tar, 3.226, roofY + 0.001, -7.49, 4.6, 0.002, 1.9);
  for (let i = 0; i < 8; i++) {
    bar(
      group,
      brass,
      2.26 + i * 0.46,
      roofY + 0.005,
      -6.03,
      0.28,
      0.004,
      0.042,
    );
  }
  for (let j = 0; j < 4; j++)
    bar(group, brass, 2.24, roofY + 0.006, -6.44 - j * 0.45, 0.04, 0.005, 0.29);
  const rails = [];
  for (const [x, z, w, d] of [
    [1.13, -6.66, 0.1, 3.7],
    [7.57, -6.66, 0.1, 3.7],
    [4.35, -4.88, 6.56, 0.1],
    [5.28, -8.43, 4.6, 0.1],
    [1.27, -8.43, 0.32, 0.1],
  ]) {
    hit(x, z, w, d, 5.56, 8.25, { cameraPass: true });
    const rail = new T.Group();
    group.add(rail);
    rails.push({ rail, x, z, w, d });
    for (const h of [0.14, 0.73]) bar(rail, iron, x, roofY + h, z, w, 0.046, d);
    for (let n = 0; n <= Math.ceil(Math.max(w, d)); n++) {
      const k = n / Math.ceil(Math.max(w, d)) - 0.5;
      bar(rail, iron, x + k * w, roofY + 0.37, z + k * d, 0.044, 0.74, 0.044);
    }
  }
  bar(group, brass, 2.2, 5.615, -8.31, 1.53, 0.019, 0.105);
  const lamp = new T.PointLight(0xffc97f, 0, 6);
  lamp.position.set(2.6, 4.87, -7.8);
  scene.add(lamp);
  bar(group, iron, 2.68, 5.16, -7.8, 0.036, 0.544, 0.036);
  const bulb = bar(group, lit, 2.68, 4.86, -7.8, 0.15, 0.18, 0.18);
  return {
    group,
    rails,
    chair,
    stool,
    screen,
    net: mesh,
    breeze,
    curtain,
    shutter,
    gate,
    hatch,
    deck,
    cord,
    setCord,
    bodies,
    lamp,
    bulb,
  };
}

export function apartmentEscape(
  scene,
  solids,
  story,
  hero,
  resident,
  say,
  tone,
  react,
) {
  const v = fixtures(scene, solids);
  const person = solids.find((b) => b.x === 6.98 && b.z === -3.92);
  person.dynamic = true;
  const from = new V(),
    to = new V();
  let move, started, alert, resolved, open, entered, kind, trust, home;
  const active = () => story.story && story.stage >= 7 && story.stage <= 10;
  function reset(sim, t) {
    home = story.story;
    v.curtain.reset();
    move = null;
    started = t - 9;
    alert = resolved = open = null;
    entered = story.stage >= 8;
    kind = story.escape;
    trust = story.trust;
    for (const b of v.bodies) sim.enable(b, home);
    v.group.visible = home;
    v.chair.position.copy(seat);
    v.stool.x = seat.x;
    v.stool.z = seat.z;
    v.hatch.position.x = 6.375;
    v.lamp.intensity = 0;
    v.bulb.visible = false;
    if (story.stage === 9) {
      alert = t - 4;
      if (story.response) resolved = t - 5;
      if (story.unlatched) open = t - 3;
    }
    if (story.stage >= 10) resolved = t - 6;
    if (story.stage === 8) sim.p.copy(inside);
    if (story.stage === 9) sim.p.set(5.05, 2.51, -5.23);
    if (story.stage === 10 && kind === "roof")
      sim.p.set(6.31, roofY + 0.01, -6.12);
    if (home)
      sim.enable(
        v.gate,
        !(
          (story.stage >= 10 && kind !== "roof") ||
          (story.stage === 9 && kind === "window" && resolved !== null)
        ),
      );
    resident.position.set(6.98, 2.5, -3.92);
    resident.rotation.y = -1.94;
    person.x = resident.position.x;
    person.z = resident.position.z;
  }
  function disturbed(sofa, t) {
    if (story.stage !== 8) return;
    kind = sofa ? "roof" : "window";
    alert = t + (sofa ? 0 : 0.51);
    story.disturb(kind);
  }
  function action(p, t) {
    if (!active() || move) return "";
    if (
      story.stage === 7 &&
      p.z < -3.95 &&
      p.z > -5.58 &&
      p.y >= 2.47 &&
      p.x < 2.99
    ) {
      if (p.y > 2.98 && p.x < 1.95) return "手すりから網戸へ跳ぶ";
      if (p.y < 2.65 && p.x > 1.89) return "植木鉢の陰から網戸をくぐる";
    }
    if (story.stage === 9) {
      if (resolved === null) {
        if (t - alert < 1.09) return "";
        if (
          p.y < 2.65 &&
          Math.abs(p.x - 5.2) < 0.6 &&
          p.z > -5.71 &&
          p.z < -4.72
        )
          return "机の下に隠れる";
        if (p.x > 3.3 && p.y < 3.15 && near(p, resident.position, 3.25))
          return "座ってゆっくりまばたき";
      } else if (kind === "roof" && t - resolved > 2.25) {
        if (open === null && Math.abs(p.y - 3.05) < 0.06 && near(p, step, 0.53))
          return "金色の輪を引く";
        if (
          open !== null &&
          t - open > 1.12 &&
          p.x > 5.84 &&
          p.y > 4.24 &&
          p.z < -7.06
        )
          return "天窓から屋根へ跳ぶ";
      }
    }
    return "";
  }
  function use(a, sim, t) {
    if (!a || a !== action(sim.p, t)) return false;
    from.copy(sim.p);
    started = t;
    if (story.stage === 7) {
      move = a.startsWith("手") ? "vault" : "crawl";
      to.copy(inside);
      say(
        move === "crawl"
          ? "ひげを伏せて、そっと。"
          : "風がタオルを持ち上げた。",
      );
    } else if (resolved === null) {
      move = a.startsWith("机") ? "hide" : "blink";
      to.copy(from);
      trust = move === "blink";
      if (trust) {
        hero.root.rotation.y = Math.atan2(
          from.x - resident.position.x,
          from.z - resident.position.z,
        );
        react("friend", t);
      } else to.set(5.24, 2.51, -4.23);
      say(
        trust
          ? "目を細めると、足音が止まった。"
          : "足音が近づいて、また遠ざかる。",
      );
    } else if (open === null) {
      move = "pull";
      open = t;
      story.unlock();
      tone(976, 0.24, 580);
      say("カチッ。棚の上から風が吹き込む。");
    } else {
      move = "escape";
      to.set(6.31, roofY + 0.007, -6.11);
      tone(373, 0.39, 720);
    }
    return true;
  }
  function before(sim, t, dt) {
    const p = sim.p;
    if (!home) return;
    v.group.visible = p.z < 15 && p.z > -15;
    const age = t - started;
    const decision = resolved === null ? 0 : smooth(t - resolved, 0.21, 2.2);
    const entering = move === "crawl" || move === "vault";
    const gust = smooth(Math.sin(t * 2.28), -0.85, 0.75);
    if (v.group.visible && Math.abs(p.z+4.96)<9) v.curtain.step(p,hero.root.rotation.y,t,dt);
    if (v.group.visible) v.breeze(entering || entered ? 1 : gust, t, dt);
    // The loose mesh folds upward as the jumping cat passes the tear.
    const lift =
      move === "vault"
        ? 0.6 * smooth(age, 0.12, 0.37) * (1 - smooth(age, 0.76, 0.94))
        : 0;
    v.net.scale.y = 1 - lift;
    v.net.position.y = 0.805 * (1 + lift);
    v.shutter.visible = entered;
    v.screen.position.z = -4.96 + (kind === "window" ? decision * 2 : 0);

    const slide = kind === "roof" ? decision : 0;
    v.chair.position.lerpVectors(seat, step, slide);
    v.stool.x = v.chair.position.x;
    v.stool.z = v.chair.position.z;
    v.cord.visible = story.stage < 10;
    const payout =
      open === null
        ? 1
        : 1 +
          0.11 * Math.sin(Math.PI * clamp((t - open) / 0.56, 0, 1)) -
          0.87 * smooth(t - open, 0.58, 1.35);
    const length = 1.564 * payout;
    const angle = 0.044 * Math.sin(t * 3);
    v.setCord(
      5.52 + length * Math.sin(angle),
      5.29 - 0.086 - length * Math.cos(angle),
      -6.59,
    );
    v.hatch.position.x =
      6.375 +
      (open === null ? 0 : 1.83 * smooth(t - open, 0.23, 1.1)) *
        (story.stage >= 10 ? 1 - smooth(age, 1.26, 2.38) : 1);
    v.bulb.visible = trust;
    v.lamp.intensity = trust ? 5.7 : 0;
    if (
      story.stage === 9 &&
      kind === "window" &&
      decision === 1 &&
      v.gate.disabled === false
    )
      sim.enable(v.gate, false);
    if (
      story.stage === 9 &&
      kind === "window" &&
      decision === 1 &&
      p.x < 2.74
    ) {
      story.event(9);
      say("室外機を伝ってスミのいる屋上へ。");
    }
    const rise = alert === null ? 0 : smooth(t - alert, 0.26, 1.32);
    const r = resident.position;
    const oldX = r.x,
      oldZ = r.z;
    r.set(4.04, 2.5, -6.29 + 0.81 * rise);
    if (kind === "window") {
      r.x -= 0.39 * decision;
      r.z += 1.19 * decision;
    } else {
      r.x -= 0.38 * decision;
      r.z += 0.66 * decision;
    }
    person.x = r.x;
    person.z = r.z;
    resident.rotation.y = damp(
      resident.rotation.y,
      decision > 0.1 ? (kind === "window" ? -1.48 : 2.34) : rise * 1.41,
      4,
      dt,
    );
    const pace =
      dt > 0 ? Math.min(1, Math.hypot(oldX - r.x, oldZ - r.z) / dt) : 0;
    const posture = {
      sit: 1 - rise,
      pace,
      reach: Math.sin(decision * Math.PI),
      friendly: trust,
    };
    if (!move) return posture;
    sim.stand();
    let done = false;
    if (move === "vault" || move === "crawl") {
      const hop = move === "vault",
        u = smooth(age, 0.16, hop ? 0.94 : 1.37);
      p.lerpVectors(from, to, u);
      if (hop) p.y += 0.72 * u * (1 - u);
      else p.y += .115 * (1-smooth(Math.abs(p.x-2.985),.24,.61));
      hero.root.rotation.y = -Math.PI / 2;
      sim.motion.speed = hop ? 0 : 1.16;
      if (hop && u > 0 && u < 1) {
        sim.motion.air = age - 0.16;
        sim.motion.vy = 1.1 - 2.91 * u;
      }
      done = u === 1;
      if (done) {
        entered = true;
        story.event(7);
      }
    } else if (move === "escape") {
      const u = clamp((age - 0.21) / 0.93, 0, 1);
      hero.root.rotation.y = Math.PI;
      p.set(
        T.MathUtils.lerp(from.x, to.x, smooth(u, 0, 0.44)),
        T.MathUtils.lerp(from.y, to.y, u) + 2.64 * u * (1 - u),
        T.MathUtils.lerp(from.z, to.z, smooth(u, 0.47, 1)),
      );
      if (u > 0 && u < 1) {
        sim.motion.air = age - 0.21;
        sim.motion.vy = 4.14 - 5.68 * u;
      }
      done = u === 1;
      if (done) {
        story.event(9);
        say("黄色い縁から下の屋上に降りて、スミのところへ。");
      }
    } else if (move === "pull") {
      hero.root.rotation.y = -1.02;
      done = age > 0.79;
    } else {
      if (move === "hide") {
        const u = smooth(age, 0, 0.68) * (1 - smooth(age, 2.21, 3.04));
        hero.root.rotation.y = 0;
        p.lerpVectors(from, to, u);
      }
      done = age > (move === "hide" ? 3.05 : 1.68);
      if (done) {
        resolved = t;
        story.respond(trust);
        say(
          trust
            ? "「怖くないよ。外の灯りをつけておくね」"
            : kind === "roof"
              ? "「あれ？　椅子をどけてみようか」"
              : "「窓を開けておこうね」",
          3,
        );
      }
    }
    if (done) {
      move = null;
      sim.motion.air = sim.motion.vy = 0;
    }
    return posture;
  }
  function pose(root, m, t) {
    if (!active()) return;
    const age = t - started;
    if (move === "blink") {
      m.blink = Math.sin(Math.PI * clamp(age / 1.6, 0, 1)) ** 2;
      m.sit = m.blink;
    }
    if (move === "crawl" || move === "hide") {
      m.sneak = true;
      root.scale.y =
        move === "hide"
          ? 1 - 0.59 * smooth(age, 0, 0.24) * (1 - smooth(age, 2.83, 3.04))
          : 0.74;
    }
    if (move === "pull") m.swat = Math.sin((Math.PI * age) / 0.8) ** 2;
    if ((move === "escape" || move === "vault") && age < 0.21)
      m.load = smooth(age, 0, 0.18);
  }
  function objective(p, t) {
    const goal = (x, z, text) => [{ x, z }, text];
    if (!active()) return;
    if (story.stage === 7 && p.z < -3.18 && p.y > 2.43)
      return goal(2.31, -4.98, "タオルの奥の破れ目へ　手すりか植木鉢の陰から");
    if (story.stage === 8 && p.y > 3.49)
      return goal(5.63, -5.21, "留め金に爪が届かない。下で住人の気を引こう");
    if (story.stage === 8)
      return goal(5.62, -5.22, "ソファで爪をとぐか、コップに触れる");
    if (story.stage === 9) {
      if (resolved === null)
        return goal(5.21, -5.23, "住人にまばたきするか、机の下に隠れる");
      if (kind === "window")
        return goal(2.21, -5.16, "住人が開けた窓からベランダへ戻る");
      if (open === null)
        return goal(step.x, step.z, "動いた椅子に跳び乗り、天窓の輪を引く");
      if (p.y < 3.6) return goal(5.14, -7.51, "椅子から本棚の中段へ跳ぶ");
      return goal(6.39, -7.51, "右の高い棚から天窓へ跳ぶ");
    }
    if (story.stage === 10 && p.y > 5.5)
      return goal(2.16, -8.36, "黄色い縁からスミのいる屋上へ降りる");
  }
  function view(camera, p, t, first, assist = 1) {
    if (!home) return;

    for (const { rail, x, z, w, d } of v.rails) {
      const across = w > d;
      const a = across ? p.z - z : p.x - x,
        b = across ? camera.position.z - z : camera.position.x - x;
      rail.visible = !(p.y > 5.48 && a * b <= 0);
    }
    if (move === "blink" && !first) {
      const age = t - started;
      const u = assist * smooth(age, 0, 0.55) * (1 - smooth(age, 1.05, 1.67));
      const mid = (resident.position.x + p.x) * 0.5;
      camera.position.lerp(to.set(mid, 3.68, -3.54), u);
      const direction = camera.getWorldDirection(to);
      direction.lerp(
        from
          .set(mid, 3.29, (resident.position.z + p.z) * 0.5)
          .sub(camera.position)
          .normalize(),
        u,
      );
      camera.lookAt(direction.add(camera.position));
    } else if (move === "hide") {
      camera.position.copy(p);
      camera.position.y += 0.175;
      camera.lookAt(4.19, 2.68, -5.7);
    } else if (move === "crawl" && !first) {
      hero.root.visible = true;
      camera.position.set(p.x-1.15, p.y+.65, p.z+.39);
      camera.lookAt(p.x+.04,p.y+.25,p.z);
    } else if (move === "crawl") {
      camera.position.copy(p);
      camera.position.y += 0.32;
      camera.lookAt(6.58, 2.91, -5.13);
    } else if (move === "escape" && !first) {
      const age = t - started;
      // Travel through the open skylight (X 5.55–7.20, Z -7.95–-6.59).
      // Rise only after clearing the inside lip, then ease back onto the deck.
      const follow = smooth(age, 0, .23) * (1 - smooth(age, .62, 1.14));
      const rise = smooth(age, .22, .61);
      const exit = smooth(age, .48, .92);
      const focus = camera.getWorldDirection(new V())
        .multiplyScalar(camera.position.distanceTo(p)).add(camera.position);
      const eye = new V(6.58 - .27 * exit, 5.13 + 1.61 * rise, -6.86 + 1.92 * exit);
      camera.position.lerp(eye, follow);
      camera.lookAt(focus.lerp(new V(p.x,p.y+.29,p.z), follow));
    }
    // The closing screen should never sit between the chase camera and cat.
    const behind = camera.position.x < v.screen.position.x && p.x > v.screen.position.x;
    v.screen.visible = !(behind && Math.abs(p.z+4.96)<1.6) &&
      !(kind === "window" && resolved !== null && t-resolved >= 2.2);
    v.curtain.view(camera.position,p);
  }
  return {
    reset,
    action,
    use,
    before,
    pose,
    objective,
    disturbed,
    view,
    get locked() {
      return !!move;
    },
    get escaping() { return move === "escape"; },
    get crouch() {
      return move === "hide" || move === "crawl";
    },
  };
}
