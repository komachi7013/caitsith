import * as T from "three";
import roofs from "./roofs.json";
import { deckHeight, treadHeight } from "./roof-run.js";
import { shadeBody } from "./contact.js";

export const rug = {
  x: 5.395,
  z: -5.655,
  w: 2.79,
  d: 2.57,
  top: 2.506,
  liner: true,
};

// The flight is a smooth ramp in Rapier, but the rendered steel is stepped.
export function receivers(solids, outside) {
  const surfaces = solids
    .filter((b) => !b.slope && (!b.dynamic || b.support))
    .map((b) => {
      if (!b.pad) return b;
      return {
        x: b.x,
        z: b.z,
        w: 0.84,
        d: 0.94,
        tread: true,
        get top() {
          return b.pad.position.y + 0.0245;
        },
      };
    });
  if (outside) {
    // Raised hardware in skyline.py, details.py and underpass.py.
    // Keep the capsule smooth over small lips while toes follow the trim.
    function trim(x, z, w, d, top, lidZ) {
      surfaces.push({ x, z, w, d, top, tread: true, detail: true, lidZ });
    }
    for (const b of solids) if (b.pad) trim(b.x, b.z, 0.95, 1.08, 0.043);
    for (const r of roofs) {
      if (!r.steps) trim(0, r.edge + 0.127, 4.86, 0.069, r.y + 0.0135);
      for (const s of [-1, 1])
        trim(s * 1.633, r.front - 0.946, 0.597, 0.511, r.y + 0.016);
    }
    for (const z of [5.53, -0.12, -5.47, -11.54])
      for (const s of [-1, 1]) trim(s * 1.08, z, 0.32, 0.614, 0.014);
    // Approximate round lids by chords so the corners stay on asphalt.
    for (const [x, z] of [
      [-0.52, 5.16],
      [0.326, -1.053],
      [-0.42, -6.37],
      [0.74, -11.71],
    ])
      for (let j = -3; j <= 3; j++) {
        const dz = j * 0.096;
        trim(x, z + dz, 2 * Math.sqrt(0.339 ** 2 - dz ** 2), 0.096, 0.016, z);
      }
    const r = roofs.at(-1),
      run = (r.edge - r.foot) / r.steps;
    for (let i = 0; i < r.steps; i++) {
      const z = r.foot + (i + 0.5) * run;
      surfaces.push({
        x: 0,
        z,
        w: 4.92,
        d: run,
        top: treadHeight(z),
        tread: true,
      });
    }
    const panel = solids.find((b) => b.surface);
    const front = roofs.at(-2).edge;
    surfaces.push({
      x: 0,
      z: (r.front + front) / 2,
      w: panel.w,
      d: front - r.front,
      top: deckHeight(front),
      surface: deckHeight,
      get disabled() {
        return panel.disabled;
      },
    });
  } else {
    // Liners and rug are too thin to warrant extra capsule colliders.
    surfaces.push(
      { x: 0, z: 72.45, w: 1.39, d: 1.67, top: 0.013, liner: true },
      rug,
    );
  }
  return surfaces;
}

// A single dynamic mesh for the entire active scene. Clip the footprints
// in world space; a tread, shelf or inclined panel only receives its part.
export function contactBatch(map) {
  const capacity = 192;
  const g = new T.BufferGeometry();
  function attr(name, n) {
    const a = new T.BufferAttribute(new Float32Array(capacity * 4 * n), n);
    a.setUsage(T.DynamicDrawUsage);
    g.setAttribute(name, a);
    return a;
  }
  const xyz = attr("position", 3),
    uv = attr("uv", 2),
    color = attr("color", 4);
  const indices = [];
  for (let i = 0; i < capacity * 4; i += 4)
    indices.push(i, i + 2, i + 1, i + 1, i + 2, i + 3);
  g.setIndex(indices);
  const mesh = new T.Mesh(
    g,
    new T.MeshBasicMaterial({
      color: 0x050517,
      vertexColors: true,
      map,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  mesh.name = "Contact footprints";
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  g.setDrawRange(0, 0);
  let count = 0;
  const near = [],
    foot = new T.Vector3(),
    offset = new T.Vector3();
  const shade = {
    position: new T.Vector3(),
    scale: new T.Vector3(),
    material: {},
  };
  function select(p) {
    near.length = 0;
    for (const b of mesh.parent.userData.receivers)
      if (
        !b.disabled &&
        Math.abs(b.x - p.x) < b.w / 2 + 1.18 &&
        Math.abs(b.z - p.z) < b.d / 2 + 1.18 &&
        b.top >= p.y - 1.65 &&
        (b.surface || b.top <= p.y + 0.56)
      )
        near.push(b);
  }
  function at(x, z, limit) {
    let best = null,
      h = -Infinity;
    for (const b of near) {
      if (Math.abs(x - b.x) > b.w / 2 || Math.abs(z - b.z) > b.d / 2) continue;
      const y = b.surface ? b.surface(z) : b.top;
      if (y <= limit && y > h) {
        best = b;
        h = y;
      }
    }
    return best;
  }
  function patch(b, x, z, w, d, yaw, alpha) {
    if (!b || alpha < 0.008 || count >= capacity) return;
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    const rx = (Math.abs(c) * w + Math.abs(s) * d) / 2,
      rz = (Math.abs(s) * w + Math.abs(c) * d) / 2;
    const loX = Math.max(b.x - b.w / 2, x - rx),
      hiX = Math.min(b.x + b.w / 2, x + rx);
    const loZ = Math.max(b.z - b.d / 2, z - rz),
      hiZ = Math.min(b.z + b.d / 2, z + rz);
    if (loX >= hiX || loZ >= hiZ) return;
    for (let k = 0; k < 4; k++) {
      const X = k & 1 ? hiX : loX,
        Z = k & 2 ? hiZ : loZ;
      const j = count * 4 + k;
      xyz.setXYZ(
        j,
        X,
        (b.surface ? b.surface(Z) : b.top) + (b.surface ? 0.007 : 0.003),
        Z,
      );
      uv.setXY(
        j,
        0.5 + ((X - x) * c - (Z - z) * s) / w,
        0.5 + ((X - x) * s + (Z - z) * c) / d,
      );
      color.setXYZW(j, 1, 1, 1, alpha);
    }
    count++;
  }
  function actor(cat) {
    const root = cat.root,
      p = root.position;
    if (!root.visible || root.parent !== mesh.parent) return;
    select(p);
    const base = at(p.x, p.z, p.y + 0.095);
    const yaw = root.rotation.y;
    if (base) {
      const floor = base.surface ? base.surface(p.z) : base.top;
      const h = Math.max(0, p.y - floor);
      shade.position.copy(p);
      shade.scale
        .set(0.74 * root.scale.x, 1, 1.33 * root.scale.z)
        .multiplyScalar(1 + 0.52 * h);
      shade.material.opacity = 0.72 * Math.exp(-h * 3.5);
      if (h < 0.52 && !base.surface)
        shadeBody(mesh.parent, cat, shade, h, floor);
      for (const b of near) {
        if (
          b !== base &&
          !(
            b.tread ||
            b.liner ||
            b.surface ||
            ((base.surface || base.tread || base.liner) &&
              b.w > 1.5 &&
              !b.cameraPass)
          )
        )
          continue;
        if (
          b !== base &&
          ((b.top === floor && !b.detail) ||
            b.top < floor - 0.55 ||
            (!b.surface && b.top > floor + 0.49))
        )
          continue;
        patch(
          b,
          shade.position.x,
          shade.position.z,
          shade.scale.x,
          shade.scale.z,
          yaw,
          shade.material.opacity *
            (b === base || b.surface
              ? 1
              : Math.exp(-Math.abs(b.top - floor) * 1.8)),
        );
      }
    }
    for (let i = 0; i < cat.feet.length; i++) {
      const bone = cat.feet[i];
      // Centre the toe shadow on the pad, not the ankle pivot.
      foot.set(0, 0, -0.02 * root.scale.z).applyQuaternion(root.quaternion);
      foot.add(bone.getWorldPosition(offset));
      let b = at(foot.x, foot.z, foot.y + 0.01);
      const sole = cat.footFloor[i];
      // The toe can already bear weight one riser above the ankle.
      if (sole != null && (!b || b.top < sole - 0.06)) {
        for (const t of near) {
          if (
            !t.tread ||
            Math.abs(t.top - sole) > 0.006 ||
            Math.abs(foot.x - t.x) > t.w / 2 ||
            Math.abs(foot.z - t.z) > t.d / 2 + 0.095
          )
            continue;
          b = t;
          foot.z = T.MathUtils.clamp(foot.z, t.z - t.d / 2, t.z + t.d / 2);
          break;
        }
      }
      if (!b) continue;
      const gap =
        foot.y - (b.surface ? b.surface(foot.z) : b.top) - 0.03 * root.scale.y;
      patch(
        b,
        foot.x,
        foot.z,
        0.16 * root.scale.x,
        0.195 * root.scale.z,
        yaw,
        0.75 * Math.exp(-Math.max(0, gap) * 28),
      );
    }
  }
  function prop(o, w, d, r, yaw = 0) {
    if (!o.visible || o.parent?.visible === false) return;
    const p = o.position;
    select(p);
    const b = at(p.x, p.z, p.y + 0.005);
    if (!b) return;
    const gap = Math.max(0, p.y - r - b.top);
    patch(b, p.x, p.z, w, d, yaw, 0.77 * Math.exp(-gap * 11) * o.scale.x);
  }
  function fixtures(p) {
    for (const b of mesh.parent.userData.bases) {
      if (b.disabled) continue;
      const distance = (b.x - p.x) ** 2 + (b.z - p.z) ** 2;
      if (distance > 144) continue;
      offset.set(b.x, b.y - b.h / 2, b.z);
      select(offset);
      const base = at(b.x, b.z, offset.y + 0.025);
      if (!base || Math.abs(base.top - offset.y) > 0.055) continue;
      patch(
        base,
        b.x,
        b.z,
        b.w + 0.56,
        b.d + 0.54,
        0,
        (b.support ? 0.42 : 0.73) *
          (1 - T.MathUtils.smoothstep(distance, 81, 144)),
      );
    }
  }
  function finish() {
    g.setDrawRange(0, count * 6);
    for (const a of [xyz, uv, color]) {
      a.clearUpdateRanges();
      if (count) a.addUpdateRange(0, count * 4 * a.itemSize);
      a.needsUpdate = true;
    }
    count = 0;
  }
  return { mesh, actor, prop, fixtures, finish };
}
