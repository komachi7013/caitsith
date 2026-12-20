import * as T from "three";
import { group, ball, mesh } from "./world.js";
import { palette, pelt, coats, legPelt } from "./coat.js";
export { coats };
const { sin, cos, PI } = Math,
  V = T.Vector3,
  { lerp, smoothstep, damp } = T.MathUtils;
const up = new V(0, 1, 0);
function stroke(parent, color, points, radius) {
  const curve = new T.CatmullRomCurve3(points.map((p) => new V(...p)));
  mesh(
    new T.TubeGeometry(curve, 10, radius, 4),
    color,
    0,
    0,
    0,
    1,
    1,
    1,
    parent,
  );
}
// A curved pinna with a recessed bowl and rolled rim, mirrored for each ear.
function patch(parent, material, point) {
  const g = new T.PlaneGeometry(1, 1, 36, 28);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++)
    p.setXYZ(i, ...point(p.getX(i) * 2, p.getY(i) + 0.5));
  g.computeVertexNormals();
  return mesh(g, material, 0, 0, 0, 1, 1, 1, parent);
}
function face(head, fur, cream) {
  const ears = [],
    eyes = [];
  const inner = new T.MeshStandardMaterial({
    color: 0xb97a6f,
    side: T.DoubleSide,
  });
  const rim = new T.MeshLambertMaterial({
    color: 0x321d1a,
    side: T.DoubleSide,
  });
  const iris = new T.MeshPhongMaterial({
    vertexColors: true,
    shininess: 90,
    side: T.DoubleSide,
  });
  const white = new T.MeshBasicMaterial({ color: 0xfffdef });
  for (let s of [-1, 1]) {
    const e = group(0.092 * s, 0.074, 0.012, head);
    ears.push(e);
    function ear(u, t) {
      const r = Math.pow(1 - t, 0.68);
      return [
        s * (0.072 * r * u + 0.046 * t),
        0.121 * t - 0.041 * (1 - t) * u,
        0.024 * t - 0.037 * r + 0.057 * (1 - u * u) * r,
      ];
    }
    patch(e, fur, ear);
    patch(e, fur, (u, t) => {
      const [x, y, z] = ear(u, t);
      return [x, y, z + 0.05 * (1 - u * u) * (1 - t)];
    });
    patch(e, inner, (u, t) => {
      const [x, y, z] = ear(u * 0.81, 0.092 + 0.77 * t);
      return [x, y, z - 0.0016];
    });
    for (const edge of [-1, 1]) {
      const border = Array.from({ length: 12 }, (_, j) => ear(edge, j / 11));
      stroke(e, fur, border, 0.0042);
      for (let k = 0; k < 9; k++) {
        const t = 0.07 + k * 0.062;
        stroke(
          e,
          cream,
          [
            ear(edge, t),
            ear(edge * 0.83, t + 0.065),
            ear(edge * 0.71, t + 0.142),
          ],
          0.00085,
        );
      }
    }
    const eye = group(s * 0.068, 0.01, -0.123, head);
    eyes.push(eye);
    eye.rotation.y = -s * 0.55;
    eye.rotation.z = s * 0.14;
    const almond = (u, t) => {
      const a = 2 * t - 1,
        b = (1 - u * u) ** 0.73;
      return [
        0.037 * u,
        a * b * 0.026,
        -0.0145 * (1 - u * u) * (1 - a * a) - 0.001,
      ];
    };
    const globe = patch(eye, iris, almond);
    let color = [];
    const pos = globe.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) / 0.035,
        y = pos.getY(i) / 0.024;
      const r = Math.hypot(x * 1.29, y),
        angle = Math.atan2(y, x);
      let lum =
        (0.65 + 0.15 * cos(angle * 63) + 0.08 * sin(angle * 27)) *
        (1 - y * 0.41);
      const pigment = new T.Color(0xc5b256).multiplyScalar(lum);
      pigment.lerp(new T.Color(0x3c481e), smoothstep(r, 0.67, 1));
      pigment.lerp(
        new T.Color(0x090818),
        1 - smoothstep(Math.hypot(x * 2.8, y * 1.06), 0.91, 1.02),
      );
      color.push(...pigment);
    }
    globe.geometry.setAttribute(
      "color",
      new T.Float32BufferAttribute(color, 3),
    );
    for (let k of [0, 1])
      stroke(
        eye,
        rim,
        Array.from({ length: 16 }, (_, i) => almond((2 * i) / 15 - 1, k)),
        k ? 0.0031 : 0.0016,
      );
    ball(white, -0.007, 0.008, -0.015, 0.0032, 0.003, 0.002, eye);
    ball(white, -0.012, 0.006, -0.014, 0.0013, 0.0014, 0.001, eye);
    for (let k = 0; k < 6; k++) {
      const y = -0.036 - 0.005 * k;
      stroke(
        head,
        0xe9dbba,
        [
          [s * 0.041, y, -0.167],
          [s * 0.123, y + 0.014 - k * 0.004, -0.189],
          [s * (0.222 - k * 0.009), y + 0.024 - k * 0.011, -0.146 + k * 0.016],
        ],
        0.00056,
      );
    }
    stroke(
      head,
      0x552e2c,
      [
        [0, -0.049, -0.179],
        [s * 0.012, -0.062, -0.176],
        [s * 0.036, -0.066, -0.166],
        [s * 0.05, -0.061, -0.156],
      ],
      0.0017,
    );
  }
  const nose = new T.MeshStandardMaterial({
    color: 0x9c5854,
    side: T.DoubleSide,
  });
  patch(head, nose, (u, t) => [
    u * 0.019 * (0.38 + 0.62 * t),
    -0.047 + 0.018 * t + 0.005 * u * u,
    -0.182 + 0.006 * u * u + 0.004 * (1 - t) ** 2,
  ]);
  return { eyes, ears };
}
function limb(root, s, hind, fur, cream, coat) {
  const segment = (w, d) =>
    coat ? legPelt(coat, root, w, d) : ball(fur, 0, 0, 0, w, 1, d, root);
  let upper = segment(hind ? 0.067 : 0.051, hind ? 0.085 : 0.062),
    lower = segment(0.038, 0.042),
    heel = segment(0.027, 0.031);
  let foot = group(0, 0, 0, root);
  ball(cream, 0, 0.005, 0, 0.037, 0.032, 0.05, foot);
  for (let j = -1; j <= 1; j++)
    ball(
      cream,
      0.021 * j,
      -0.006,
      -0.032 + 0.009 * Math.abs(j),
      0.017,
      0.023,
      0.023,
      foot,
    );
  function span(part, a, b, margin) {
    const vector = b.clone().sub(a);
    part.position.lerpVectors(a, b, 0.5);
    part.scale.y = vector.length() * 0.5 + margin;
    part.quaternion.setFromUnitVectors(up, vector.normalize());
  }
  function place(base, paw, bend) {
    // Solve in the sagittal plane, with the elbow and knee folding in opposite directions.
    let ankle = paw
      .clone()
      .add(new V(0, hind ? 0.097 : 0.046, hind ? 0.055 : 0.024));
    let axis = ankle.clone().sub(base);
    let normal = new V(0, -axis.z, axis.y).normalize();
    let reach = hind ? 0.36 : 0.34;
    let offset =
      Math.sqrt(Math.max(0.0006, reach * reach - axis.lengthSq())) * 0.38;
    let knee = base
      .clone()
      .lerp(ankle, 0.51)
      .addScaledVector(normal, (hind ? 1 : -1) * (offset + bend));
    span(upper, base, knee, hind ? 0.073 : 0.055);
    span(lower, knee, ankle, 0.028);
    span(heel, ankle, paw, 0.022);
    foot.position.copy(paw);
  }
  return { s, hind, place, foot };
}
export function cat(name, detailed = false) {
  const root = group(),
    pivot = group(0, 0.35, 0, root),
    body = group(0, -0.35, 0, pivot),
    head = group(0, 0.478, -0.367, body);
  const coat = palette(),
    fur = new T.MeshLambertMaterial({ side: T.DoubleSide }),
    cream = fur.clone();
  pelt("torso", coat.mat, body, detailed);
  pelt("head", coat.mat, head, detailed);
  const tail = pelt("tail", coat.mat, body, detailed);
  tail.obj.position.set(0, 0.398, 0.335);
  const { ears, eyes } = face(head, fur, cream);
  const legs = [];
  for (const s of [-1, 1])
    for (const hind of [true, false])
      legs.push(limb(root, s, hind, fur, cream, detailed ? coat.mat : null));
  function paint(name) {
    coat.set(name);
    fur.color.set(coats[name][0]);
    cream.color.set(name === "黒" ? 0x292735 : 0xffebcf);
  }
  paint(name);
  let phase = 0,
    amount = 0,
    rest = 0,
    look = 0,
    low = 0,
    tailLift = 0,
    dip = 0,
    inFlight = 0,
    lastTime = 0,
    lastVy = 0;
  function animate(
    t,
    speed = 0,
    sleep = false,
    wet = 0,
    scratch = false,
    tired = false,
    call = false,
    motion = {},
    dt = 1 / 90,
  ) {
    const {
      load = 0,
      air = 0,
      impact = 0,
      vy = 0,
      turn = 0,
      sneak = false,
    } = motion;
    const run = smoothstep(speed, 2.5, 3.9),
      stride = lerp(0.82, 1.38, run),
      cycle = (speed * dt) / stride;
    if (air > 0) {
      lastTime = air;
      lastVy = vy;
    }
    inFlight =
      air > 0 ? smoothstep(air, 0, 0.13) : Math.max(0, inFlight - dt * 9);
    const flight = inFlight,
      climb = T.MathUtils.clamp(lastVy / 5, -1, 1);
    dip = damp(dip, load, load > 0 ? 38 : 36, dt);
    low = damp(low, +sneak, 12, dt);
    const crouch = dip * 0.108 + impact * 0.102 + low * 0.075;
    phase = (phase + cycle) % 1;
    amount = damp(amount, smoothstep(speed, 0.02, 0.8), 18, dt);
    rest = damp(rest, +sleep, 7, dt);
    const walk = amount * (1 - flight) * (1 - load) * (1 - rest);
    const beat = phase * PI * 2;
    pivot.position.y =
      0.35 +
      0.005 * sin(t * 3) -
      crouch -
      rest * 0.192 +
      walk * (0.015 * sin(2 * beat) + run * 0.026 * sin(beat)) +
      (scratch ? 0.068 : 0);
    pivot.position.x = 0.018 * sin(beat) * walk;
    pivot.rotation.x =
      flight * climb * 0.51 +
      load * 0.09 -
      impact * 0.18 +
      (scratch ? 0.33 : 0) +
      0.042 * walk * sin(beat + 0.5);
    pivot.rotation.z = walk * 0.056 * sin(beat) + turn * 0.052;
    body.scale.z = 1 + flight * 0.09 + run * 0.073 * walk * sin(beat);
    head.position.y =
      0.481 +
      0.005 * sin(t * 2.2) -
      0.021 * walk -
      0.054 * rest -
      (tired ? 0.036 : 0);
    head.rotation.x =
      -pivot.rotation.x * 0.66 -
      rest * 0.55 +
      (call ? 0.32 : 0) -
      0.03 * walk * sin(beat * 2);
    look = damp(
      look,
      turn * 0.42 + (1 - amount) * (0.19 * sin(t * 1.3) + 0.48 * sin(0.62 * t)),
      7,
      dt,
    );
    head.rotation.y = look;
    head.rotation.z = -pivot.rotation.z * 0.85;
    coat.damp.value = wet;
    const blink = 1 - Math.pow(Math.max(0, cos(t * 1.68 + 1)), 155);
    eyes.forEach((e) => (e.scale.y = Math.max(0.04, blink * (1 - rest))));
    ears.forEach((e, i) => {
      const flick = Math.pow(Math.max(0, sin(2.3 * t + i * 1.9)), 32);
      e.rotation.z =
        (i ? 1 : -1) * (-0.035 - 0.26 * flick - 0.31 * wet - 0.22 * flight);
      e.rotation.y = (i ? 1 : -1) * (0.34 * flick + 0.08 * sin(t * 2 + i));
    });
    tailLift = damp(tailLift, +!!motion.tailLift, 34, dt);
    tail.chain.forEach((bone, i) => {
      const sweep = 0.073 * sin(t * 2 - i * 0.22) + turn * 0.095;
      bone.rotation.y = i === 0 ? 0.46 + turn * 0.24 : 0.045 + sweep;
      bone.rotation.x =
        i === 0
          ? -0.49 + 0.64 * walk + 0.57 * flight + wet * 0.33
          : i < 6
            ? -0.108 + 0.105 * flight + 0.11 * walk
            : 0.156 - 0.21 * walk - 0.13 * flight;
      bone.rotation.x = lerp(
        bone.rotation.x,
        i === 0 ? -1.46 : i < 6 ? -0.05 : 0.062,
        tailLift,
      );
      bone.rotation.y = lerp(bone.rotation.y, 0.29, rest);
      bone.rotation.x = lerp(bone.rotation.x, i === 0 ? 0.55 : -0.03, rest);
    });
    for (let { hind, s, place } of legs) {
      const offset =
        (s > 0 ? lerp(0.5, 0.11, run) : 0) + (hind ? 0 : lerp(0.18, 0.54, run));
      const u = (phase + offset) % 1,
        duty = lerp(0.56, 0.32, run),
        swing = Math.max(0, (u - duty) / (1 - duty));
      const advance = u < duty ? u / duty - 0.5 : 0.5 - smoothstep(swing, 0, 1);
      const lift = Math.sin(PI * swing) ** 2;
      const travel = walk * advance * stride * duty;
      const x = s * (hind ? 0.082 : 0.071),
        z = hind ? 0.226 : -0.225;
      const joint = new V(x, hind ? 0.375 : 0.367, z + travel * 0.18);
      joint.y += walk * (hind ? 0.019 : 0.034) * lift;
      joint.z *= body.scale.z;
      joint.y -= 0.35;
      joint.applyQuaternion(pivot.quaternion).add(pivot.position);
      const paw = new V(
        x * 0.84,
        0.027 + lift * walk * (0.085 + 0.06 * run),
        z + travel,
      );
      paw.z += rest * (hind ? -0.117 : -0.146);
      if (scratch && !hind) {
        paw.y = 0.28 + s * 0.077 * sin(17 * t);
        paw.z = -0.53;
      }
      const tuck = hind
        ? smoothstep(lastTime, 0.08, 0.38)
        : smoothstep(lastTime, 0.06, 0.24);
      const extend = hind ? 0 : smoothstep(-lastVy, -0.8, 3.6);
      paw.z = lerp(
        paw.z,
        hind ? 0.57 - 0.19 * tuck : -0.51 - 0.08 * extend,
        flight,
      );
      paw.y = lerp(
        paw.y,
        hind ? 0.015 + 0.168 * tuck : 0.125 + 0.08 * tuck - 0.184 * extend,
        flight,
      );
      if (hind) paw.y += 0.045 * (motion.followThrough || 0);
      place(joint, paw, 0.013 * (load + impact));
    }
  }
  return { root, head, paint, animate, feet: legs.map((leg) => leg.foot) };
}
