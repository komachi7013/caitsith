import { MathUtils } from "three";

const { clamp, damp, lerp, smoothstep } = MathUtils;
const { sin, cos, abs, hypot, PI } = Math;

// Filter the live collision set once per actor, not once per toe. Sloped
// walkways and their discrete treads supply their own height functions.
export function localSupports(solids) {
  const nearby = [];
  return (p) => {
    nearby.length = 0;
    for (const b of solids) {
      if (
        b.disabled ||
        b.slope ||
        (b.dynamic && !b.support) ||
        b.surface ||
        b.top > p.y + 0.14 ||
        b.top < p.y - 0.185 ||
        abs(b.x - p.x) > b.w / 2 + 0.72 ||
        abs(b.z - p.z) > b.d / 2 + 0.72
      )
        continue;
      nearby.push(b);
    }
    return nearby;
  };
}

// One independent set of four anchors per skeleton. Store contact positions
// in the scene's metres; convert back to unscaled rig space before IK.
export function footing(root, profile) {
  const pads = Array.from({ length: 4 }, () => ({
    locked: false,
    dx: 0,
    dz: 0,
    load: 0,
  }));
  const weight = profile.compression ?? 1;
  const delay = profile.rearDelay ?? 0.084;
  let lastX,
    lastY,
    lastZ,
    lastYaw,
    parent,
    airTime = 0,
    fall = 0,
    elapsed = 1,
    force = 0;
  let moved = false,
    yaw = 0,
    s = 0,
    c = 1,
    deck,
    nearby,
    active = false;
  const state = {
    floor: Array(4).fill(null),
    front: 0,
    rear: 0,
    chest: 0,
    hips: 0,
    slope: 0,
    bank: 0,
    travel: 0,
    landing: 0,
    begin,
    plant,
  };
  function begin(m, surface, dt, speed, airborne, folded) {
    const p = root.position,
      scale = root.scale;
    yaw = root.rotation.y;
    s = sin(yaw);
    c = cos(yaw);
    const distance = hypot(p.x - lastX, p.z - lastZ);
    const cut =
      parent !== root.parent ||
      !Number.isFinite(distance) ||
      distance > Math.max(0.34, dt * 6) ||
      abs(p.y - lastY) > Math.max(0.36, dt * 8) ||
      cos(yaw - lastYaw) < 0.38;
    const pivot = cut
      ? 0
      : abs(Math.atan2(sin(yaw - lastYaw), cos(yaw - lastYaw)));
    lastX = p.x;
    lastY = p.y;
    lastZ = p.z;
    lastYaw = yaw;
    parent = root.parent;
    if (cut) {
      elapsed = 1;
      airTime = fall = 0;
      state.chest = state.hips = state.slope = state.bank = 0;
    }
    moved = !cut && distance > 0.00001 && speed > 0.01;
    state.travel = moved ? distance / scale.z : speed * dt;
    // A pivot with little forward motion still needs alternating footfalls.
    state.pivot =
      !airborne && !cut && speed < 0.24 && folded < 0.08
        ? smoothstep(pivot / Math.max(dt, 0.0001), 0.4, 2.6)
        : 0;
    if (state.pivot) {
      state.travel += pivot * 0.26 * state.pivot;
      moved = true;
    }
    if (airborne) {
      airTime += dt;
      fall = Math.max(fall, -(m.vy || 0));
      elapsed = 1;
    } else if (airTime > 0) {
      elapsed = 0;
      force = clamp(fall / 4.25, 0.18, 1) * smoothstep(airTime, 0.034, 0.15);
      airTime = fall = 0;
    } else elapsed += dt;
    state.landing = force * (1 - smoothstep(elapsed, 0, delay));
    // Compression propagates from the carpus through the ribs to the pelvis.
    const pulse = (start, duration) =>
      Math.sin(PI * clamp((elapsed - start) / duration, 0, 1)) ** 2;
    state.front = weight * force * pulse(0, 0.158);
    state.rear = weight * force * pulse(delay * 0.67, 0.183);
    deck = surface;
    nearby = airborne ? null : root.parent?.userData?.localSupports?.(p);
    // Folded poses use the whole underside instead of four IK targets.
    state.bedding = 0;
    if (nearby && folded > 0)
      for (const b of nearby)
        if (b.liner && abs(p.x - b.x) <= b.w / 2 && abs(p.z - b.z) <= b.d / 2)
          state.bedding =
            (Math.max(0, b.top - p.y + 0.002) * smoothstep(folded, 0, 0.08)) /
            scale.y;
    active = !airborne && folded < 0.08;
    if (!active || cut)
      for (const f of pads) {
        f.locked = f.contact = false;
        f.dx = f.dz = f.load = 0;
      }
    state.chest = damp(state.chest, pads[3].load - pads[1].load, 19, dt);
    state.hips = damp(state.hips, pads[2].load - pads[0].load, 16, dt);
    const span = 0.31 * scale.z;
    const along = (u) => floor(p.x - s * u, p.z - c * u);
    const across = (u) => floor(p.x + c * u, p.z - s * u);
    const slope = active ? (along(span) - along(-span)) / (0.62 * scale.y) : 0;
    const bank = active ? (across(0.09) - across(-0.09)) / scale.y : 0;
    state.slope = damp(
      state.slope,
      clamp(Math.atan(slope), -0.64, 0.64),
      23,
      dt,
    );
    state.bank = damp(state.bank, clamp(bank * 0.85, -0.135, 0.135), 18, dt);
    return state;
  }
  function floor(x, z) {
    let top = deck ? deck(z) : -Infinity;
    if (nearby)
      for (const b of nearby)
        if (
          (!deck || b.detail) &&
          b.top > top &&
          (b.lidZ != null
            ? (x - b.x) ** 2 + (z - b.lidZ) ** 2 <= 0.3385 ** 2
            : abs(x - b.x) <= b.w / 2 && abs(z - b.z) <= b.d / 2)
        )
          top = b.top;
    return Number.isFinite(top) ? top : root.position.y - 0.007;
  }
  function plant(paw, hind, sign, u, stance, swing, walk, dt, free) {
    const index = (sign > 0 ? 2 : 0) + (hind ? 0 : 1);
    const f = pads[index];
    state.floor[index] = null;
    const p = root.position,
      scale = root.scale;
    const landingContact =
      force > 0.15 &&
      elapsed >= (hind ? delay : 0) &&
      elapsed < (hind ? delay + 0.076 : 0.082);
    const loading = u < stance && walk > 0.04 && active && free;
    f.load = loading ? sin((PI * u) / stance) * walk : 0;
    if (!active || !free) {
      f.locked = f.contact = false;
      f.dx = f.dz = 0;
      return;
    }
    const x = p.x + c * paw.x * scale.x + s * paw.z * scale.z;
    const z = p.z - s * paw.x * scale.x + c * paw.z * scale.z;
    // Do not pin a treadmill pose, a scripted paw gesture, or a paw that
    // needs to replant after a sudden change of direction.
    if (landingContact || (loading && moved && (f.locked || walk > 0.16))) {
      if (!f.locked) {
        f.x = x;
        f.z = z;
        f.locked = true;
      }
      f.dx = f.x - x;
      f.dz = f.z - z;
      const limit = 0.103 * scale.z;
      const length = hypot(f.dx, f.dz);
      if (length > limit) {
        f.dx *= limit / length;
        f.dz *= limit / length;
        f.x = x + f.dx;
        f.z = z + f.dz;
      }
    } else {
      f.locked = false;
      const release = Math.exp(
        -dt * (swing > 0 ? 16 + 70 * smoothstep(swing, 0, 0.45) : 19),
      );
      f.dx *= release;
      f.dz *= release;
    }
    paw.x += (c * f.dx - s * f.dz) / scale.x;
    paw.z += (s * f.dx + c * f.dz) / scale.z;
    let ax = x + f.dx,
      az = z + f.dz;
    // Recover short overhangs on isolated perches. Leave gaps during
    // takeoff and the separate staircase solver alone.
    if (nearby?.length && !deck) {
      const margin = 0.045 * scale.x;
      let best = 0.15 * scale.z,
        dx = 0,
        dz = 0;
      for (const b of nearby) {
        if (b.tread || b.w < 0.15 || b.d < 0.15 || abs(b.top - p.y) > 0.06)
          continue;
        const mx = b.w / 2 - margin,
          mz = b.d / 2 - margin;
        const ex = clamp(ax, b.x - mx, b.x + mx) - ax;
        const ez = clamp(az, b.z - mz, b.z + mz) - az;
        const distance = hypot(ex, ez);
        if (distance < best) {
          best = distance;
          dx = ex;
          dz = ez;
          if (!best) break;
        }
      }
      const weight =
        (1 - smoothstep(best / scale.z, 0.12, 0.15)) *
        (1 - walk * sin(PI * swing) ** 2);
      ax += dx * weight;
      az += dz * weight;
      paw.x += (weight * (c * dx - s * dz)) / scale.x;
      paw.z += (weight * (s * dx + c * dz)) / scale.z;
    }
    const sample = (d) => floor(ax - s * d * scale.z, az - c * d * scale.z);
    // Include the leading toes and the back of the pad. Reach over the
    // next riser before advancing the paw; retain clearance on descent.
    const toe = 0.074,
      heel = hind ? -0.072 : -0.058;
    const lateral = 0.035 * scale.x;
    const sole = Math.max(
      sample(toe),
      sample(heel),
      sample(0),
      floor(
        ax + c * lateral - s * 0.039 * scale.z,
        az - s * lateral - c * 0.039 * scale.z,
      ),
      floor(
        ax - c * lateral - s * 0.039 * scale.z,
        az + s * lateral - c * 0.039 * scale.z,
      ),
    );
    state.floor[index] = sole;
    const grounded = f.locked && (!hind || elapsed >= delay);
    if (!f.contact && grounded) {
      root.parent?.userData?.footfall?.(root, index, ax, sole, az, landingContact);
    }
    f.contact = grounded;
    // A lifted foot sweeps a longer envelope. Fade the height of
    // each successive tread in by distance instead of jumping a riser.
    let clearance = 0;
    const lift =
      smoothstep(swing, 0, 0.18) * (1 - smoothstep(swing, 0.83, 1)) * walk;
    if (lift > 0 && (deck || nearby?.length)) {
      for (let i = 1; i <= 4; i++) {
        const d = 0.045 * i;
        const edge = Math.max(sample(toe + d), sample(heel - d));
        clearance = Math.max(
          clearance,
          (edge - sole) * (1 - smoothstep(d, 0, 0.205)),
        );
      }
    }
    // Rigs exported on their own have their origin on the floor. Only
    // compensate for capsule clearance where a physical scene provides it.
    const y =
      deck || nearby ? (sole - p.y + 0.0015 + clearance * lift) / scale.y : 0;
    paw.y += y;
    if (hind && elapsed < delay)
      paw.y = lerp(paw.y, 0.03 + y + 0.115 * state.landing, force);
    else if (landingContact)
      paw.y = lerp(
        paw.y,
        0.03 + y,
        force * (1 - smoothstep(elapsed - (hind ? delay : 0), 0.022, 0.078)),
      );
  }
  return state;
}
