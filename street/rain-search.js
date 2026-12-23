import { bolts } from "./fasteners.js";
import * as T from "three";

const { sin, cos, PI } = Math;
const smooth = T.MathUtils.smoothstep;
const near = (p, x, z, r) => Math.hypot(p.x - x, p.z - z) < r;
export const underAwning = (p) => p.x > -0.18 && p.z < -6.83 && p.z > -8.99;
export function rainSearch(scene, hit, box, plain, light) {
  // Use the same reflective asphalt as the rest of the lane.
  const water = scene.getObjectByName("AsphaltReflection").material.uniforms;
  const paper = new T.Group();
  scene.add(paper);
  const grate = 0x30383e;
  box(grate, -0.68, 0.009, -2.19, 0.87, 0.015, 0.53);
  for (let i = -6; i <= 6; i++)
    box(0x889398, -0.68 + 0.062 * i, 0.02, -2.19, 0.022, 0.023, 0.5);
  paper.add(wetFlyers());
  // Twin mains have a single broad collision surface and a separate jump target at the coupling.
  const steel = new T.MeshStandardMaterial({
    color: 0x326582,
    metalness: 0.53,
    roughness: 0.38,
  });
  const ring = new T.MeshStandardMaterial({
    color: 0xaf8a51,
    metalness: 0.6,
    roughness: 0.41,
  });
  const flanges = [];
  for (const x of [0.526, 0.894]) {
    for (const z of [null, -2.43, -3.76, -5.17, -5.98]) {
      const r = z ? 0.194 : 0.181;
      const tube = new T.Mesh(
        new T.CylinderGeometry(r, r, z ? 0.083 : 3.86, 24),
        z ? ring : steel,
      );
      tube.rotation.x = PI / 2;
      tube.position.set(x, 0.34, z ?? -4.17);
      scene.add(tube);
      if (z) {
        for (const side of [-1, 1]) {
          const collar = new T.Mesh(
            new T.TorusGeometry(0.19, 0.009, 6, 32),
            ring,
          );
          collar.position.set(x, 0.34, z + 0.031 * side);
          scene.add(collar);
          for (let i = 0; i < 6; i++) {
            const a = ((i + 0.5) * PI) / 3;
            flanges.push([
              x + 0.189 * cos(a),
              0.34 + 0.189 * sin(a),
              z + 0.042 * side,
              0,
              0,
              side,
            ]);
          }
        }
      }
    }
  }
  bolts(scene, flanges, 0.012);
  for (const z of [-2.43, -3.76, -5.17, -5.98]) {
    box(grate, 0.71, 0.105, z, 0.78, 0.21, 0.11);
    box(0x6cecff, 0.71, 0.54, z, 0.71, 0.017, 0.047, light);
  }
  hit(0.71, 0.265, -2.69, 0.73, 0.53, 0.9);
  hit(0.71, 0.265, -4.62, 0.73, 0.53, 2.96).tread = true;
  // Fabric and wall brackets are part of Underpass.glb.
  hit(0.94, 1.58, -7.96, 2.38, 0.07, 2.24);
  for (const x of [0.36, 0.64]) box(grate, x, 0.022, -10.97, 0.04, 0.044, 3.82);
  const spray = new T.BufferGeometry(),
    drops = new Float32Array(96 * 3);
  spray.setAttribute(
    "position",
    new T.BufferAttribute(drops, 3).setUsage(T.DynamicDrawUsage),
  );
  const beads = new T.Points(
    spray,
    new T.PointsMaterial({
      color: 0xcdeeff,
      size: 0.018,
      transparent: true,
      depthWrite: false,
    }),
  );
  scene.add(beads);
  beads.frustumCulled = false;
  const reply = new T.Vector3();
  let phase, age, side, drain, shake, echo, route, pass, inspect, pool;
  function set(next) {
    phase = next;
    age = 0;
  }
  function reset(stage, saved) {
    side = Math.random() < 0.5 ? -1 : 1;
    reply.set(side * 1.42, 0.31, -0.87);
    set(
      stage >= 17
        ? "together"
        : stage === 16
          ? saved
            ? "found"
            : "listen"
          : "shelter",
    );
    route = saved;
    drain = saved === "drain" || (stage >= 17 && saved !== "pipe") ? 1 : 0;
    shake = echo = 10;
    inspect = 0;
    pass = 0;
    beads.visible = false;
    water.flood.value = 1 - drain;
    water.echo.value = 0;
    water.signal.value = 0;
    paper.position.set(-0.68, 0.04, -2.19);
    paper.scale.setScalar(1);
    paper.visible = drain === 0;
  }
  reset(11);
  function action(p) {
    if (p.y > 0.12) return;
    if (near(p, 0, 2.68, 1.65)) {
      if (phase === "shelter") return "雨宿りする";
      if (phase === "listen") return "スミを呼ぶ";
    }
    if (phase === "pools" && Math.abs(p.x) > 0.22 && p.z < 0.92)
      return "水面をのぞく";
    if (phase === "choice" && near(p, -0.68, -2.19, 0.88))
      return "排水口の紙をかき出す";
    if (phase === "found" && underAwning(p) && near(p, 1.26, -7.96, 1.75))
      return "スミと雨宿りする";
  }
  function use(p, fx) {
    const { say, tone, call } = fx;
    if (!action(p)) return;
    switch (phase) {
      case "shelter":
        shake = 0;
        set("drying");
        tone(135, 0.18, 48, "triangle");
        return 1.28;
      case "listen":
        set("passing");
        say("ガタン、ゴトン……頭の上を電車が通る。", 1.94);
        return 2.25;
      case "pools":
        inspect = 0.41;
        pool = [Math.sign(p.x) * 0.74, -0.61];
        if (p.x * side < 0) {
          say("雨粒だけだ。もう一方の水面は？", 2);
          echo = 3.02;
          return 0.42;
        }
        set("choice");
        say("黒い耳が動いた。奥の赤いひさしまで行こう。", 3);
        return 0.45;
      case "choice":
        set("pull");
        tone(170, 0.18, 60, "triangle");
        return 1.58;
      case "found":
        set("rest");
        shake = 0;
        call(425, 0.52, new T.Vector3(1.26, 0.3, -7.96));
        say("スミの隣で耳を澄ます。雨の向こうに、川の音。", 3);
        return 2.7;
    }
  }
  function step(p, dt, sim, fx) {
    const { say, call, tone, advance } = fx;
    const m = sim.motion;
    age += dt;
    inspect = Math.max(0, inspect - dt);
    if (inspect > 0) m.nod = -0.55 * sin((PI * inspect) / 0.41);
    shake += dt;
    echo += dt;
    pass = phase === "passing" ? Math.min(1, age / 1.94) : 0;
    if (phase === "drying" && age >= 1.27) {
      set("listen");
      advance();
    }
    if (phase === "passing" && age > 2.18) {
      set("pools");
      echo = 0;
      call(466, 0.64, reply);
      say("ミャア……青い光の下で、水面が揺れた。", 2.5);
    }
    if (phase === "pools" && echo > 3.9) {
      echo = 0;
      call(466, 0.53, reply);
    }
    if (phase === "pull") {
      if (age > 0.35 && age - dt <= 0.35) tone(123, 0.27, 47, "triangle");
      if (age > 0.76 && age - dt <= 0.76) tone(227, 0.46, 55, "triangle");
      drain = smooth(age, 0.66, 1.56);
      if (drain === 1) {
        route = "drain";
        set("found");
        say("水が引いて、小さな足跡が現れた。", 2.4);
      }
    }
    if (phase === "choice" && p.z < -5.41 && p.y > 0.48 && !m.air) {
      route = "pipe";
      set("found");
      say("ひさしの下に、緑の目がふたつ。", 2.4);
    }
    if (phase === "rest" && age > 2.69) {
      set("together");
      advance();
    }
    water.signal.value = phase === "pools" ? side : 0;
    water.echo.value = phase === "pools" ? echo : 0;
    water.flood.value = 1 - drain;
    paper.visible = drain < 1;
    paper.position.set(
      -0.68 - 0.34 * drain,
      0.04 + 0.16 * sin(PI * drain),
      -2.19 + 0.42 * drain,
    );
    paper.rotation.y = drain * 1.8;
    paper.scale.setScalar(1 - drain);
    const moving = shake < 1.1 ? sin((PI * shake) / 1.1) : 0;
    m.shake = moving * sin(shake * 36);
    m.lean = 0.2 * m.shake;
    m.tilt = 0.34 * moving * sin(shake * 36 + 1.1);
    m.ears = 0.38 * moving;
    m.blink = 0.86 * moving;
    if (phase === "passing") m.nod = 0.3 * sin(age * 1.4);
    if (phase === "pull") {
      m.table = true;
      m.swat = sin(PI * Math.min(1, age / 0.9) * 3) ** 2;
      m.nod = -0.45;
      m.load = 0.55;
    }
    if (phase === "rest" && age > 1.1) {
      m.sit = smooth(age, 1.1, 1.58) * (1 - smooth(age, 2.36, 2.68));
      m.blink = 0.88 * sin((age - 1.1) * 2) ** 2;
      m.load = 0.31;
    }
    beads.visible = shake < 1.18;
    if (beads.visible) {
      beads.position.copy(p);
      for (let i = 0; i < 96; i++) {
        const a = i * 2.4,
          u = shake - (i % 17) * 0.037;
        drops[i * 3] = cos(a) * (0.12 + 1.8 * u);
        drops[i * 3 + 1] = u < 0 ? -1 : 0.42 + (i % 9) * 0.21 * u - 5 * u * u;
        drops[i * 3 + 2] = sin(a) * (0.34 + 1.4 * u);
      }
      beads.material.opacity = 0.9 * (1 - smooth(shake, 0.86, 1.18));
      spray.attributes.position.needsUpdate = true;
    }
  }
  function guard(sim) {
    const p = sim.p;
    if (phase === "together") return;
    // Stop at the waterline. Keep the paws on the paired pipes while crossing.
    if (
      phase === "shelter" ||
      phase === "drying" ||
      phase === "listen" ||
      phase === "passing"
    )
      p.z = Math.max(1.35, p.z);
    else if (phase === "pools") p.z = Math.max(-0.21, p.z);
    else if (!route) {
      if (p.z < -2.02 && p.y > 0.46 && Math.abs(p.x - 0.71) < 0.37)
        p.x = T.MathUtils.clamp(p.x, 0.54, 0.88);
      else p.z = Math.max(-2.02, p.z);
    }
    if (route === "pipe" && p.z > -5.49) p.z = -5.49;
    if (phase === "found" || phase === "rest") p.z = Math.max(-8.48, p.z);
  }
  function goal() {
    switch (phase) {
      case "shelter":
      case "drying":
        return ["高架下の灯りで雨宿りする", 0, 2.68];
      case "listen":
        return ["軒下で鳴いて青い灯りの先を探る", 0, 2.68];
      case "passing":
        return ["電車が通り過ぎるのを待つ", 0, 1];
      case "pools":
        return ["返事のした水たまりをのぞく", 0, -1];
      case "choice":
      case "pull":
        return ["左の排水口か、右の配管へ", 0, -2.6];
      default:
        return ["赤いひさしでスミと雨宿り", 0.28, -7.8];
    }
  }
  return {
    reset,
    action,
    use,
    step,
    guard,
    goal,
    get phase() {
      return phase;
    },
    get side() {
      return side;
    },
    get pass() {
      return pass;
    },
    get focus() {
      return phase === "passing"
        ? smooth(age, 0.18, 1.82)
        : phase === "pools"
          ? 1
          : phase === "choice"
            ? 0.66 + 0.34 * (1 - smooth(age, 0, 0.64))
            : phase === "pull"
              ? 0.66
              : phase === "found"
                ? 0.66 * (1 - smooth(age, 0, 1))
                : 0;
    },
    get route() {
      return route;
    },
    get target() {
      if (inspect > 0) return pool;
      return phase === "pull"
        ? [-0.68, -2.19]
        : phase === "rest"
          ? [1.26, -7.96]
          : null;
    },
    get river() {
      return phase === "rest"
        ? smooth(age, 0.5, 2.5)
        : phase === "together"
          ? 1
          : 0;
    },
    get shaking() {
      return shake < 1.1;
    },
    get rest() {
      return smooth(age, 0.1, 0.81) * (1 - smooth(age, 2.35, 2.65));
    },
    get hint() {
      if (phase === "shelter") return "柱の間の乾いた場所まで進もう";
      if (phase === "pools") return "左右の波紋を見比べよう";
      if (phase === "choice")
        return "紙をかき出すか、青い配管に向かってジャンプ";
      if (phase === "pull") return "水が引いていく";
      if (phase === "listen") return "軒下で鳴いてみよう";
      return "";
    },
  };
}

// Keep all five sheets in a single draw while the cat pulls them off the grate.
function wetFlyers() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const c = canvas.getContext("2d");
  c.fillStyle = "#ead6ab";
  c.fillRect(0, 0, 512, 512);
  c.fillStyle = "#913d21";
  c.font = "bold 58px serif";
  c.fillText("月見川　夏祭り", 42, 91);
  c.fillRect(30, 112, 452, 7);
  c.fillStyle = "#48403a";
  c.font = "28px serif";
  c.fillText("商店街からのお知らせ", 36, 165);
  for (let col = 0; col < 3; col++)
    for (let j = 0; j < 24; j++)
      c.fillRect(35 + col * 149, 198 + j * 11, j % 6 ? 132 : 82, 4);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const positions = [],
    uv = [],
    colors = [],
    indices = [];
  for (let k = 0; k < 5; k++) {
    const angle = 0.52 * sin(k * 4);
    for (let j = 0; j <= 12; j++)
      for (let i = 0; i <= 12; i++) {
        const u = i / 12,
          v = j / 12;
        const x = (u - 0.5) * 0.315,
          z = (v - 0.5) * 0.37;
        const fold = Math.max(0, u + v - 1.7);
        const stain = 0.69 + 0.12 * sin(u * 9 + k) * cos(v * 13) + k * 0.046;
        const n = positions.length / 3;
        positions.push(
          0.129 * (((k * 3) % 5) - 2) + x * cos(angle) - z * sin(angle),
          -0.004 + k * 0.006 + 0.002 * sin(i * 2 + j + k) + fold * fold * 0.65,
          0.04 * sin(k * 3.7) + x * sin(angle) + z * cos(angle),
        );
        colors.push(stain, stain, stain);
        uv.push(u, 1 - v);
        if (i && j) indices.push(n - 14, n - 1, n, n, n - 13, n - 14);
      }
  }
  const geometry = new T.BufferGeometry();
  for (const [name, data, size] of [
    ["position", positions, 3],
    ["uv", uv, 2],
    ["color", colors, 3],
  ])
    geometry.setAttribute(name, new T.Float32BufferAttribute(data, size));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({
      map,
      vertexColors: true,
      roughness: 0.52,
      side: T.DoubleSide,
    }),
  );
}
