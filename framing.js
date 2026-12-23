import { MathUtils, Vector3 } from "three";

const { clamp, damp, smoothstep: smooth } = MathUtils;
const band = (z, a, b, c, d) => smooth(z, a, b) * (1 - smooth(z, c, d));

// Keep the player's yaw, pitch and movement axes independent of the lens.
// Use distance along the street for reveals so stopping or retracing the
// route never forces an animation to play out.
export function followCamera(camera) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const previous = new Vector3(),
    lead = new Vector3(),
    target = new Vector3();
  let until = -1,
    initialized = false,
    strength = 1;
  let tilt = 0,
    radius = 0,
    height = 0,
    angle = 65;
  function manual(t) {
    until = t + 1.55;
  }
  function lens(fov) {
    if (Math.abs(camera.fov - fov) < 0.001) return;
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  function reset() {
    initialized = false;
    until = -1;
    lead.set(0, 0, 0);
    tilt = radius = 0;
    strength = 1;
    lens((angle = 65));
  }
  function frame({
    p,
    y,
    t,
    dt,
    stage,
    motion,
    forward,
    pitch,
    away,
    outer,
    errand,
    sumi,
    first,
    sleep,
    ending,
    interaction,
  }) {
    const cut = !initialized || previous.distanceToSquared(p) > 4;
    const active = !first && !ending && !reduced.matches;
    const assist = active ? smooth(t - until, 0, 1.2) : 0;
    strength = cut
      ? assist
      : damp(strength, assist, assist < strength ? 15 : 4, dt);
    const ahead =
      smooth(-forward.z, 0.52, 0.97) *
      (1 - smooth(Math.abs(pitch - 0.15), 0.26, 0.55));
    const wide = clamp(camera.aspect / 1.45, 0.55, 1);
    const travel = dt > 0 && !cut;
    const dx = travel ? (p.x - previous.x) / dt : 0;
    const dz = travel ? (p.z - previous.z) / dt : 0;
    previous.copy(p);
    initialized = true;
    // Follow the torso through a jump, with less vertical acceleration at
    // take-off and touchdown. Never lag far enough to lose the landing.
    const error = motion.air ? 0.19 : 0.11;
    height =
      cut || first
        ? y
        : clamp(
            damp(height, y, motion.air ? 11 : 16, dt),
            y - error,
            y + error,
          );
    const run = smooth(motion.speed || 0, 2.4, 4.15);
    target.set(dx * 0.085, 0, dz * 0.085).clampLength(0, 0.33);
    target.x *= wide;
    let offset = 0.09 * run,
      incline = 0,
      field = 2.6 * run;
    const z = p.z;
    if (!away && stage >= 0 && stage <= 1) {
      const alley = band(z, 49, 52, 68, 71) * ahead;
      const climb = band(z, 51, 52, 55, 56) * smooth(p.x, 0.6, 1.8) * ahead;
      target.y += 0.135 * climb;
      incline += 0.123 * alley;
      offset += 0.22 * climb;
      field += 3 * climb;
    }
    if (!away && stage >= 0 && stage <= 6) {
      const neon = band(z, 40, 46, 48, 52) * ahead;
      field += 5 * neon;
      target.y += 0.145 * neon;
      offset += 0.24 * neon;
      if (stage >= 3 && (errand.carrying || errand.state === "ground")) {
        const fish = errand.fish.position;
        const w = errand.carrying
          ? 1
          : 1 - smooth(p.distanceTo(fish), 1.1, 2.3);
        target.x += clamp(fish.x - p.x, -0.65, 0.65) * 0.25 * w * wide;
        target.z += clamp(fish.z - p.z, -0.65, 0.65) * 0.25 * w;
        target.y -= 0.065 * w;
        incline += 0.19 * w;
        offset += 0.12 * w;
      }
    } else if (!away && stage >= 7 && stage <= 10) {
      const flight = band(z, 5.8, 7, 11.8, 13.5) * ahead;
      const room = smooth(p.x, 3.1, 4.2) * (1 - smooth(p.y, 4, 5));
      target.y += 0.14 * flight - 0.04 * room;
      offset += 0.18 * flight - 0.18 * room;
      field -= 3.2 * room;
      incline += 0.09 * room;
    } else if (away && stage <= 14) {
      const skyline = band(z, 48, 51, 54, 55.8) * ahead;
      field += 4.5 * skyline;
      target.y += 0.135 * skyline;
      offset += 0.28 * skyline;
    } else if (away && stage <= 17) {
      const shelter = band(z, -0.8, 1, 4.6, 6) * ahead;
      target.y -= 0.08 * shelter;
      field -= 3 * shelter;
      offset -= 0.18 * shelter;
      const rest = outer.search.phase === "rest" ? outer.search.rest : 0;
      target.x += rest * 0.43 * wide;
      target.z -= rest * 0.16;
      target.y -= rest * 0.13;
      field -= 5 * rest;
      incline += 0.09 * rest;
      const pool = outer.search.target;
      if (pool && stage === 16) {
        target.x += clamp(pool[0] - p.x, -1, 1) * 0.31 * ahead * wide;
        target.z += clamp(pool[1] - z, -1, 1) * 0.15 * ahead;
      }
    } else if (away && stage >= 18) {
      const river = band(z, -24, -21, -14, -11) * ahead;
      const rail = band(z, -31, -27, -23, -20) * ahead;
      const clearing = band(z, -60, -55, -48, -44) * ahead;
      const pair =
        (river * 0.18 + clearing * 0.32) *
        (1 - smooth(p.distanceTo(sumi), 2, 4.3));
      target.x += wide * (clamp(sumi.x - p.x, -1.3, 1.3) * pair + 0.39 * rail);
      target.y += 0.16 * clearing + 0.08 * rail;
      field += 3.8 * river + 2 * rail + 4 * clearing;
      offset += 0.31 * river + 0.23 * rail + 0.42 * clearing;
      incline += 0.087 * river - 0.082 * clearing;
    }
    field += 1.9 * smooth(motion.air || 0, 0, 0.19);
    const weight = first || interaction || sleep || ending ? 0 : strength;
    const ease = cut ? 1 : 1 - Math.exp(-dt * 6);
    if (travel || cut) lead.lerp(target.multiplyScalar(weight), ease);
    radius += (offset * weight - radius) * ease;
    tilt += (incline * weight - tilt) * ease;
    const finale = ending ? smooth(ending.age, 0, 1.2) : 0;
    const fov =
      65 +
      field * weight -
      (reduced.matches ? 0 : (6 - 3 * smooth(ending?.age || 0, 2, 5)) * finale);
    angle = first || cut ? fov : damp(angle, fov, 4.2, dt);
    lens(angle);
    return {
      lead,
      height,
      radius,
      tilt,
      assist: strength,
      reduced: reduced.matches,
    };
  }
  return { manual, reset, frame, free: (t) => t < until };
}
