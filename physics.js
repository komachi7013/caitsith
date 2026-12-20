import roofs from "./street/roofs.json";
import R from "@dimforge/rapier3d-compat";
import { pedestrian, room, solids as streetSolids, V } from "./world.js";
export async function setup(solids = streetSolids) {
  const street = solids === streetSolids;
  if (street) await R.init();
  const fixedBodies = new Map();
  const enable = (item, active) => {
    fixedBodies.get(item).setEnabled(active);
    item.disabled = !active;
  };
  const world = new R.World({ x: 0, y: -12, z: 0 });
  let walker;
  for (let item of solids) {
    const { x, y, z, w, h, d } = item;
    const fixed = world.createCollider(
      R.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(x, y, z),
    );
    fixedBodies.set(item, fixed);
    if (item.disabled) fixed.setEnabled(false);
    if (item === pedestrian) walker = fixed;
  }
  const collider = world.createCollider(R.ColliderDesc.capsule(0.07, 0.15));
  const controller = world.createCharacterController(0.006);
  controller.enableAutostep(0.14, 0.1, true);
  controller.enableSnapToGround(0.1);
  const p = new V(),
    vel = new V();
  let grounded = false,
    assist = null;
  const motion = { speed: 0, load: 0, air: 0, impact: 0, vy: 0 };
  let prepare = 0,
    landing = 1,
    strength = 0;
  const launch = new V();
  let facing = 0;
  let mug = null;
  function toss(pos) {
    mug = world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(pos.x, pos.y, pos.z)
        .setLinvel(1.86, 0.5, -1.37)
        .setAngvel({ x: -9, y: 2, z: -3 })
        .setAngularDamping(1.9)
        .setLinearDamping(0.62)
        .setCcdEnabled(true),
    );
    world.createCollider(
      R.ColliderDesc.cylinder(0.065, 0.064)
        .setRestitution(0.33)
        .setFriction(0.67),
      mug,
    );
    world.createCollider(
      R.ColliderDesc.ball(0.026).setTranslation(0.091, 0, 0),
      mug,
    );
  }
  const safe = new V();
  function checkpoint() {
    safe.copy(p);
  }
  function reset() {
    if (mug) world.removeRigidBody(mug);
    mug = null;
    grounded = false;
    facing = 0;
    prepare = 0;
    landing = 1;
    motion.air = 0;
    if (street) p.set(0, 0.02, 7.3);
    else p.set(0, 4.425, 53);
    checkpoint();
    vel.set(0, 0, 0);
    assist = null;
  }
  reset();
  // Rapier supports the feet. Overlapping horizontal discs keep the head,
  // shoulders and haunches clear during movement and turns in place.
  const profile = [
    [-0.25, 0.17],
    [0, 0.17],
    [0.19, 0.17],
    [0.39, 0.186],
  ];
  function clearance(yaw) {
    const dx = -Math.sin(yaw),
      dz = -Math.cos(yaw);
    motion.tailLift = false;
    for (let pass = 0; pass < 3; pass++) {
      // Keep the planted paws clear of the handle until the swat releases the mug.
      if (street && !mug && p.y > 2.821 && p.y < 2.99) {
        const center = room.cup.position;
        for (const offset of [-0.22, 0.2]) {
          const x = p.x + dx * offset - center.x - 0.016,
            z = p.z + dz * offset - center.z;
          const distance = Math.hypot(x, z);
          if (distance < 0.204 && distance > 0.0001) {
            // On approach from the rim, sidestep toward the free tabletop.
            if (p.z > center.z && vel.z >= 0) {
              p.z += Math.sqrt(0.204 ** 2 - x * x) - z;
              continue;
            }
            p.x += x * (0.204 / distance - 1);
            p.z += z * (0.204 / distance - 1);
          }
        }
      }
      for (const b of solids) {
        if (b.disabled || b.tread || (b.landing && p.z > 6.61 && p.y > 1.83))
          continue;
        if (b.top <= p.y + 0.035 || b.y - b.h / 2 >= p.y + 0.555) continue;
        const w = b.w / 2,
          h = b.d / 2;
        if (Math.abs(p.x - b.x) > w + 1.25 || Math.abs(p.z - b.z) > h + 1.25)
          continue;
        if (!motion.tailLift)
          for (let k = 0.45; k <= 1.15; k += 0.15) {
            if (
              Math.abs(p.x - dx * k - b.x) < w + 0.39 &&
              Math.abs(p.z - dz * k - b.z) < h + 0.39
            )
              motion.tailLift = true;
          }
        for (const [offset, r] of profile) {
          const x = p.x + dx * offset - b.x,
            z = p.z + dz * offset - b.z;
          const nx = x - Math.max(-w, Math.min(w, x)),
            nz = z - Math.max(-h, Math.min(h, z));
          const d = Math.hypot(nx, nz);
          if (d >= r) continue;
          if (d > 1e-6) {
            p.x += nx * (r / d - 1);
            p.z += nz * (r / d - 1);
          } else if (w - Math.abs(x) < h - Math.abs(z))
            p.x += Math.sign(x || 1) * (w + r) - x;
          else p.z += Math.sign(z || 1) * (h + r) - z;
        }
      }
    }
  }

  function move(dir, speed, jump, dt, yaw) {
    if (yaw !== undefined) facing = yaw;
    else if (dir.lengthSq()) facing = Math.atan2(-dir.x, -dir.z);
    if (jump && grounded && !prepare) {
      prepare = 0.1;
      launch.copy(dir);
    }
    const wasGrounded = grounded;
    let takeoff = false;
    if (prepare > 0) {
      prepare = Math.max(0, prepare - dt);
      if (prepare < 1e-5) {
        prepare = 0;
        takeoff = true;
        dir = launch;
      } else speed = 0;
    }
    motion.load = prepare ? Math.sin((1 - prepare / 0.1) * Math.PI * 0.5) : 0;
    if (takeoff) {
      vel.y = 4.94;
      if (dir.lengthSq()) {
        let best = 2;
        for (let s of solids) {
          if (s.disabled || s.tread) continue;
          let delta = new V(s.x - p.x, 0, s.z - p.z),
            d = delta.length();
          let dot = delta.normalize().dot(dir);
          if (
            d < best &&
            s.top > p.y + 0.12 &&
            s.top < p.y + 0.94 &&
            dot > 0.71 &&
            s.w < 3
          ) {
            best = d;
            assist = s;
          }
        }
      }
    }
    if (street && assist?.divider && Math.abs(dir.z) > 0.6)
      assist = { x: 2.105, z: assist.z + Math.sign(dir.z) * 1.17, top: 2.5 };
    if (!street && takeoff && dir.z < -0.54) {
      for (const [i, r] of roofs.slice(0, -1).entries()) {
        const next = roofs[i + 1];
        if (
          p.z >= r.edge - 0.1 &&
          p.z < r.edge + 1.65 &&
          Math.abs(p.y - r.y) < 0.15
        )
          assist = {
            x: Math.max(-1.25, Math.min(1.25, p.x)),
            z: next.front - 0.85,
            top: next.y,
          };
      }
    }
    if (assist) {
      let time =
        (vel.y + Math.sqrt(Math.max(0, vel.y ** 2 + 24 * (p.y - assist.top)))) /
        12;
      vel.x = (assist.x - p.x) / Math.max(0.08, time);
      vel.z = (assist.z - p.z) / Math.max(0.08, time);
    } else {
      const a = 1 - Math.exp(-dt * (grounded ? 19 : 6));
      vel.x += (dir.x * speed - vel.x) * a;
      vel.z += (dir.z * speed - vel.z) * a;
    }
    vel.y -= 12 * dt;
    collider.setTranslation({ x: p.x, y: p.y + 0.22, z: p.z });
    walker?.setTranslation(pedestrian);
    if (street)
      for (const item of solids)
        if (item.dynamic) fixedBodies.get(item).setTranslation(item);
    world.timestep = dt;
    world.step();
    controller.computeColliderMovement(
      collider,
      vel.clone().multiplyScalar(dt),
    );
    const delta = controller.computedMovement();
    const oldX = p.x,
      oldZ = p.z;
    p.add(delta);
    clearance(facing);
    grounded = controller.computedGrounded();
    if (!street) {
      bounds();
      if (wasGrounded && !takeoff) {
        for (const { edge, front } of roofs.slice(0, -1))
          if (oldZ >= edge && oldZ <= front) p.z = Math.max(edge + 0.41, p.z);
        for (const { front, edge } of roofs.slice(1))
          if (oldZ <= front && oldZ >= edge) p.z = Math.min(front - 0.41, p.z);
      }
      if (grounded && p.y >= 0 && p.z < 6.25 && p.y < 0.04 && Math.abs(p.x) < 1)
        checkpoint();
      if (
        grounded &&
        p.y > 4.18 &&
        p.z > 13.6 &&
        Math.abs(p.x) < 1.8 &&
        roofs.some(
          (r) =>
            p.z > r.edge + 0.45 &&
            p.z < r.front - 0.45 &&
            Math.abs(p.y - r.y) < 0.1,
        )
      )
        checkpoint();
      if (
        !Number.isFinite(p.x + p.y + p.z) ||
        p.y < -0.55 ||
        (p.z > 13.2 && p.y < 3.65)
      ) {
        const spawn = safe.clone();
        reset();
        p.copy(spawn);
        checkpoint();
        motion.speed = 0;
        return;
      }
    }
    motion.speed = Math.hypot(p.x - oldX, p.z - oldZ) / dt;
    motion.air = grounded ? 0 : motion.air + dt;
    motion.vy = vel.y;
    if (!wasGrounded && grounded) {
      landing = 0;
      strength = Math.min(1, -vel.y / 3.4);
    }
    landing += dt;
    motion.followThrough = strength * Math.max(0, 1 - landing / 0.095) ** 2;
    motion.impact =
      strength * Math.sin(Math.PI * Math.min(1, landing / 0.205)) ** 1.5;
    if (delta.y < 0.0001 && vel.y > 0) {
      vel.y = 0;
      assist = null;
    }
    if (grounded) {
      vel.y = 0;
      assist = null;
    }
    if (p.y < -2 || Math.abs(p.x) > 9 || (street && p.z < -15)) reset();
  }
  function bounds() {
    p.z = Math.min(55.6, Math.max(-57.7, p.z));
    const width =
      p.z > 13.14
        ? 6.14
        : p.z > -12.5
          ? 2.12
          : p.z > -23.5
            ? 1.12
            : p.z > -35
              ? 2.57
              : 3;
    p.x = Math.min(width, Math.max(-width, p.x));
  }
  function separate(other, gap, facing) {
    const dx = p.x - other.x,
      dz = p.z - other.z,
      d = Math.hypot(dx, dz);
    if (d >= gap) return;
    const angle = d > 0.001 ? Math.atan2(dx, dz) : 0;
    // Bound the correction if the guide changes position across a checkpoint.
    const push = Math.min(0.12, gap - d);
    p.x += Math.sin(angle) * push;
    p.z += Math.cos(angle) * push;
    if (!street) bounds();
    clearance(facing);
  }
  return {
    separate,
    p,
    move,
    checkpoint,
    reset,
    motion,
    toss,
    enable,
    get mug() {
      return mug;
    },
  };
}
