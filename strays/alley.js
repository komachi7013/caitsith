import { extension, stairs } from "../street/housing-layout.js";
import * as T from "three";
import { createHero } from "../hero.js";
import sumi from "./Sumi.glb?url";
import mugi from "./Mugi.glb?url";
import hachi from "./Hachi.glb?url";
const V = T.Vector3;
const { sin, cos, atan2, PI } = Math;
const { smoothstep: smooth, damp, clamp } = T.MathUtils;
const wrap = (a) => atan2(sin(a), cos(a));
const pulse = (t, start, duration) =>
  sin(PI * clamp((t - start) / duration, 0, 1)) ** 2;
const profiles = [
  {
    name: "スミ",
    url: sumi,
    size: [0.99, 1.044, 1.023],
    seed: 32,
    count: 33000,
    length: 0.76,
    stride: 1.09,
    sway: 0.69,
    step: 0.87,
    tailRate: 1.19,
    tail: 0.13,
    breath: 2.2,
    voice: 470,
  },
  {
    name: "ムギ",
    url: mugi,
    size: [1.076, 0.987, 1.049],
    seed: 544,
    count: 54000,
    length: 1.68,
    stride: 0.88,
    sway: 1.53,
    step: 0.82,
    tailRate: 1.04,
    tail: 0.22,
    breath: 2.03,
    voice: 339,
  },
  {
    name: "ハチ",
    url: hachi,
    size: [0.663, 0.619, 0.648],
    seed: 739,
    count: 31000,
    length: 1.14,
    stride: 0.78,
    sway: 1.3,
    step: 1.44,
    tailRate: 2.61,
    tail: -0.26,
    breath: 3.85,
    voice: 789,
  },
];
const route = [
  [2.14, 0.627, 0.25],
  [2.13, 1.247, -1.27],
  [2.13, 1.867, -2.79],
  [2.13, 2.507, -4.31],
  [2.12, 3.127, -6.1],
  [2.12, 3.787, -7.69],
  [2.12, 4.407, -9.27],
  [1.2, 4.407, -10.8],
].map((a) => new V(...a));
function leap(cat, from, to, age, duration, height, m) {
  const u = clamp(age / duration, 0, 1);
  const root = cat.root;
  root.position.lerpVectors(from, to, u);
  root.position.y += 4 * height * u * (1 - u);
  root.rotation.y +=
    wrap(atan2(from.x - to.x, from.z - to.z) - root.rotation.y) * 0.17;
  cat.floor = u < 0.5 ? from.y : to.y;
  if (age < 0) m.load = smooth(age, -0.15, 0);
  else if (u < 1) {
    m.air = age + 0.001;
    m.vy = (to.y - from.y + 4 * height * (1 - 2 * u)) / duration;
  } else {
    m.impact = pulse(age, duration, 0.156);
    m.followThrough = Math.max(0, 1 - (age - duration) / 0.095) ** 2;
  }
}
export async function neighborhood() {
  const cats = await Promise.all(profiles.map((p) => createHero(p)));
  const [guide, tom, kit] = cats;
  cats.forEach((c, i) => {
    c.profile = profiles[i];
    c.root.name = c.profile.name;
    c.root.scale.set(...c.profile.size);
  });
  let chase, trust, meet, jump, patrol, reply;
  let kitZ = 0,
    tomZ = 0,
    market = false;
  const perch = new V(2.12, 0.595, extension + 13.25),
    land = new V(1.03, 0.007, extension + 11.91),
    entry = new V(stairs.x, 0.007, stairs.foot + 0.4),
    topStep = new V(stairs.x, 2.507, stairs.head),
    edge = new V(stairs.x, 2.507, -2.34),
    balcony = new V(stairs.x, 2.507, -4.14);
  function reset(roof = false, trusted = false, district = false) {
    market = district;
    kitZ = market ? extension + 25 : 0;
    tomZ = market ? extension + 19 : 0;
    chase = roof ? -100 : null;
    trust = +trusted;
    meet = jump = reply = null;
    patrol = 1;
    guide.root.position.copy(roof ? route[7] : market ? perch : route[0]);
    tom.root.position.set(-1.19, 0.007, tomZ - 0.48);
    kit.root.position.set(1.99, 0.595, kitZ + 2.86);
    cats.forEach((c, i) => {
      c.root.rotation.y = [2.58, -2.78, 1.98][i];
      c.floor = c.root.position.y;
      c.call = -10;
      c.affection = 0;
      c.scared = 0;
      c.fear = 0;
    });
  }
  reset();
  function flying(t) {
    return chase !== null && t - chase < (market ? 14.92 : 5.87);
  }
  function nearest(p, t, max, preferred) {
    const range = max;
    let winner = null;
    for (const c of cats) {
      if ((c === guide && flying(t)) || (c === kit && jump)) continue;
      const distance = c.root.position.distanceTo(p);
      if (distance < range && c.profile.name === preferred) return c;
      if (distance < max) {
        winner = c;
        max = distance;
      }
    }
    return winner;
  }
  function target(p, t, preferred) {
    if (meet) return "";
    const c = nearest(p, t, 1.75, preferred);
    if (!c) return "";
    return (
      (c === kit && !trust
        ? "ゆっくりまばたき"
        : Math.abs(c.root.position.y - p.y) > 0.21
          ? "目であいさつ"
          : c.affection
            ? "頬をすり寄せる"
            : "鼻であいさつ") +
      "　・　" +
      c.profile.name
    );
  }
  function interact(p, t, preferred) {
    if (!target(p, t, preferred)) return;
    const c = nearest(p, t, 1.75, preferred);
    const blink =
      (c === kit && !trust) || Math.abs(c.root.position.y - p.y) > 0.21;
    meet = {
      c,
      start: t,
      blink,
      rub: c.affection > 0,
      end: t + (blink ? 1.91 : 2.55),
    };
  }
  function call(p, t) {
    const c = nearest(p, t, 3.75);
    if (!c) return false;
    reply = { c, at: t + (c === kit ? 0.57 : c === tom ? 0.84 : 0.38) };
    return true;
  }
  function update(p, t, dt, motion, voice, say, follow = true) {
    const gesture = {
      gaze: undefined,
      blink: 0,
      chin: 0,
      sniff: 0,
      nod: 0,
      tilt: 0,
      happy: 0,
    };
    if (
      follow &&
      !meet &&
      chase === null &&
      p.z < (market ? extension + 16 : 2.4)
    ) {
      chase = t;
      say(
        market
          ? "スミが青い手すりの階段へ駆けていく。"
          : "スミを追って、右の室外機へ",
      );
    }
    if (reply && t >= reply.at) {
      const { c } = reply;
      c.call = t;
      voice(c.profile.voice, c === tom ? 0.56 : 0.32, c.root.position);
      reply = null;
    }
    if (meet && t >= meet.end) meet = null;
    cats.forEach((c, i) => {
      const { root, profile } = c,
        pos = root.position,
        prev = pos.clone();
      const diff = p.clone().sub(pos);
      diff.y = 0;
      const d = diff.length(),
        dy = p.y - pos.y;
      const same = Math.abs(dy) < 0.21;
      const bearing = atan2(-diff.x, -diff.z);
      const active = meet?.c === c;
      const age = active ? t - meet.start : 0;
      const curious = d < 2.85 && Math.abs(dy) < 1.12;
      const speak = t - c.call;
      const calling = speak < 0.46;
      const startled = curious && d < 1.86 && motion.speed > 3.1 && !active;
      if (startled) c.scared = t + 0.72;
      const wary = c.scared > t;
      c.fear = damp(c.fear, +wary, wary ? 11 : 2.8, dt);
      const m = {
        load: 0,
        air: 0,
        vy: 0,
        impact: 0,
        turn: 0,
        tailLift: false,
        sneak: false,
        ears: c.fear * 0.64,
        tilt: calling ? 0.13 : 0,
        happy: c.affection * 0.42,
      };
      let facing = root.rotation.y;
      let moving = false;
      function advance(heading, amount) {
        facing = heading;
        const alignment = Math.max(0, cos(heading - root.rotation.y));
        pos.x -= sin(heading) * amount * alignment;
        pos.z -= cos(heading) * amount * alignment;
        moving = true;
      }
      if (c === guide && flying(t)) {
        const elapsed = t - chase;
        if (market && elapsed < 11.58) {
          const walk = (from, to, u) => {
            pos.lerpVectors(from, to, clamp(u, 0, 1));
            const a = atan2(from.x - to.x, from.z - to.z);
            root.rotation.y += wrap(a - root.rotation.y) * 0.175;
            moving = true;
            c.floor = pos.y;
          };
          if (elapsed < 0.85)
            leap(c, perch, land, elapsed - 0.19, 0.59, 0.28, m);
          else if (elapsed < 5.55) walk(land, entry, (elapsed - 0.85) / 4.7);
          else if (elapsed < 7.76)
            walk(entry, topStep, (elapsed - 5.55) / 2.21);
          else if (elapsed < 10.81)
            walk(topStep, edge, (elapsed - 7.76) / 3.05);
          else leap(c, edge, balcony, elapsed - 10.92, 0.62, 0.88, m);
        } else {
          const time = elapsed - (market ? 11.58 : 0);
          const j = Math.min(6, (market ? 3 : 0) + Math.floor(time / 0.835));
          leap(
            c,
            market && j === 3 ? balcony : route[j],
            route[j + 1],
            time - (market ? j - 3 : j) * 0.835 - 0.154,
            0.545,
            0.454,
            m,
          );
        }
        facing = root.rotation.y;
      } else if (c === kit && jump) {
        leap(c, jump.from, jump.to, t - jump.start, 0.599, 0.284, m);
        facing = root.rotation.y;
        if (t - jump.start > 0.78) jump = null;
      } else if (active) {
        facing = bearing;
        const weight =
          smooth(age, 0, 0.32) * (1 - smooth(t, meet.end - 0.39, meet.end));
        gesture.gaze = 0;
        m.gaze = 0;
        if (meet.blink) {
          gesture.blink = pulse(age, 0.16, 0.92);
          m.blink = pulse(age, 0.78, 1.07);
          gesture.nod = clamp(-dy * 0.51, -0.41, 0.42) * weight;
          m.nod = clamp(dy * 0.48, -0.5, 0.36) * weight;
          m.tilt = 0.123 * weight;
          if (age > 0.95 && !meet.done) {
            meet.done = true;
            say(profile.name + "がゆっくりまばたきを返した");
            if (c === kit) trust = 1;
            reply = { c, at: t + 0.33 };
          }
        } else {
          const gap = c === kit ? 0.914 : c === tom ? 1.19 : 1.169;
          const move = clamp((d - gap) * 6, -0.74, i === 2 ? 0.85 : 1.01);
          if (age < 1.6 && d - gap > 0.011) advance(bearing, move * dt);
          const touch = weight * smooth(age, 0.59, 1.28);
          const rub = meet.rub ? pulse(age, 1.18, 1.09) : 0;
          gesture.chin = (c === kit ? -0.103 : -0.011) * touch;
          m.chin = (c === kit ? 0.044 : 0.004) * touch;
          gesture.nod = (c === kit ? -0.31 : -0.04) * touch;
          m.nod = (c === kit ? 0.29 : 0.033) * touch;
          m.sniff = 0.014 * touch;
          gesture.sniff = 0.013 * touch;
          m.gaze = 0.38 * rub;
          gesture.gaze = 0.28 * rub;
          m.tilt = -0.215 * rub;
          gesture.tilt = 0.19 * rub;
          m.blink = pulse(age, 1.17, 0.97);
          gesture.blink = pulse(age, 1.25, 1.06);
          gesture.happy = m.happy = touch;
          if (age > 1.22 && !meet.done && Math.abs(d - gap) < 0.12) {
            meet.done = true;
            c.affection = 1;
            say(
              profile.name +
                (meet.rub
                  ? "が頬を寄せて喉を鳴らした"
                  : "と鼻先をそっと合わせた"),
            );
            voice(c === tom ? 46 : 57, 1.32, pos);
          }
        }
      } else {
        if (c === kit && trust && pos.y > 0.5 && p.y < 0.25 && d < 3.3) {
          const z = kitZ + (p.z >= kitZ + 2.86 ? 1.89 : 3.83);
          jump = {
            from: pos.clone(),
            to: new V(0.929, 0.007, z),
            start: t + 0.18,
          };
        }
        if (wary && same && c !== guide) {
          advance(bearing + PI, dt * (c === kit ? 1.36 : 1.07));
        } else if (c === tom && (!curious || d > 2.12)) {
          if (pos.z > tomZ + 1.25) patrol = -1;
          if (pos.z < tomZ - 0.98) patrol = 1;
          advance(patrol > 0 ? PI : 0, dt * (0.355 + 0.086 * sin(t * 2)));
        } else if (
          c === kit &&
          pos.y < 0.25 &&
          same &&
          d > 1.22 &&
          d < 3.3 &&
          p.x > -0.26 &&
          p.z > kitZ + 1.14 &&
          p.z < kitZ + 5.36
        ) {
          advance(bearing, dt * (0.79 + 0.16 * cos(6 * t)));
        } else if (curious || calling) {
          facing = bearing;
          m.gaze = clamp(wrap(bearing - root.rotation.y) * 0.58, -0.68, 0.68);
          m.nod = clamp(
            (dy + 0.46 - profile.size[1] * 0.46) / Math.max(0.75, d),
            -0.51,
            0.4,
          );
          m.tilt += 0.054 * sin(t * 2.3 + i);
          if (same && d < (i === 2 ? 0.818 : 1.035) && d > 0.001) {
            pos.addScaledVector(
              diff,
              -Math.min(1.9 * dt, (i === 2 ? 0.818 : 1.035) - d) / d,
            );
            moving = true;
          }
        }
      }
      if (c === kit && pos.y < 0.24 && !jump) {
        pos.x = clamp(pos.x, -0.15, 1.14);
        pos.z = clamp(pos.z, kitZ + 1.12, kitZ + 5.51);
      }
      if (c === tom) {
        pos.x = clamp(pos.x, -1.55, 0.27);
        pos.z = clamp(pos.z, tomZ - 1.19, tomZ + 1.42);
      }
      if (c === guide && chase !== null && !flying(t)) {
        pos.x = clamp(pos.x, -1.79, 2.03);
        pos.z = clamp(pos.z, -12.69, -9.31);
      }
      if (c === guide && chase === null) pos.copy(market ? perch : route[0]);
      if (c === kit && pos.y > 0.5 && !jump) pos.set(1.99, 0.595, kitZ + 2.86);
      if (active && !meet.blink && age > 1.69 && !meet.done) {
        meet.done = true;
        say(profile.name + "がそっと鼻をひくつかせた");
      }
      const turn = wrap(facing - root.rotation.y);
      root.rotation.y +=
        turn * (1 - Math.exp(-dt * (active ? 8 : curious ? 4.9 : 3.3)));
      if (c === tom && pos.x < -1.04 && pos.z < -0.73) m.tailLift = true;
      m.turn = clamp(turn, -1, 1);
      m.sneak = (c === guide && chase === null) || c.fear > 0.21;
      const speed = moving
        ? clamp(
            ((prev.x - pos.x) * sin(root.rotation.y) +
              (prev.z - pos.z) * cos(root.rotation.y)) /
              dt /
              profile.size[2],
            0,
            2.25,
          )
        : 0;
      c.animate(t + i * 1.27, speed, false, 0.04, false, false, calling, m, dt);
    });
    Object.assign(motion, gesture);
  }
  return {
    cats,
    reset,
    target,
    interact,
    call,
    update,
    get meet() {
      return meet;
    },
  };
}
