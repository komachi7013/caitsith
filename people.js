import { extension } from "./street/housing-layout.js";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import castURL from "./cast/Neighbors.glb?url";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { mobile } from "./touch.js";
import { scene, pedestrian, solids } from "./world.js";
const { sin, cos, PI, atan2, acos, hypot } = Math;
const { smoothstep: smooth, damp, clamp } = T.MathUtils;
const turn = (a) => atan2(sin(a), cos(a));
const pulse = (t, len) => smooth(t, 0, 0.31) * (1 - smooth(t, len - 0.48, len));
const cast = (await new GLTFLoader().loadAsync(castURL)).scene;
scene.add(cast);
function footShadow() {
  const c = document.createElement("canvas");
  c.width = c.height = 80;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(40, 40, 2, 40, 40, 40);
  g.addColorStop(0, "#120c18");
  g.addColorStop(0.6, "#120c1888");
  g.addColorStop(1, "#120c1800");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 80, 80);
  const mesh = new T.Mesh(
    new T.PlaneGeometry(0.32, 0.49).rotateX(-PI / 2),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(c),
      transparent: true,
      depthWrite: false,
    }),
  );
  scene.add(mesh);
  return mesh;
}
export function snack() {
  const fish = new T.Group();
  const silver = new T.MeshStandardMaterial({
    color: 0xe0b984,
    metalness: 0.2,
    roughness: 0.38,
  });
  const body = new T.Mesh(new T.SphereGeometry(1, 20, 14), silver);
  body.scale.set(0.076, 0.023, 0.018);
  const tail = new T.Mesh(new T.ConeGeometry(0.028, 0.046, 3), silver);
  tail.rotation.z = -PI / 2;
  tail.position.x = -0.078;
  const eye = new T.Mesh(
    new T.SphereGeometry(0.0045, 8, 6),
    new T.MeshBasicMaterial({ color: 0x21170f }),
  );
  eye.position.set(0.053, 0.005, 0.012);
  fish.add(body, tail, eye);
  scene.add(fish);
  return fish;
}
// The GLB stores the limb segments in their relaxed pose, including a slight
// knee bend. Solve in pelvis space and cancel pelvis rotation at the sole.
function createLegSolver(hips, leg, knee, foot, s) {
  const ankle = leg.position.clone().add(knee.position).add(foot.position);
  const upper = knee.position.length(),
    lower = foot.position.length();
  const restUpper = knee.position.clone().normalize(),
    restLower = foot.position.clone().normalize();
  const target = new T.Vector3(),
    pole = new T.Vector3(),
    shin = new T.Vector3(),
    inverse = new T.Quaternion(),
    worldShin = new T.Quaternion();
  const stance = new T.Euler();
  return (forward, lift, roll, side, yaw) => {
    inverse.copy(hips.quaternion).invert();
    target.copy(ankle);
    target.x += side - hips.position.x;
    target.y += lift + 0.887 - hips.position.y;
    target.z += forward - hips.position.z;
    target.applyQuaternion(inverse).sub(leg.position);
    const length = clamp(target.length(), 0.12, upper + lower - 0.00001);
    target.setLength(length);
    const along =
      (length * length + upper * upper - lower * lower) / (2 * length);
    pole.set(s * 0.1, 0, 1).applyQuaternion(inverse);
    pole
      .addScaledVector(target, -pole.dot(target) / (length * length))
      .setLength(Math.sqrt(Math.max(0, upper * upper - along * along)))
      .addScaledVector(target, along / length);
    shin.copy(target).sub(pole).normalize();
    leg.quaternion.setFromUnitVectors(restUpper, pole.normalize());
    worldShin.setFromUnitVectors(restLower, shin);
    knee.quaternion.copy(leg.quaternion).invert().multiply(worldShin);
    foot.quaternion
      .setFromEuler(stance.set(roll, s * 0.073 + yaw, 0, "YXZ"))
      .premultiply(inverse)
      .premultiply(worldShin.invert());
  };
}
function actor(id, x, y, z, angle, height, lane) {
  const source = cast.getObjectByName(id);
  const root = lane ? clone(source) : source;
  if (lane) {
    root.name = "MarketGuest" + lane.index;
    cast.add(root);
    root.traverse((m) => {
      if (
        !m.isMesh ||
        !["Ochre", "Parka", "Selvage", "Workwear", "Indigo"].includes(
          m.material.name,
        )
      )
        return;
      m.material = m.material.clone();
      m.material.color.set(lane.tint);
    });
  }
  root.position.set(x, y, z);
  root.scale.setScalar(height / 1.75);
  root.rotation.y = angle;
  const bone = (name) => root.getObjectByName(id + name);
  const hips = bone("Hips"),
    spine = bone("Spine"),
    head = bone("Head");
  const face = [];
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    if (obj.morphTargetDictionary) face.push(obj);
    obj.receiveShadow = true;
    obj.frustumCulled = false;
    const mat = obj.material;
    if (/bob|short|eyebrow/.test(mat.name)) {
      mat.transparent = false;
      mat.alphaTest = 0.31;
      mat.side = T.DoubleSide;
      mat.depthWrite = true;
    }
    if (mat.name.includes("skin")) {
      mat.emissive.setHex(0x351709);
      mat.emissiveIntensity = 0.31;
    }
    if (mat.map) mat.map.anisotropy = 4;
  });
  const limbs = [-1, 1].map((s) => ({
    s,
    arm: bone("Arm" + s),
    elbow: bone("Elbow" + s),
    leg: bone("Leg" + s),
    knee: bone("Knee" + s),
    shadow: footShadow(),
    foot: bone("Foot" + s),
    eye: bone("Eye" + s),
  }));
  for (const limb of limbs)
    limb.solve = createLegSolver(hips, limb.leg, limb.knee, limb.foot, limb.s);
  const home = !lane && id === "Home",
    chef = id === "Cook",
    walking = lane ? !!lane.speed : id === "Walk";
  const fish = chef ? snack() : null;
  if (fish) fish.name = "OfferedFish";
  const castFrom = new T.Vector3(),
    landing = new T.Vector3();
  const strideLength = 1.19,
    speedLimit = lane?.speed || 1.096;
  let turning = 0,
    nod = 0,
    pause = 0,
    release = -1,
    turnStart = 0;
  const offset = lane ? lane.index * 1.17 : home ? 0.83 : chef ? 2.06 : 0;
  let look = 0,
    tilt = 0,
    focus = 0,
    phase = lane ? lane.index * 0.23 : 0,
    pace = 0,
    heading = lane && angle === PI ? -1 : 1,
    wait = 0,
    stop = 0;
  function update(p, t, dt, events) {
    const dx = p.x - root.position.x,
      dz = p.z - root.position.z;
    const d = hypot(dx, dz),
      same = home ? p.x > 2.3 && p.y > 2.4 && p.z < -3 : p.y < 1.8;
    const call = same && d < 3.6 ? pulse(t - events.voice, 1.82) : 0;
    const shock = home ? pulse(t - events.noise, 2.2) : 0;
    const claws = home ? pulse(t - events.scratch, 2.35) : 0;
    const age = t - events.food;
    const feed = chef
      ? smooth(age, 0, 0.65) * (1 - smooth(age, 1.76, 2.76))
      : 0;
    const extend = chef
      ? smooth(age, 0.28, 0.87) * (1 - smooth(age, 1.12, 1.96))
      : 0;
    const listen = t - events.voice;
    nod = damp(nod, call, 8, dt);
    const greet =
      nod * smooth(listen, 0.19, 0.62) * (1 - smooth(listen, 1.05, 1.66));
    const now = t + offset;
    let stride = 0;
    if (walking) {
      const ahead = dz * heading;
      const blocked =
        same && Math.abs(dx) < 0.87 && ahead > -0.18 && ahead < 1.46;
      stop = blocked ? stop + dt : 0;
      if (
        wait <= 0 &&
        (root.position.z * heading >
          (lane
            ? heading > 0
              ? lane.hi
              : -lane.lo
            : heading > 0
              ? 5.73
              : 5.27) ||
          stop > 2.5)
      ) {
        turnStart = root.rotation.y;
        wait = 1.23;
        stop = 0;
      }
      const slow =
        same && Math.abs(dx) < 1.18 && ahead > 0 ? smooth(ahead, 1.4, 2.28) : 1;
      const speed =
        wait > 0 || blocked || call > 0.09
          ? 0
          : speedLimit * (0.42 + 0.58 * slow);
      pace = damp(pace, speed, blocked ? 11 : 7, dt);
      const travel = pace * dt;
      root.position.z += travel * heading;
      if (lane) lane.z = root.position.z;
      else pedestrian.z = root.position.z;
      phase = (phase + travel / strideLength) % 1;
      stride = Math.min(1, pace / speedLimit);
      turning = 0;
      if (wait > 0) {
        wait = Math.max(0, wait - dt);
        turning = smooth(1.23 - wait, 0.23, 1.18);
        root.rotation.y = turnStart + PI * turning;
        if (!wait) {
          heading *= -1;
          root.rotation.y = heading === 1 ? 0 : PI;
          phase = 0;
        }
      }
      pause = damp(pause, blocked || call > 0.09 ? 1 : 0, 5, dt);
    }
    const toCat = turn(atan2(dx, dz) - root.rotation.y);
    const notice = same
      ? (1 - smooth(d, 1.6, 4.1)) * (1 - smooth(Math.abs(toCat), 1.86, 2.87))
      : 0;
    focus = damp(focus, Math.max(notice, call, feed, shock, claws), 6, dt);
    const yaw = clamp(toCat, -1.36, 1.36) * focus;
    const pitch =
      clamp(
        atan2(
          root.position.y + 1.56 * root.scale.y - p.y - 0.32 - feed * 0.35,
          Math.max(0.3, d),
        ),
        -0.45,
        1.1,
      ) * focus;
    look = damp(look, yaw, 5.9, dt);
    tilt = damp(tilt, pitch, 5.5, dt);
    const beat = phase * 2 * PI;
    const lean =
      0.105 * focus +
      0.117 * pause +
      (chef ? 0.085 : 0) * greet +
      0.56 * feed +
      0.119 * claws -
      0.143 * shock +
      0.064 * stride;
    const squat =
      0.011 +
      0.306 * feed +
      (chef ? 0.078 : 0.036) * nod +
      0.036 * claws +
      0.008 * sin(now * 2.2) +
      stride * (0.048 + 0.031 * cos(2 * beat - 0.51)) +
      0.024 * pause;
    hips.position.set(
      -0.033 * stride * sin(beat - 0.19) +
        0.009 * sin(now * 1.42) +
        0.029 * feed -
        0.021 * pause,
      0.887 - squat,
      -0.199 * feed - 0.029 * pause,
    );
    hips.rotation.set(
      0,
      0.092 * stride * cos(beat - 0.24),
      0.032 * stride * sin(beat - 0.24),
    );
    spine.rotation.set(
      lean + 0.012 * sin(now * 2.77),
      (0.32 + 0.27 * feed) * look -
        0.168 * stride * cos(beat - 0.37) +
        0.19 * sin(PI * turning),
      0.024 * sin(now * 1.4) + 0.044 * nod - 0.066 * extend,
      "YXZ",
    );
    head.rotation.set(
      clamp(
        0.84 * tilt -
          lean +
          0.021 * sin(now * 2.6) +
          0.058 * nod * sin(7 * listen) +
          0.095 * greet +
          0.058 * extend,
        -0.31,
        0.58,
      ),
      (0.57 - 0.26 * feed) * look +
        0.26 * sin(PI * turning) +
        0.058 * sin(now * 1.08) +
        0.079 * stride * cos(beat),
      (walking ? -0.17 : chef ? 0.08 : 0.14) * nod -
        0.075 * shock +
        0.026 * cos(now * 1.7),
      "YXZ",
    );
    const eyes = {
      Blink: Math.max(
        Math.exp(-1 * (((now % 3.73) - 1.21) / 0.053) ** 2),
        0.88 * call * Math.exp(-(((listen - 0.29) / 0.069) ** 2)),
      ),
      Smile: clamp(
        0.07 +
          0.23 * focus +
          0.52 * feed +
          0.38 * call -
          0.64 * shock -
          0.43 * claws,
        0,
        0.89,
      ),
      Brow: 0.13 + 0.4 * nod - 0.17 * greet + 0.71 * shock + 0.52 * claws,
      Speak:
        (0.22 * feed + 0.32 * shock + 0.12 * call) * (0.6 + 0.4 * sin(t * 21)),
    };
    for (const m of face)
      for (const [name, index] of Object.entries(m.morphTargetDictionary))
        m.morphTargetInfluences[index] = eyes[name] || 0;
    for (const { s, solve, foot, arm, elbow, eye, shadow } of limbs) {
      eye.rotation.set(
        0.18 * tilt,
        clamp(0.12 * look + 0.24 * (yaw - look), -0.27, 0.27) -
          s * 0.018 * focus,
        0,
        "YXZ",
      );
      // Each shoe stays on the ground for 59% of a cycle. Forward travel
      // follows actual distance, so the two sides keep time during braking.
      const cycle = (phase + (s === 1 ? 0.5 : 0)) % 1;
      const swing = clamp((cycle - 0.59) / 0.41, 0, 1);
      const step = strideLength / root.scale.y;
      const forward = step * (0.295 - cycle + smooth(swing, 0, 1)) * stride;
      const turnStep = sin(PI * clamp(turning * 2 - (s === 1 ? 0 : 1), 0, 1));
      const roll =
        stride *
        (0.34 * sin(PI * swing * 2) * sin(PI * swing) +
          0.24 * smooth(cycle, 0.448, 0.59) * (1 - smooth(cycle, 0.59, 0.73)) -
          0.115 * (1 - smooth(cycle, 0, 0.094)) -
          0.115 * smooth(cycle, 0.926, 1));
      const lift =
        stride * 0.086 * sin(PI * swing) ** 1.65 +
        0.053 * turnStep +
        Math.max(0.159 * roll, -0.063 * roll);
      solve(
        forward,
        lift,
        roll,
        s * (0.018 * feed - 0.036 * stride),
        0.45 * turnStep,
      );
      const offer = s === -1 ? extend : 0;
      const hello =
        (walking && s === 1 ? 0.82 : chef && s === -1 ? 0.52 : 0) * greet;
      const raise = s === 1 ? shock + 0.58 * claws : 0.33 * shock;
      arm.rotation.set(
        (home ? 0.025 * s : 0.084) -
          0.3 * s * stride * cos(beat - 0.52) -
          0.36 * hello -
          0.71 * offer -
          0.23 * feed -
          0.51 * raise +
          0.028 * sin(now * 2.6 + s) -
          lean * 0.5,
        0,
        s *
          ((home ? 0.033 : 0.064) +
            0.036 * feed +
            0.085 * hello +
            0.19 * raise +
            0.037 * call),
      );
      elbow.rotation.set(
        -0.146 -
          (0.155 + 0.119 * s * cos(beat - 0.76)) * stride -
          0.26 * offer -
          0.91 * hello -
          0.44 * feed * (1 - extend) -
          1.07 * raise -
          0.25 * nod -
          0.06 * sin(now * 1.63 + s),
        s * 0.12,
        -s * (0.044 + 0.23 * raise + 0.15 * hello + 0.29 * offer),
      );
      shadow.position.set(0, 0, 0.053);
      foot.localToWorld(shadow.position);
      shadow.material.opacity = 0.83 * Math.exp(-lift * 10);
      shadow.position.y = y + 0.006;
      shadow.rotation.y = root.rotation.y;
      if (fish && s === -1) {
        fish.visible = age > 0 && age < 1.97;
        if (fish.visible) {
          if (age < 0.94 || release !== events.food) {
            release = events.food;
            castFrom.set(0.017, -0.362, 0.064);
            elbow.localToWorld(castFrom);
            landing.set(p.x, p.y + 0.042, p.z);
          }
          const u = clamp((age - 0.94) / 0.39, 0, 1);
          fish.position.copy(castFrom).lerp(landing, u);
          fish.position.y += 0.49 * u * (1 - u);
          fish.rotation.set(0, angle, -0.21 + 0.38 * u);
          fish.scale.setScalar(
            smooth(age, 0, 0.19) * (1 - smooth(age, 1.55, 1.97)),
          );
        }
      }
    }
  }
  return {
    root,
    update,
    show(visible) {
      root.visible = visible;
      for (const l of limbs) l.shadow.visible = visible;
    },
  };
}
const chef = actor("Cook", -2, 0, -2.17, 0.85, 1.71);
const home = actor("Home", 6.98, 2.5, -3.92, -1.94, 1.64);
const walker = actor("Walk", pedestrian.x, 0, pedestrian.z, 0, 1.78);
export const cook = chef.root,
  resident = home.root,
  passerby = walker.root;
const events = { voice: -10, food: -10, scratch: -10, noise: -10 };
export function react(name, t) {
  events[name] = t;
}
export function resetReactions() {
  for (const k in events) events[k] = -10;
}
// Separate pavement lanes keep shoppers clear of the counter and cat perches.
const guests = [
  ["Home", -2.57, 17.1, 13, 21.65, 0.91, 1.62, 0xb04a31],
  ["Walk", 1.78, 22, 15, 25.7, 1.23, 1.81, 0x407e92],
  ["Walk", -1.43, 24.8, 21.9, 30.62, 1.12, 1.72, 0xa48457],
  ["Home", 2.92, 29, 17.6, 30.85, 1.01, 1.56, 0x7a4873],
  ["Walk", -3.35, 29, 0, 0, 0, 1.76, 0x363849],
  ["Home", 3.33, 18.21, 0, 0, 0, 1.66, 0x366858],
]
  .slice(0, mobile ? 4 : 6)
  .map(([id, x, z, lo, hi, speed, height, tint], index) => {
    z += extension;
    lo += extension;
    hi += extension;
    const lane = {
      x,
      z,
      y: height / 2,
      w: 0.46,
      d: 0.41,
      h: height,
      top: height,
      lo,
      hi,
      speed,
      tint,
      index,
      dynamic: true,
      cameraPass: true,
    };
    solids.push(lane);
    return {
      lane,
      person: actor(
        id,
        x,
        0,
        z,
        speed ? (index % 2 ? PI : 0) : Math.sign(x) * 1.39,
        height,
        lane,
      ),
    };
  });
export function animatePeople(p, t, dt, market = false) {
  for (const { lane, person } of guests) {
    const visible =
      market && p.z > 2 && Math.abs(p.z - lane.z) < (mobile ? 14 : 23);
    person.show(visible);
    if (visible) person.update(p, t, dt, events);
  }
  for (const item of [chef, home, walker]) item.update(p, t, dt, events);
}
