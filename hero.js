import { stepHeight } from "./street/housing-layout.js";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import url from "./hero.glb?url&inline";
import { group } from "./world.js";
import { groom } from "./groom.js";
const { damp, lerp, smoothstep, clamp } = T.MathUtils;
const { sin, cos, PI } = Math;
const V = T.Vector3,
  Q = T.Quaternion;
const v = (...values) => new V(...values);
const rotation = (...values) => new Q().setFromEuler(new T.Euler(...values));
const tailName = (i) => "Tail" + String(i).padStart(2, "0");

// All targets are computed in the root frame; bind orientations (including
// Blender bone roll) are preserved when converting them back to local space.
function controller(model) {
  const joints = {};
  model.updateMatrixWorld(true);
  model.traverse((b) => {
    if (b.isSkinnedMesh) b.frustumCulled = false;
    if (!b.isBone) return;
    joints[b.name] = {
      b,
      rest: b.getWorldPosition(new V()),
      bind: b.getWorldQuaternion(new Q()),
      p: new V(),
      q: new Q(),
    };
  });
  function place(name, p, q) {
    const j = joints[name],
      a = joints[j.b.parent.name];
    j.p.copy(p);
    j.q.multiplyQuaternions(q, j.bind);
    if (!a) {
      j.b.position.copy(j.p);
      j.b.quaternion.copy(j.q);
      return;
    }
    const inv = a.q.clone().invert();
    j.b.position.subVectors(j.p, a.p).applyQuaternion(inv);
    j.b.quaternion.multiplyQuaternions(inv, j.q);
  }
  function aim(key, next, start, end) {
    const dir = joints[next].rest.clone().sub(joints[key].rest).normalize();
    place(
      key,
      start,
      new Q().setFromUnitVectors(dir, end.clone().sub(start).normalize()),
    );
  }
  return { place, aim, joints };
}
function blinkSurface(obj) {
  const pos = obj.geometry.attributes.position,
    base = pos.array.slice();
  let old;
  return (factor) => {
    if (factor === old) return;
    old = factor;
    for (let i = 0; i < pos.count; i++) {
      const j = i * 3,
        x = Math.abs(base[j]),
        line = 0.495 + 0.14 * (x - 0.064);
      pos.setY(i, lerp(line, base[j + 1], factor));
    }
    pos.needsUpdate = true;
  };
}
export async function createHero(profile = {}) {
  const { scene: model } = await new GLTFLoader().loadAsync(profile.url ?? url);
  const { place, aim, joints } = controller(model);
  const body = model
    .getObjectsByProperty("isSkinnedMesh", true)
    .find((o) => o.name.startsWith("Body"));
  const { paint, wet } = groom(body, profile);
  const blinks = [];
  model.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.material.side = T.DoubleSide;
    if (/^(Eye|Lid|Glint)/.test(obj.name)) blinks.push(blinkSurface(obj));
    if (obj.name.startsWith("Glint")) obj.material.emissive.set(0xfff6df);
  });
  const root = group();
  root.add(model);
  const feet = ["HindpawL", "ForepawL", "HindpawR", "ForepawR"].map(
    (key) => joints[key].b,
  );
  let phase = 0,
    activity = 0,
    run = 0,
    sneak = 0,
    rest = 0,
    dip = 0,
    air = 0,
    ago = 0,
    vy = 0,
    look = 0,
    guard = 0,
    reach = 0,
    voice = 0;
  const tailYaw = new Float32Array(14),
    tailPitch = new Float32Array(14);
  tailYaw.fill(0.54);
  tailPitch.fill(-0.63);
  function animate(t, speed, sleep, water, scratch, tired, call, m, dt) {
    const { load = 0, impact = 0, turn = 0, followThrough = 0 } = m;
    wet.value = water;
    const airborne = m.air > 0;
    if (airborne) {
      ago = m.air;
      vy = m.vy;
    }
    air = airborne ? smoothstep(ago, 0, 0.105) : Math.max(0, air - dt * 8.2);
    const ascent = clamp(vy / 5, -1, 1);
    activity = damp(activity, smoothstep(speed, 0.035, 0.91), 21, dt);
    sneak = damp(sneak, +m.sneak, 10, dt);
    rest = damp(rest, +sleep, 6, dt);
    reach = damp(reach, +scratch, 10, dt);
    voice = damp(voice, +call, 11, dt);
    dip = damp(dip, load, 36, dt);
    run = damp(run, smoothstep(speed, 2.58, 3.91), 11, dt);
    const walk = activity * (1 - air) * (1 - dip) * (1 - rest) * (1 - reach);
    const stride =
      (lerp(0.857, 1.46, run) - 0.105 * sneak) * (profile.stride ?? 1);
    phase = (phase + ((speed * dt) / stride) * (1 - air)) % 1;
    const beat = phase * PI * 2;
    const breath = 0.004 * sin(t * (profile.breath ?? 2.74));
    const center = v(0, 0.361, 0);
    const roll = 0.043 * (profile.sway ?? 1) * walk * sin(beat) + turn * 0.05;
    const rise = m.stair
      ? (stepHeight(root.position.z - 0.35) -
          stepHeight(root.position.z + 0.35)) /
        0.7
      : 0;
    const pitch =
      Math.atan(rise) * cos(root.rotation.y) +
      air * ascent * 0.53 +
      dip * 0.13 -
      impact * 0.185 +
      walk * (0.024 * sin(beat + 0.6) + run * 0.079 * cos(beat)) +
      0.38 * reach;
    const tilt = rotation(pitch, 0, roll);
    const lower = 0.118 * dip + 0.106 * impact + 0.079 * sneak + 0.195 * rest;
    const bounce =
      breath + walk * (0.012 * sin(beat * 2) + 0.035 * run * cos(beat + 0.3));
    const bodyPoint = (pt) => {
      const p = pt.clone().sub(center);
      p.z *= 1 + 0.055 * air + 0.075 * run * walk * sin(beat);
      p.applyQuaternion(tilt).add(center);
      p.y += bounce - lower + 0.072 * reach;
      p.x += walk * 0.011 * sin(beat);
      return p;
    };
    const point = (name) => bodyPoint(joints[name].rest);
    const pelvis = point("Pelvis"),
      back = point("Lumbar"),
      chest = point("Thorax"),
      neck = point("Neck");
    pelvis.x += 0.014 * walk * sin(beat);
    chest.x -= 0.011 * walk * sin(beat);
    back.y +=
      0.017 * dip + 0.037 * run * walk * (0.5 - 0.5 * sin(beat)) + 0.018 * air;
    neck.y += 0.024 * walk * cos(beat * 2) - 0.033 * impact;
    aim("Pelvis", "Lumbar", pelvis, back);
    aim("Lumbar", "Thorax", back, chest);
    aim("Thorax", "Neck", chest, neck);
    look = damp(
      look,
      m.gaze ??
        turn * 0.38 +
          (1 - activity) * (0.14 * sin(t * 1.5) + 0.43 * sin(t * 0.78)),
      7,
      dt,
    );
    const skull = point("Skull");
    skull.y += m.chin ?? 0;
    skull.z -= m.sniff ?? 0;
    skull.y +=
      -0.56 * bounce -
      0.023 * walk -
      0.062 * rest -
      0.032 * (tired ? 1 : 0) -
      0.046 * sneak;
    skull.z -= 0.033 * walk + 0.012 * voice;
    aim("Neck", "Skull", neck, skull);
    const headQ = rotation(
      (m.nod ?? 0) + 0.35 * pitch - 0.55 * rest + 0.225 * voice - 0.083 * walk,
      look,
      (m.tilt ?? 0) - roll * 0.4 + 0.025 * sin(t * 1.3),
    );
    place("Skull", skull, headQ);
    const blink = 1 - Math.pow(Math.max(0, cos(t * 1.76 + 1.4)), 166);
    for (const f of blinks)
      f(Math.max(0.025, blink * (1 - rest) * (1 - (m.blink ?? 0))));
    for (const side of ["L", "R"]) {
      const sign = side === "L" ? -1 : 1;
      const ep = joints["Ear" + side].rest
        .clone()
        .sub(joints.Skull.rest)
        .applyQuaternion(headQ)
        .add(skull);
      const flick = Math.max(0, sin(1.95 * t + sign)) ** 32;
      place(
        "Ear" + side,
        ep,
        headQ
          .clone()
          .multiply(
            rotation(
              -0.12 * air,
              sign * (0.34 * flick + 0.085 * sin(2 * t + sign)),
              -sign *
                ((m.ears ?? 0) + 0.31 * flick + 0.24 * water + 0.16 * air),
            ),
          ),
      );
      for (const hind of [false, true]) {
        const toe = (hind ? "Hindpaw" : "Forepaw") + side;
        // Lateral sequence at walking speed, diagonal pairs at the trot, then
        // a staggered gathered stride. Plant speed is distance-based.
        const trot = smoothstep(speed, 1.18, 2.25);
        const offset =
          (sign === 1 ? lerp(0.5, 0.12, run) : 0) +
          (hind ? 0 : lerp(lerp(0.78, 0.5, trot), 0.56, run));
        const u = (phase + offset) % 1,
          stance = lerp(0.525, 0.3, run);
        const swing = Math.max(0, (u - stance) / (1 - stance));
        const sweep =
          u < stance ? u / stance - 0.5 : 0.5 - smoothstep(swing, 0, 1);
        const lift = sin(swing * PI) ** 2;
        const delta = walk * stride * stance * sweep;
        const paw = joints[toe].rest.clone();
        paw.z += delta + rest * (hind ? -0.09 : -0.13);
        paw.y +=
          lift *
          walk *
          (0.087 * (profile.step ?? 1) + 0.065 * run - 0.027 * sneak);
        paw.x += sign * lift * 0.014 * walk;
        if (!hind) {
          paw.y += reach * (0.27 + 0.063 * sign * sin(16 * t));
          paw.z -= reach * 0.274;
          if (sign === -1 && m.swat) {
            paw.y += m.swat * (m.table ? 0.052 : 0.371);
            paw.z -= m.swat * (m.table ? 0.229 : 0.359);
            paw.x += 0.052 * m.swat;
          }
        }
        const tuck = smoothstep(ago, 0.092, 0.39),
          land = smoothstep(-vy, -0.1, 3);
        const flyingZ = hind
          ? 0.604 - 0.295 * tuck + 0.037 * land
          : -0.552 + 0.118 * tuck - 0.108 * land;
        const flyingY = hind
          ? 0.005 + 0.19 * tuck - 0.07 * land
          : 0.246 - 0.059 * tuck - 0.157 * land;
        const blend = hind
          ? air
          : air * (1 - 0.27 * land * smoothstep(-vy, 3.74, 4.92));
        paw.z = lerp(paw.z, flyingZ, blend);
        paw.y = lerp(paw.y, flyingY, blend);
        if (m.stair) {
          const z =
            root.position.z +
            paw.z * cos(root.rotation.y) -
            paw.x * sin(root.rotation.y);
          paw.y += stepHeight(z) - root.position.y + 0.011 + lift * 0.056;
        }
        if (hind) paw.y += followThrough * 0.032;
        const upper = (hind ? "Femur" : "Humerus") + side,
          lowerKey = (hind ? "Tibia" : "Radius") + side,
          end = (hind ? "Hock" : "Carpus") + side;
        const hip = point(upper);
        hip.z += delta * (hind ? 0.22 : 0.4);
        hip.y += walk * lift * (hind ? 0.009 : 0.029);
        hip.x += sign * walk * lift * 0.01;
        hip.z += air * (hind ? 0.038 : -0.058);
        if (!hind) {
          const blade = point("Scapula" + side);
          blade.y += walk * lift * 0.043 + 0.018 * impact;
          blade.z -= delta * 0.19;
          aim("Scapula" + side, upper, blade, hip);
        }
        // Digitigrade IK: pivot the metatarsus above the paw before solving
        // the femur/tibia or humerus/radius pair in the sagittal plane.
        const ankle = paw.clone();
        const flex =
          lerp(hind ? 0.66 : 0.405, hind ? -0.23 : 0.15, air) +
          0.39 * (dip + impact + rest) +
          0.17 * lift * walk;
        const len = hind ? 0.13 : 0.058;
        ankle.y += len * cos(flex);
        ankle.z += len * sin(flex);
        if (air > 0) ankle.z += air * (hind ? -0.026 : 0.049);
        const axis = ankle.clone().sub(hip);
        const normal = v(0, -axis.z, axis.y).normalize();
        const bend =
          Math.sqrt(
            Math.max(0.001, (hind ? 0.344 : 0.303) ** 2 - axis.lengthSq()),
          ) * 0.48;
        const knee = hip
          .clone()
          .lerp(ankle, 0.49)
          .addScaledVector(normal, (hind ? 1 : -1) * bend);
        aim(upper, lowerKey, hip, knee);
        aim(lowerKey, end, knee, ankle);
        aim(end, toe, ankle, paw);
        place(
          toe,
          paw,
          rotation(
            -0.59 * lift * walk * (1 - swing) -
              air * (hind ? 0.66 : 0.3) +
              0.32 * reach,
            0,
            0,
          ),
        );
      }
    }
    guard = damp(guard, +m.tailLift, 24, dt);
    let p = point("Tail00");
    for (let i = 0; i < 14; i++) {
      const u = i / 13;
      const aimYaw =
        0.53 -
        0.46 * walk +
        0.34 * sin(t * (profile.tailRate ?? 1.58) - i * 0.155) +
        turn * 0.62;
      const aimPitch = lerp(
        lerp(
          -0.59 - 0.49 * sin(u * PI) + 0.69 * u ** 5,
          0.16 + 0.13 * sin(beat - i * 0.13),
          walk,
        ) +
          0.19 * water +
          (profile.tail ?? 0) -
          (m.happy ?? 0) * 0.34,
        0.12 + ascent * 0.41 - 0.18 * u,
        air,
      );
      tailYaw[i] = damp(
        tailYaw[i],
        lerp(aimYaw, 2.9 * u, rest),
        13 - i * 0.41,
        dt,
      );
      tailPitch[i] = damp(
        tailPitch[i],
        lerp(lerp(aimPitch, 0.38 - 0.6 * u, rest), -1.46, guard),
        18 - i * 0.36,
        dt,
      );
      const q = rotation(tailPitch[i], tailYaw[i] * (1 - guard), 0);
      place(tailName(i), p, q);
      p = p.clone().add(v(0, 0, 0.049).applyQuaternion(q));
    }
  }
  return { root, feet, paint, animate };
}
