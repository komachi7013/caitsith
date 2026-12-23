import grain from "./maps/timber.jpg";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { extension } from "./housing-layout.js";

const V = T.Vector3,
  { smoothstep: smooth, clamp } = T.MathUtils;
export const counterZ = extension + 23.75;
export const serving = new V(-2.32, 0.039, counterZ + 0.08);
const dishEnd = new V(-2.82, 0.023, counterZ - 0.43);
const dishStart = new V(-1.18, 0.025, counterZ - 1.1);
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Sample a continuous body section from the caudal peduncle to the snout.
// All markings and fins follow the same cross section, including during carry.
export function mackerel() {
  const fish = new T.Group();
  const profile = new T.SplineCurve(
    [
      [-0.145, 0.005],
      [-0.114, 0.01],
      [-0.065, 0.028],
      [0, 0.039],
      [0.058, 0.036],
      [0.09, 0.028],
      [0.122, 0.012],
      [0.134, 0.001],
    ].map(([x, r]) => new T.Vector2(x, r)),
  );
  const points = [],
    colors = [],
    faces = [];
  const col = new T.Color(),
    belly = new T.Color(0xffe7c2),
    back = new T.Color(0x355263);
  const N = 40,
    M = 112;
  for (let i = 0; i <= M; i++) {
    const { x, y: r } = profile.getPoint(i / M);
    for (let j = 0; j < N; j++) {
      const a = (j * 2 * Math.PI) / N,
        h = Math.cos(a),
        k = i * N + j;
      points.push(x, r * h, 0.65 * r * Math.sin(a));
      col
        .set(0xb99b77)
        .lerp(belly, 1 - smooth(h, -0.62, 0.1))
        .lerp(back, smooth(h, 0.02, 0.62));
      const band = Math.sin(
        471 * x + 2.4 * Math.sin(8 * h + 31 * x) + 1.1 * Math.sin(147 * x),
      );
      const stripe =
        smooth(h, 0.06, 0.52) *
        (1 - smooth(x, 0.048, 0.071)) *
        smooth(band, 0.02, 0.76);
      const gill = Math.exp(-(((x - 0.068 - 0.007 * h * h) / 0.0027) ** 2));
      col.multiplyScalar(
        (1 - 0.62 * stripe) *
          (1 - 0.62 * gill) *
          (0.94 + 0.06 * Math.cos(j * 2.7 + i * 4.26)),
      );
      colors.push(...col.toArray());
      if (i) {
        const next = i * N + ((j + 1) % N);
        faces.push(k - N, next - N, k, k, next - N, next);
      }
    }
  }
  function fin(root, tip, count) {
    for (let j = 0; j <= count; j++) {
      const t = j / count,
        k = points.length / 3;
      points.push(...root(t), ...tip(t));
      const ray = j % 2 ? 0.65 : 1;
      colors.push(0.13, 0.072, 0.034, 0.43 * ray, 0.26 * ray, 0.106 * ray);
      if (j) faces.push(k - 2, k - 1, k, k, k - 1, k + 1);
    }
  }
  for (const side of [-1, 1]) {
    fin(
      (t) => [-0.138 + 0.018 * t, side * 0.005 * t, 0],
      (t) => [
        -0.159 - 0.027 * t,
        side * 0.038 * t ** 0.8,
        0.003 * Math.sin(t * 3),
      ],
      12,
    );
    fin(
      (t) => [0.058, 0.005 - t * 0.013, side * 0.021],
      (t) => [
        0.009 + 0.028 * t,
        -0.012 - 0.005 * t,
        side * (0.025 + 0.004 * Math.sin(t * 3)),
      ],
      10,
    );
    for (let j = 0; j < 5; j++) {
      const x = -0.113 + 0.009 * j,
        y = 0.008 + 0.0031 * j;
      fin(
        (t) => [x + 0.008 * t, side * y, 0],
        (t) => [x - 0.003 + 0.011 * t, side * (y + 0.007 * (1 - t)), 0],
        3,
      );
    }
    const eye = new T.Mesh(
      new T.SphereGeometry(0.0056, 16, 12),
      new T.MeshStandardMaterial({ color: 0x21180d, roughness: 0.19 }),
    );
    eye.position.set(0.099, 0.006, side * 0.014);
    eye.scale.z = 0.55;
    const rim = new T.Mesh(
      new T.TorusGeometry(0.0053, 0.0011, 6, 20),
      new T.MeshStandardMaterial({ color: 0xe7bf70, metalness: 0.28 }),
    );
    rim.position.copy(eye.position);
    rim.position.z += side * 0.001;
    fish.add(eye, rim);
  }
  fin(
    (t) => [-0.066 + 0.04 * t, 0.026 + 0.007 * t, 0],
    (t) => [-0.073 + 0.047 * t, 0.047 - 0.012 * t, 0],
    12,
  );
  fin(
    (t) => [-0.012 + 0.046 * t, 0.037, 0],
    (t) => [-0.012 + 0.046 * t, 0.04 + 0.015 * t * t, 0],
    14,
  );
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  fish.add(
    new T.Mesh(
      geo,
      new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.39,
        metalness: 0.24,
        side: T.DoubleSide,
      }),
    ),
  );
  return fish;
}

function stalls(scene, solids) {
  const group = new T.Group(),
    blocks = [],
    parts = [];
  group.name = "浜焼きの屋台";
  scene.add(group);
  function slat(x, y, z, w, h, d, color) {
    const geo = new T.BoxGeometry(w, h, d).translate(x, y, z),
      c = new T.Color(color);
    geo.setAttribute(
      "color",
      new T.Float32BufferAttribute(
        Array.from({ length: 24 }, () => c.toArray()).flat(),
        3,
      ),
    );
    parts.push(geo);
  }
  function solid(x, z, w, d, h) {
    const b = { x, y: h / 2, z, w, d, h, top: h, disabled: true };
    solids.push(b);
    blocks.push(b);
  }
  for (const [x, z, h] of [
    [-2.9, 36.4, 0.56],
    [-2.64, 39.91, 0.54],
    [-2.64, 41.08, 1.08],
  ]) {
    solid(x, z, 1.21, 1.07, h);
    slat(x, h / 2, z, 1.17, h - 0.02, 1.02, 0x442112);
    for (let i = 0; i < 6; i++)
      slat(x, h - 0.022, z + (i - 2.5) * 0.175, 1.21, 0.044, 0.17, 0xad713c);
    for (let i = 0; i < h / 0.18 - 0.2; i++)
      for (const side of [-1, 1]) {
        slat(
          x + side * 0.589,
          0.09 + i * 0.18,
          z,
          0.03,
          0.165,
          1.04,
          i % 2 ? 0x9c6436 : 0x865130,
        );
        slat(
          x,
          0.09 + i * 0.18,
          z + side * 0.524,
          1.18,
          0.165,
          0.025,
          0x8f5a32,
        );
      }
    for (const side of [-1, 1])
      slat(x + side * 0.49, h / 2, z, 0.052, h + 0.008, 1.078, 0x403532);
  }
  // Low striped canopy over the night vendor's folded stock.
  solid(-2.57, 42.59, 1.48, 1.92, 1.62);
  slat(-2.57, 0.76, 42.59, 1.44, 1.52, 1.87, 0x322321);
  for (let i = 0; i < 12; i++) {
    const z = 41.71 + i * 0.16,
      color = i % 3 === 0 ? 0xf2cf98 : 0x9f2820;
    slat(-2.57, 1.585, z, 1.51, 0.07, 0.16, color);
    slat(-1.825, 1.48, z, 0.032, 0.19, 0.16, color);
  }
  for (let i = 0; i < 4; i++)
    slat(-1.849, 0.7, 42.59 + (i - 1.5) * 0.46, 0.037, 1.37, 0.441, 0x623020);
  const timber = new T.TextureLoader().load(grain);
  timber.wrapS = timber.wrapT = T.RepeatWrapping;
  timber.anisotropy = 4;
  const wood = new T.MeshStandardMaterial({
    vertexColors: true,
    map: timber,
    roughness: 0.8,
  });
  wood.color.setRGB(1.8, 1.8, 1.8);
  group.add(new T.Mesh(mergeGeometries(parts), wood));
  const blind = new T.Group();
  group.add(blind);
  blind.position.set(0, 3.38, 25.18);
  const reed = [];
  for (let j = 0; j < 54; j++)
    reed.push(
      new T.BoxGeometry(5.26, 0.052, 0.046).translate(0, -0.032 - j * 0.06, 0),
    );
  for (let j = -3; j <= 3; j++)
    reed.push(
      new T.BoxGeometry(0.022, 3.24, 0.054).translate(j * 0.79, -1.62, 0),
    );
  blind.add(
    new T.Mesh(
      mergeGeometries(reed),
      new T.MeshStandardMaterial({ color: 0xcb9254, map: timber }),
    ),
  );
  const plate = new T.Group();
  group.add(plate);
  const porcelain = new T.MeshStandardMaterial({
    color: 0xf4ecd6,
    roughness: 0.19,
  });
  plate.add(
    new T.Mesh(new T.CylinderGeometry(0.151, 0.1, 0.028, 44), porcelain),
  );
  for (const r of [0.105, 0.141]) {
    const rim = new T.Mesh(
      new T.TorusGeometry(r, 0.005, 6, 42),
      new T.MeshStandardMaterial({ color: 0x163893 }),
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.014;
    plate.add(rim);
  }
  const trail = new T.Group();
  group.add(trail);
  const sparks = new T.InstancedMesh(
    new T.SphereGeometry(0.015, 8, 6),
    new T.MeshBasicMaterial({ color: 0xffd181 }),
    32,
  );
  sparks.frustumCulled = false;
  trail.add(sparks);
  return { group, plate, blind, blocks, trail, sparks };
}

export function fishRun(
  scene,
  solids,
  story,
  cats,
  hero,
  cook,
  react,
  say,
  tone,
) {
  const { group, plate, blind, blocks, trail, sparks } = stalls(scene, solids);
  const fish = mackerel();
  fish.name = "焼き鯖";
  scene.add(fish);
  const [sumi, tom, kit] = cats.cats;
  const ground = new V(),
    start = new V(),
    mat = new T.Matrix4();
  let state, since, slide, scent, busy, raised, passing, visited;
  const change = (s, t) => {
    state = s;
    since = t;
  };
  function reset(sim, t) {
    for (const b of blocks) sim.enable(b, story.story);
    group.visible = story.story;
    plate.position.copy(dishStart);
    plate.rotation.x = 0;
    fish.visible = trail.visible = false;
    change(story.stage === 4 ? "carry" : "ask", t);
    slide = null;
    scent = 0;
    busy = false;
    visited = false;
    passing = null;
    raised = story.stage >= 7 ? 1 : 0;
    blind.scale.y = 1 - 0.9 * raised;
    cats.relay(story.stage === 5 || story.stage === 6 ? "arrived" : null);
  }
  function action(p, t) {
    if (
      story.stage === 3 &&
      state === "ask" &&
      p.y < 0.12 &&
      t - since > 0.94 &&
      visited &&
      dist(p, dishStart) < 0.92
    )
      return "小皿を前足で返す";
    if (
      state === "ground" &&
      Math.abs(p.y - ground.y) < 0.13 &&
      dist(p, ground) < 1.04
    )
      return "魚をくわえる";
    if (story.stage === 4 && state === "carry") {
      if (
        p.y < 0.12 &&
        kit.root.position.y < 0.1 &&
        cats.target(p, t, "ハチ").endsWith("ハチ")
      )
        return "魚を渡す　・　ハチ";
      if (p.y < 0.1 && p.z > 26 && p.z < 45.7 && Math.abs(p.x) < 3.38)
        return "魚をそっと置く";
    }
    return "";
  }
  function offer(t) {
    change("offer", t);
    react("food", t);
    say("「おまえ、あの子の友達か。半分こだぞ」", 2.4);
  }
  function call(p, t) {
    if (story.stage !== 3 || state !== "ask" || dist(p, cook.position) > 2.35)
      return false;
    if (busy) say("「ちょっと待ってな、今ひっくり返すから」");
    else offer(t);
    return true;
  }
  function use(a, p, t) {
    if (a === "小皿を前足で返す") {
      slide = t;
      change("plate", t);
      say("「おっと、拾ってくれたのかい」");
    } else if (a === "魚をくわえる") {
      change("pick", t);
    } else if (a === "魚をそっと置く") {
      const ang = hero.root.rotation.y;
      ground.set(p.x - 0.5 * Math.sin(ang), 0.039, p.z - 0.5 * Math.cos(ang));
      if (
        solids.some(
          (b) =>
            !b.disabled &&
            !b.dynamic &&
            b.top > 0.06 &&
            b.y - b.h / 2 < 0.1 &&
            Math.abs(b.x - ground.x) < b.w / 2 + 0.18 &&
            Math.abs(b.z - ground.z) < b.d / 2 + 0.18,
        )
      ) {
        say("ここは狭い。少し離れて置こう。");
        return true;
      }
      change("put", t);
    } else return false;
    const goal = state === "plate" ? dishStart : ground;
    hero.root.rotation.y = Math.atan2(p.x - goal.x, p.z - goal.z);
    return true;
  }
  function before(p, t, m) {
    if (!visited && story.stage === 3 && dist(p, cook.position) < 3.45) {
      visited = true;
      since = t;
      tone(940, 0.19, 550);
    }
    busy = state === "ask" && story.stage === 3 && (t - since) % 5.4 < 2.25;
    const age = t - since;
    if (story.stage === 3 && state === "ask") {
      const u = visited ? smooth(t - since, 0, 0.94) : 0;
      plate.position.lerpVectors(dishEnd, dishStart, u);
      plate.rotation.x = 0.39 * Math.sin(5 * Math.PI * u) * (1 - u);
    }
    if (state === "plate") {
      const u = smooth(t - slide, 0.15, 0.87);
      plate.position.lerpVectors(dishStart, dishEnd, u);
      plate.rotation.x = 0.22 * Math.sin(u * 7 * Math.PI) * (1 - u);
      if (u === 1) {
        tone(1090, 0.2, 640);
        offer(t);
      }
    }
    if (state === "offer" && age >= 1.33) {
      ground.copy(serving);
      change("ground", t);
      tone(360, 0.12, 215);
    }
    if (state === "pick" && age > 0.78) {
      change("carry", t);
      story.event(3);
      say("ハチのもとへ。左の縞のひさしも通れそうだ。", 3);
    }
    if (state === "put" && age > 0.67) {
      change("ground", t);
      say("鼻を利かせれば、また見つけられる。");
    }
    m.carry = state === "carry" && !cats.meet;
    m.bite = ["pick", "put"].includes(state)
      ? Math.sin(Math.PI * clamp((t - since) / 0.72, 0, 1)) ** 2
      : 0;
  }
  function after(p, t, dt) {
    const age = t - since,
      meeting = cats.meet;
    group.visible = story.story && p.z > 3 && p.z < 66;
    plate.visible = story.stage === 3 || slide !== null;
    // Roll about whichever edge is touching the pavement. The bottom
    // is narrower than the raised lip of the porcelain.
    const sin = Math.abs(Math.sin(plate.rotation.x)), cos = Math.cos(plate.rotation.x);
    plate.position.y = Math.max(.1*sin+.014*cos, .151*sin-.014*cos) - .003;
    fish.visible = false;
    if (story.stage === 7 && sumi.root.position.z < 26.6)
      raised = Math.min(1, raised + dt * 1.45);
    blind.scale.y = 1 - 0.9 * smooth(raised, 0, 1);
    if (!story.story || story.stage < 3 || story.stage > 6) {
      trail.visible = false;
      return;
    }
    fish.scale.setScalar(1);
    if (meeting?.share && state === "carry") {
      const u = smooth(t - meeting.start, 0.23, 1.19);
      hero.hold(fish, t);
      fish.position.lerp(
        kit.root.position.clone().lerp(p, 0.33).setY(0.055),
        u,
      );
      fish.scale.setScalar(1 - 0.38 * u);
      if (meeting.done) {
        change("relay", t);
        cats.relay("start");
        passing = t;
      }
    } else if (state === "relay") {
      const u = smooth(t - passing, 0, 0.52);
      kit.hold(fish, t);
      fish.scale.setScalar(0.62 * (1 - smooth(t - cats.arrival, 0, 1.3)));
      fish.position.y *= 0.25 + 0.75 * u;
      if (Number.isFinite(cats.arrival)) {
        const share = smooth(t - cats.arrival, 0, 0.54);
        fish.position.lerp(
          start
            .copy(kit.root.position)
            .lerp(tom.root.position, 0.57)
            .setY(0.039 * fish.scale.x),
          share,
        );
        fish.rotation.x *= 1 - share;
        fish.rotation.z *= 1 - share;
      }
      if (t - cats.arrival > 1.3) change("done", t);
    } else if (state === "carry") hero.hold(fish, t);
    else if (["ground", "pick", "put"].includes(state)) {
      hero.hold(fish, t);
      const u =
        state === "pick"
          ? 1 - smooth(age, 0.29, 0.49)
          : state === "put"
            ? smooth(age, 0.17, 0.39)
            : 1;
      fish.position.lerp(ground, u);
      fish.rotation.x *= 1 - u;
      fish.rotation.z *= 1 - u;
      const angle = fish.rotation.y;
      fish.rotation.y += Math.atan2(Math.sin(.31-angle),Math.cos(.31-angle))*u;
    }
    trail.visible = state === "ground" && scent > t;
    if (trail.visible) {
      for (let i = 0; i < 32; i++) {
        const u = (i / 32 + t * 0.36) % 1;
        mat.makeTranslation(
          p.x + (ground.x - p.x) * u + 0.08 * Math.sin(17 * u + t * 4),
          0.085 + 0.05 * Math.sin(21 * u + t * 3),
          p.z + (ground.z - p.z) * u,
        );
        sparks.setMatrixAt(i, mat);
      }
      sparks.instanceMatrix.needsUpdate = true;
    }
  }
  function objective(p) {
    if (story.stage < 3 || story.stage > 5) return;
    if (state === "ground" || state === "pick")
      return [ground, "焼き魚に近づいてくわえる"];
    if (story.stage === 3) {
      if (state !== "ask") return [serving, "店主の手元を見守る"];
      if (dist(p, cook.position) > 2.35)
        return [cook.position, "左の浜焼き店へ　屋台から店主を観察"];
      return [
        cook.position,
        busy
          ? "仕込み中　小皿を返すか、手が空くのを待つ"
          : "店主に鳴きかけるか、白い小皿を返す",
      ];
    }
    if (story.stage === 5 && state === "relay")
      return [kit.root.position, "魚を分けに行くハチを追う"];
  }
  return {
    reset,
    action,
    call,
    use,
    before,
    after,
    objective,
    fish,
    plate,
    sniff(t) {
      if (state !== "ground") return false;
      scent = t + 9;
      say("焼き魚の匂いが残っている。");
      return true;
    },
    get working() {
      return busy;
    },
    get carrying() {
      return state === "carry" || state === "pick" || state === "put";
    },
    get locked() {
      return ["pick", "put", "plate"].includes(state);
    },
    get state() {
      return state;
    },

    get opening() {
      return raised;
    },
  };
}
