import { slipstream } from "./street/wind.js";
import { firstLight, greet } from "./journey/first-light.js";
import { rainSearch } from "./street/rain-search.js";
import { catGap } from "./strays/spacing.js";
import roofs from "./street/roofs.json";
import { roofRun, deckHeight } from "./street/roof-run.js";
import { scout, roofIndex } from "./street/skyline.js";
import { morning } from "./journey/dawn.js";
import { rail, overCity } from "./journey/night.js";
import * as T from "three";
import cement from "./street/maps/cement.jpg?url&inline";
import timber from "./street/maps/timber.jpg?url&inline";

const { sin, cos, PI } = Math;
const V = T.Vector3;
// Safe spawn points are inside the actual walkable surfaces, not over gaps.
const checkpoints = [
  [53, 4.4],
  [40.6, 5.66],
  [26.5, 5.71],
  [14.48, 4.49],
  [5.77, 0],
  [2.35, 0],
  [-6.47, 0],
  [-11, 0],
  [-24.15, 0],
  [-30.25, 0],
  [-37, 0],
  [-47.2, 0],
  [-54, 0],
];
const targets = [
  [0, 40.6],
  [0, 26.5],
  [0, 15],
  [0, 6],
  [0, 2.68],
  [0.94, -3.12],
  [-1.05, -9.35],
  [0, -24],
  [0.6, -31],
  [-1.7, -39],
  [0, -47],
  [0, -56],
];
const stages = [
  [
    "屋上の黄色い縁から隣の屋根へ跳ぶ",
    "スミがひと足先に渡った。屋根の縁まで進もう。",
  ],
  [
    "洗濯物で風を読み、アンテナの屋上へ",
    "洗濯物が垂れたら跳べそうだ。給水塔の陰なら風が弱い。",
  ],
  [
    "青い配管を目印に非常階段へ",
    "スミが足を止めた。青い配管の先に、古い点検板がある。",
  ],
  ["外階段を下りて高架下へ", "遠くの空で、雷が光った。"],
  ["高架下の灯りで雨宿りする", "大粒の雨。スミの足跡が消えた。"],
  [
    "軒下で鳴き、青い灯りの水面を探す",
    "匂いが雨で消えた。ここなら声が届くかも。",
  ],
  [
    "木箱を２段登り、赤い呼び鈴を押す",
    "水路に橋の灯りが映っている。木箱の上に赤い呼び鈴。",
  ],
  [
    "月見川でスミと扉を開け合う",
    "スミは左の歩道へ。右の点検扉から呼んでみよう。",
  ],
  ["青いベンチの下で匂いを嗅ぐ", "始発の振動が足の裏まで伝わってくる。"],
  [
    "赤い道しるべで草の匂いを嗅ぐ",
    "草の種だ。駅舎の軒下と、柵沿いの小道に落ちている。",
  ],
  ["倒木を跳び越えて森を抜ける", "草と土の匂い。森の奥が明るくなってきた。"],
  ["朝日の草原でスミに寄り添う", "もう、車の音は聞こえない。"],
];
export const lastStage = 11 + stages.length;
export const travelHint = (stage) => stages[stage - 11]?.[0];
export const line = (stage) => stages[stage - 11]?.[1];
export function hinterland() {
  const scene = new T.Scene(),
    solids = [];
  let seed = 671;
  const rng = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const cube = new T.BoxGeometry(),
    pole = new T.CylinderGeometry(0.83, 1, 1, 9);
  const plain = new T.MeshStandardMaterial({ roughness: 0.85 }),
    light = new T.MeshBasicMaterial();
  const tex = (url, repeat) => {
    const map = new T.TextureLoader().load(url);
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(...repeat);
    map.colorSpace = T.SRGBColorSpace;
    return new T.MeshStandardMaterial({ map, roughness: 0.84 });
  };
  const wood = tex(timber, [1, 1]),
    paving = tex(cement, [2, 6]);
  const batches = new Map();
  function put(
    g,
    col,
    x,
    y,
    z,
    w,
    h,
    d,
    m = plain,
    rx = 0,
    ry = 0,
    rz = 0,
    parent = scene,
  ) {
    const key = [g.id, m.id, parent.id].join("-");
    if (!batches.has(key)) batches.set(key, { g, m, parent, items: [] });
    const matrix = new T.Matrix4().compose(
      new V(x, y, z),
      new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)),
      new V(w, h, d),
    );
    batches.get(key).items.push([matrix, new T.Color(col)]);
  }
  const box = (...a) => put(cube, ...a);
  const rod = (a, b, r, c, m = plain) => {
    const delta = b.clone().sub(a),
      pos = a.clone().lerp(b, 0.5),
      q = new T.Quaternion().setFromUnitVectors(
        new V(0, 1, 0),
        delta.clone().normalize(),
      ),
      e = new T.Euler().setFromQuaternion(q);
    put(pole, c, ...pos.toArray(), r, delta.length(), r, m, e.x, e.y, e.z);
  };
  const hit = (x, y, z, w, h, d) => {
    const b = { x, y, z, w, h, d, top: y + h / 2 };
    solids.push(b);
    return b;
  };
  const block = (col, x, y, z, w, h, d, m) => {
    box(col, x, y, z, w, h, d, m);
    return hit(x, y, z, w, h, d);
  };
  function label(txt, x, y, z, w, h, background = "#143547") {
    const canvas = document.createElement("canvas");
    canvas.width = 768;
    canvas.height = 192;
    const c = canvas.getContext("2d");
    c.fillStyle = background;
    c.fillRect(0, 0, 768, 192);
    c.strokeStyle = "#eedeba";
    c.lineWidth = 6;
    c.strokeRect(10, 10, 748, 172);
    c.fillStyle = "#fff1cd";
    c.font = 'bold 84px "Hiragino Sans",sans-serif';
    c.textAlign = "center";
    c.fillText(txt, 384, 126, 708);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const sign = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map }),
    );
    sign.position.set(x, y, z);
    scene.add(sign);
  }
  function halo(x, y, z, color, size) {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color,
        opacity: 0.65,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    sprite.position.set(x, y, z);
    sprite.scale.setScalar(size);
    scene.add(sprite);
  }
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d"),
    grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "white");
  grad.addColorStop(0.19, "#ffffff60");
  grad.addColorStop(1, "#ffffff00");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const glow = new T.CanvasTexture(canvas);
  const hemi = new T.HemisphereLight(0xc6d8ff, 0x887270, 1.24),
    sun = new T.DirectionalLight(0xffd4a0, 2.6);
  sun.position.set(7, 6, -8);
  scene.add(hemi, sun, sun.target);
  sun.castShadow = true;
  sun.shadow.needsUpdate = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, {
    left: -9,
    right: 9,
    top: 9,
    bottom: -9,
    near: 0.5,
    far: 48,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.037;
  sun.shadow.bias = -0.00036;
  scene.fog = new T.FogExp2(0x222d51, 0.034);
  const weather = overCity({
    scene,
    box,
    hit,
    block,
    rod,
    put,
    pole,
    wood,
    paving,
    light,
    label,
    halo,
    rng,
  });
  // Capture the meadow seed before any further random draws. The layout
  // must not depend on when the network delivers the final chapter.
  let meadowSeed = seed;
  const dawn = morning(scene, hit, halo, () =>
    (meadowSeed = (Math.imul(1664525, meadowSeed) + 1013904223) >>> 0) / 4294967296);
  const updateMorning = dawn.update;
  hit(0, -0.39, -3, 5, 0.78, 20);
  hit(0, -0.34, -18, 3, 0.68, 10);
  hit(0, -0.38, -28, 6, 0.76, 10);
  hit(0, -0.43, -46, 7, 0.86, 26);
  for (const s of [-1, 1]) hit(s * 2.46, 0.75, -3, 0.14, 2.5, 20);
  for (let z = 5; z > -33; z -= 1.06) {
    box(0x343745, 4.67, -0.15, z, 3.5, 0.26, 0.34, wood);
    for (const x of [3.94, 5.4]) box(0x919ca2, x, 0.015, z, 0.11, 0.14, 1.06);
  }
  box(0x343846, 4.67, -0.72, -14, 3.8, 0.88, 40, paving);
  // The contact wire meets the pantograph shoe below the sagging messenger.
  box(0x4f392d, 4.67, 4.748, -13.1, 0.016, 0.016, 39.8);
  // Tunnel portals mask the train at the ends of the short visible track.
  for (const z of [-33.1, 6.9]) {
    for (const x of [3.11, 6.23])
      box(0x404750, x, 2.28, z, 0.43, 5.1, 1.5, paving);
    box(0x424859, 4.67, 5.02, z, 3.72, 0.44, 1.5, paving);
    box(0x0a1020, 4.67, 2.38, z + (z < 0 ? -0.56 : 0.56), 3.1, 4.82, 0.16);
  }
  for (let z = -31; z < 7; z += 5.8) {
    box(0x52565a, 4.67, -2, z, 1.1, 3.2, 1.6, paving);
    box(0x515056, 0, -2, z, 1.42, 3.2, 1.3, paving);
  }
  const train = rail(scene);
  let rollingSpeed = 0;
  for (let z = 5; z > -34; z -= 7) {
    put(pole, 0x454758, 6.2, 2.6, z, 0.11, 6.2, 0.11);
    box(0x34404d, 4.8, 5.32, z, 3.4, 0.11, 0.11);
    for (let x of [3.6, 4.67, 5.8])
      for (let j = 0; j < 8; j++) {
        const at = (k) =>
          new V(x, 5.35 - 0.32 * sin((k * PI) / 8), z - k * 0.875);
        rod(at(j), at(j + 1), 0.015, 0x24303c);
      }
  }
  // Utility crates and the pedestrian bridge latch.
  for (const [z, h] of [
    [-7.84, 0.58],
    [-9.35, 1.19],
  ]) {
    hit(-1.05, h / 2, z, 1.41, h, 1.34);
  }
  hit(-1.06, 1.05, -10.35, 0.48, 2.1, 0.32);
  const button = new T.Mesh(
    new T.SphereGeometry(0.114, 18, 12),
    new T.MeshStandardMaterial({
      color: 0xe03920,
      emissive: 0xff1703,
      emissiveIntensity: 0.65,
    }),
  );
  button.position.set(-1.06, 1.51, -10.16);
  scene.add(button);
  label("呼  鈴", -1.06, 1.89, -10.17, 0.61, 0.21, "#8b271d");
  const gate = new T.Group();
  gate.position.set(-1.43, 0.13, -12.86);
  scene.add(gate);
  for (let i = 0; i < 19; i++)
    box(
      i % 2 ? 0xd67032 : 0xffdb89,
      0.075 + i * 0.15,
      0.68,
      0,
      0.15,
      0.24,
      0.1,
      plain,
      0,
      0,
      0,
      gate,
    );
  const barrier = hit(0, 1, -12.86, 2.94, 2.6, 0.13);
  const search = rainSearch(scene, hit, box, plain, light);
  const mirror = scene.getObjectByName("AsphaltReflection");
  const dawnRun = firstLight(scene, hit, box, rod, label, plain, light);
  const crossing = roofRun(scene, hit, box, plain, light);
  for (const { g, m, parent, items } of batches.values()) {
    const mesh = new T.InstancedMesh(g, m, items.length);
    items.forEach(([matrix, color], i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, color);
    });
    parent.add(mesh);
  }
  const pool = new T.PointLight(0xff7642, 3.2, 3);
  pool.position.set(-1, 1.94, -9.7);
  scene.add(pool);
  const dust = new T.BufferGeometry(),
    dots = [];
  for (let i = 0; i < 480; i++)
    dots.push((rng() - 0.5) * 11, rng() * 4, -33 - rng() * 25);
  dust.setAttribute("position", new T.Float32BufferAttribute(dots, 3));
  const motes = new T.Points(
    dust,
    new T.PointsMaterial({
      map: glow,
      transparent: true,
      color: 0xffde83,
      depthWrite: false,
      size: 0.105,
      blending: T.AdditiveBlending,
    }),
  );
  scene.add(motes);
  const clamp = T.MathUtils.clamp;
  let open = 0,
    clock = 0,
    callAt = -5;
  let guideWater = 0;
  let sunrise = 0,
    arrival = 0,
    departure = 0;
  const lamps = [];
  for (const s of [-1, 1]) {
    const lamp = new T.PointLight(0xffdf98, 7, 5.8);
    lamp.position.set(4.67 + s * 0.92, 1.012, 4.82);
    scene.add(lamp);
    lamps.push(lamp);
  }
  let ready = false,
    lead = -31.42,
    vault = null;
  function restore(
    sim,
    stage,
    lowered = false,
    route = null,
    beforeDawn = false,
  ) {
    const [z, y] =
      route && stage === 16
        ? [route === "pipe" ? -6.47 : -2.87, 0]
        : lowered && stage === 13
          ? [18.65, roofs[5].y]
          : checkpoints[Math.min(stage - 11, checkpoints.length - 1)];
    sim.reset();
    sim.p.set(stage === 16 && route === "drain" ? -0.45 : 0, y + 0.025, z);
    sim.checkpoint();
    ready = false;
    vault = null;
    lead = -31.42;
    open = stage > 17 ? 1 : 0;
    clock = 0;
    scene.userData.dawn = 0;
    arrival = departure = 0;
    guideWater = stage >= 15 && stage <= 17 ? .57 : 0;
    sunrise = stage >= 23 && !beforeDawn ? 1 : 0;
    callAt = -5;
    sim.enable(barrier, !open);
    dawnRun.reset(sim, stage);
    search.reset(stage, route);
    crossing.reset(sim, stage >= 14 || lowered);
  }
  function action(p, stage) {
    if (stage === 13 && crossing.action(p)) return "赤いひもを引く";
    const [x, z] = targets[stage - 11] || [0, 0];
    const near = Math.hypot(p.x - x, p.z - z);
    if (stage === 15 || stage === 16) return search.action(p);
    if (stage === 17 && p.y > 1.12 && near < 0.92) return "呼び鈴を押す";
    if ([18, 19, 21].includes(stage) || (stage === 20 && !dawnRun.path))
      return dawnRun.action(p, stage);
    if (stage === 20 && dawnRun.path && near < 1.62) return "草の匂いを嗅ぐ";
    if (
      stage === 22 &&
      p.y < 0.08 &&
      near < 1.65 &&
      Math.hypot(guidePos.x - p.x, guidePos.z - p.z) < 1.86
    )
      return "スミに寄り添う";
    return "";
  }
  const guidePos = new V();
  const observer = [];
  function step(p, stage, dt, sim, sumi, closing, player, fx) {
    observer[0] = player;
    clock += dt;
    weather(clock, p);
    // The disk clears the ridge only as the pair emerges from the wood.
    // It continues rising when the player stops to watch, even on a restored save.
    if (closing) sunrise = Math.min(1, sunrise + dt * 0.18);
    const dawn =
      0.44 * T.MathUtils.smoothstep(-p.z, 9, 26) +
      0.18 * T.MathUtils.smoothstep(-p.z, 31, 46) +
      0.12 * T.MathUtils.smoothstep(-p.z, 46, 56) +
      0.26 * sunrise;
    scene.userData.dawn = dawn;
    sun.shadow.autoUpdate = p.z < -19;
    sun.shadow.intensity = T.MathUtils.smoothstep(-p.z, 19, 26);
    updateMorning(clock, p);
    if (stage >= 19 || (stage === 18 && p.z < -22))
      arrival = Math.min(3.6, arrival + dt);
    if (stage >= 20 && arrival >= 3.6) departure = Math.min(14, departure + dt);
    const pull = Math.max(0, departure - 2.9);
    const trainZ =
      -28.16 -
      11.2 * (1 - arrival / 3.6) ** 2 +
      (pull < 5 ? 0.9 * pull * pull : 22.5 + 9 * (pull - 5));
    rollingSpeed = arrival < 3.6 ? (22.4 / 3.6) * (1 - arrival / 3.6) : Math.min(9, pull * 1.8);
    train.travel(trainZ, rollingSpeed);
    train.visible = stage >= 18 && trainZ < 21;
    slipstream.value.x = trainZ;
    slipstream.value.y = train.visible ? rollingSpeed/9 : 0;
    for (const lamp of lamps) {
      lamp.position.z = trainZ + 4.82;
      lamp.intensity = train.visible && trainZ < 2 ? 7 : 0;
    }
    motes.visible = p.z < -29;
    motes.material.opacity = 0.48;
    motes.position.set(
      0.4 * sin(clock * 0.7),
      0.29 * sin(clock),
      0.5 * cos(clock * 0.38),
    );
    if (stage >= 18 && open < 1) {
      open = Math.min(1, open + dt * 0.9);
      if (open === 1) sim.enable(barrier, false);
    }
    gate.rotation.z = 1.56 * T.MathUtils.smoothstep(open, 0, 1);
    button.material.emissive.set(open ? 0x16ff83 : 0xff1804);
    pool.color.set(open ? 0x35ffa9 : 0xff6a21);
    const root = sumi.root;
    // Sumi has just crossed the rain when the player reaches the awning.
    // Her coat dries gradually through the reunion and the river crossing.
    if (stage >= 15) {
      const target = stage < 17 ? (search.phase === "rest" ? .28 : .57) : 0;
      guideWater = T.MathUtils.damp(guideWater, target, target > guideWater ? 2.2 : .16, dt);
    }
    if (stage >= 18)
      dawnRun.step(stage, p, dt, sim, root.position, arrival, fx);
    if (closing) {
      Object.assign(
        sim.motion,
        greet(dawnRun.ending, p, player, sumi, dt, clock, dawnRun.nap),
      );
      return;
    }
    root.visible = true;

    if (stage <= 14) {
      if (root.position.z < 12 || Math.abs(root.position.z - p.z) > 16)
        root.position.set(
          p.z < 27 ? -1.32 : 1.32,
          p.y,
          p.z < 16 ? 14.54 : p.z - 0.55,
        );
      const { speed, turn, hop } = scout(root, p, dt, crossing.open);
      sumi.floor =
        hop > 0 && hop < 1
          ? roofs[roofIndex(root.position.z)].y
          : root.position.y;
      sumi.animate(
        clock,
        speed,
        false,
        0,
        false,
        false,
        false,
        {
          speed,
          deck:
            crossing.open && root.position.z > 15.26 && root.position.z < 17.54
              ? deckHeight
              : null,
          air: hop > 0 && hop < 1 ? hop * .69 : 0,
          flightPhase: hop,
          vy: hop > 0 && hop < 1 ? 4 * (1 - 2 * hop) : 0,
          load: 0,
          impact: 0,
          turn: clamp(turn, -1, 1),
          sneak: false,
          tailLift: false,
          tilt: 0,
          ...fx?.greetCat?.(sumi, root.position.distanceTo(p), !hop && speed < .4),
        },
        dt,
        observer,
      );
      ready = false;
      return;
    }
    const reflecting = stage === 16 && search.phase === "pools";
    const waiting = stage >= 15 && stage <= 17;
    if (waiting) {
      root.position.set(1.26, 0.007, -7.96);

      const angle = Math.atan2(root.position.x - p.x, root.position.z - p.z);
      root.rotation.y += clamp(
        Math.atan2(sin(angle - root.rotation.y), cos(angle - root.rotation.y)),
        -dt * 6,
        dt * 6,
      );
      sumi.floor = 0.007;
      sumi.animate(
        clock,
        0,
        false,
        guideWater,
        false,
        false,
        reflecting && mirror.material.uniforms.echo.value < 0.55,
        {
          speed: 0,
          air: 0,
          vy: 0,
          load: 0,
          impact: 0,
          turn: 0,
          sneak: false,
          tailLift: false,
          sit: search.phase === "rest" ? search.rest : 0,
          blink: search.phase === "rest" ? Math.max(0, sin(clock * 3)) ** 6 : 0,
          tilt: 0.14 * sin(clock * 2),
          happy: search.phase === "rest" ? 1 : 0,
        },
        dt,
        observer,
      );
      ready = true;
      lead = -31.42;
      return;
    }
    if (!ready) {
      lead =
        stage < 20 ? -31.42 : stage === 20 ? -35 : stage === 21 ? -40 : -56;
      root.position.set(stage < 21 ? -1.09 : 0.86, 0.007, lead);
      root.rotation.y = stage < 20 ? Math.PI : 0;
      if (stage === 18) root.position.set(-0.7, 0.007, -14.26);
      if (stage === 21) root.position.x = -1;
      ready = true;
    }
    // Sumi scouts forward, stops to check on the player, and turns before
    // she moves. Backtracking by the player never drags her backwards.
    const limit =
      stage < 20 ? -31.42 : stage === 20 ? -39 : stage === 21 ? -48 : -56;
    if (stage >= 20) lead = Math.min(lead, Math.max(limit, p.z - 2.9));
    const pos = root.position;
    const side = pos.x < p.x ? -1 : 1;
    const departing = stage === 18 && pos.z > -23;
    const x = departing
      ? -0.7
      : stage <= 20
        ? -1.09
        : stage === 21 && pos.z > -46.75
          ? -1
          : 0.86;
    const z = departing ? (open < 1 ? -11.91 : dawnRun.stop) : lead;
    const dx = x - pos.x,
      dz = z - pos.z,
      distance = Math.hypot(dx, dz);
    // Turn toward the sunrise before trying to close the final shoulder gap.
    // A sideways head otherwise blocks the last step and leaves Sumi staring
    // into the other cat's flank.
    const walking = distance > 0.09;
    const a = walking
      ? Math.atan2(-dx, -dz)
      : Math.atan2(pos.x - p.x, pos.z - p.z);
    const turn = Math.atan2(
      Math.sin(a - root.rotation.y),
      Math.cos(a - root.rotation.y),
    );
    root.rotation.y += clamp(turn, -dt * 7, dt * 7);
    const old = pos.clone();
    if (walking && Math.abs(turn) < 0.39) {
      const step = Math.min(distance, dt * 3.52);
      pos.x -= Math.sin(root.rotation.y) * step;
      pos.z -= Math.cos(root.rotation.y) * step;
    }
    // Crossing the trunk commits Sumi to a timed jump. The player may
    // stop, turn around or open the camera without stranding her in the air.
    if (!vault && old.z > -44.02 && pos.z <= -44.02) {
      vault = { start: clock, x: pos.x };
      lead = Math.min(lead, -46.82);
    }
    const hop = vault ? clamp((clock - vault.start) / 0.78, 0, 1) : 0;
    if (vault) {
      pos.set(vault.x, 0.007 + 3.84 * hop * (1 - hop), -44.02 - 2.8 * hop);
      root.rotation.y = 0;
      if (hop === 1) vault = null;
    } else pos.y = 0.007 + (departing ? dawnRun.guideFloor(pos.z) : 0);
    if (!departing && Math.abs(pos.y - p.y) < 0.61) {
      const gap = Math.max(
        stage === lastStage ? 0.64 : 1.15,
        catGap(player, root),
      );
      const d = Math.hypot(pos.x - p.x, pos.z - p.z);
      if (d < gap - 0.0001) {
        const before = Math.hypot(old.x - p.x, old.z - p.z);
        if (!hop && before >= gap - 0.0001) pos.copy(old);
        else {
          const dz = pos.z - p.z;
          const span = Math.sqrt(Math.max(0, gap * gap - dz * dz));
          const side = Math.sign(pos.x - p.x) || (p.x > 0 ? -1 : 1);
          const limit = p.z > -35 ? 2.32 : 2.75;
          const x = p.x + side * span;
          pos.x = Math.abs(x) <= limit ? x : p.x - side * span;
        }
      }
    }
    guidePos.copy(pos);
    sumi.floor = departing ? dawnRun.guideFloor(pos.z) : 0.007;
    const moving = clamp(
      ((old.x - pos.x) * sin(root.rotation.y)) / dt +
        ((old.z - pos.z) * cos(root.rotation.y)) / dt,
      0,
      3.52,
    );
    sumi.animate(
      clock,
      moving,
      false,
      guideWater,
      false,
      false,
      clock - callAt < 0.46,
      {
        speed: moving,
        air: hop > 0 && hop < 1 ? hop * .78 : 0,
        flightPhase: hop,
        vy: hop > 0 && hop < 1 ? (3.84 / 0.78) * (1 - 2 * hop) : 0,
        load: 0,
        impact: 0,
        turn: clamp(turn, -1, 1),
        sneak: false,
        tailLift: false,
        tilt: clock - callAt < 0.6 ? 0.17 : 0,
        ...fx?.greetCat?.(sumi, root.position.distanceTo(p),
          !hop && moving < .4 && clock - callAt > .6 && !departing),
      },
      dt,
      observer,
    );
  }
  return {
    grassDetail: dawn.detail,
    loadDawn: dawn.load,
    loadTrain: train.load,
    get trainSpeed() {
      return train.visible ? rollingSpeed : 0;
    },
    get trainZ() {
      return train.position.z;
    },
    scene,
    solids,
    crossing,
    search,
    dawnRun,
    restore,
    step,
    action,
    call() {
      callAt = clock;
    },
  };
}
export function travelGoal($, p, yaw, stage, crossing, search, dawnRun) {
  const objective = stage >= 18 ? dawnRun.goal(p, stage) : null;
  if (objective) {
    const [goal, x, z] = objective;
    if ($("#goal").textContent !== goal) $("#goal").textContent = goal;
    $("#bearing").style.transform =
      "rotate(" + (Math.atan2(x - p.x, p.z - z) + yaw) + "rad)";
    return {x,z};
  }
  if (stage === 15 || stage === 16) {
    const [goal, x, z] = search.goal(p);
    if ($("#goal").textContent !== goal) $("#goal").textContent = goal;
    $("#bearing").style.transform =
      "rotate(" + (Math.atan2(x - p.x, p.z - z) + yaw) + "rad)";
    return {x,z};
  }
  if (stage === 13 && p.z <= 21.08 && !crossing.open) {
    const goal = "スミのために点検板を下ろす";
    if ($("#goal").textContent !== goal) $("#goal").textContent = goal;
    $("#bearing").style.transform =
      "rotate(" + (Math.atan2(1.67 - p.x, p.z - 18.55) + yaw) + "rad)";
    return {x:1.67,z:18.55};
  }
  const i = roofIndex(p.z) + 1;
  const roof = stage < 14 ? roofs[i] : null;
  const [x, z] = roof
    ? [0, roof.front - 0.85]
    : targets[stage - 11] || [0, -57];
  $("#bearing").style.transform =
    "rotate(" + (Math.atan2(x - p.x, p.z - z) + yaw) + "rad)";
  const goal = roof
    ? roof.name + "へ"
    : travelHint(stage) || "都会を脱出した";
  if ($("#goal").textContent !== goal) $("#goal").textContent = goal;
  return {x,z};
}
