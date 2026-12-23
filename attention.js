import { MathUtils } from "three";
const { clamp, damp, smoothstep } = MathUtils;

// Root -Z is forward. Measure from the skull rather than the centre
// of the abdomen, especially when a kitten looks up at an adult.
export function attention(root, tempo = 1) {
  const state = { yaw: 0, pitch: 0, ear: 0, interest: 0, lift: 0 };
  // Moving props keep their live position. A stationary sound direction
  // is held briefly so a single clink need not play on every frame.
  let last = null, cue = null, age = 0, held = 0, headYaw = 0;
  function hear(position, radius, duration, height = 0) {
    if (Math.abs(position.y - root.position.y) > 1.65 ||
        root.position.distanceTo(position) > radius) return;
    cue = { position, radius, duration, height, time: 0, parent: root.parent };
  }
  function track(targets, dt, available = true) {
    let best = Infinity,
      selected = null,
      yaw = 0,
      pitch = 0;
    const s = Math.sin(root.rotation.y),
      c = Math.cos(root.rotation.y);
    if (cue) {
      cue.time += dt;
      if (cue.time > cue.duration || cue.parent !== root.parent) cue = null;
    }
    if (targets && available)
      for (const other of targets) {
        if (!other.visible || other.parent !== root.parent || root === other)
          continue;
        const dx = other.position.x - root.position.x;
        const dz = other.position.z - root.position.z;
        const dy =
          other.position.y -
          root.position.y +
          0.5 * (other.scale.y - root.scale.y);
        const distance = Math.hypot(dx, dz);
        if (distance < 0.25 || distance > (last === other ? 2.88 : 2.65) || Math.abs(dy) > 1) continue;
        const across = dx * c - dz * s;
        const forward = -dx * s - dz * c;
        const angle = Math.atan2(-across, forward);
        if (Math.abs(angle) > (last === other ? 1.42 : 1.24)) continue;
        const score =
          distance +
          0.52 * Math.abs(angle) +
          0.45 * Math.abs(dy) -
          (last === other ? 0.38 : 0);
        if (score >= best) continue;
        best = score;
        selected = other;
        const gap = Math.max(0.36, forward - 0.36 * root.scale.z);
        yaw = clamp(Math.atan2(-across, gap), -0.71, 0.71);
        pitch = clamp(Math.atan2(dy, Math.hypot(gap, across)), -0.37, 0.37);
      }
    let strength = selected ? 1 - smoothstep(best, 2.25, 3.3) : 0;
    let soundAngle = 0, sound = 0;
    if (cue && available) {
      const dx = cue.position.x-root.position.x, dz = cue.position.z-root.position.z;
      const across = dx*c-dz*s, forward = -dx*s-dz*c;
      const range = Math.hypot(dx,dz);
      const angle = Math.atan2(-across,forward);
      sound = (1-smoothstep(range,cue.radius*.74,cue.radius)) *
        (1-smoothstep(cue.time,cue.duration*.68,cue.duration));
      // A noise behind the cat swivels its ears without twisting its neck.
      // A source directly behind both ears has no unambiguous side.
      soundAngle = clamp(angle,-1.2,1.2)*(1-smoothstep(Math.abs(angle),2.78,Math.PI));
      if (range > .16 && Math.abs(angle) < (last===cue ? 1.65 : 1.48) && sound>.12) {
        selected = cue;
        strength = sound;
        yaw = clamp(angle,-.68,.68);
        pitch = clamp(Math.atan2(cue.position.y+cue.height-root.position.y-
          .5*root.scale.y,Math.max(.32,range-.31)), -.46,.38);
      }
    }
    if (selected !== last) age = 0;
    last = selected;
    age += dt*tempo;
    const ear = sound ? soundAngle*sound : yaw*strength;
    state.ear = damp(state.ear,ear,26*tempo,dt);
    state.listen = damp(state.listen ?? 0,sound,28*tempo,dt);
    state.yaw = yaw;
    state.pitch = pitch;
    // Eyes acquire first. Reject single-frame switches, and avoid moving
    // the skull for tiny corrections or for targets close to straight ahead.
    const eyes = selected ? smoothstep(age,.015,.064)*strength : 0;
    state.interest = damp(state.interest,eyes,(selected ? 32 : 8)*tempo,dt);
    if (!available) held = headYaw = 0;
    else if (selected && age>.10) {
      const target = yaw*smoothstep(Math.abs(yaw),.055,.21);
      if (Math.abs(headYaw-target)>.025 || !target) headYaw = target;
      held = .19;
    } else held = Math.max(0,held-dt);
    state.head = held ? headYaw*.72*state.interest : 0;
    state.lift = damp(state.lift,age>.10 ? pitch*strength : 0,6*tempo,dt);
    return state;
  }
  track.hear = hear;
  return track;
}
