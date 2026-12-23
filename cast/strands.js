import * as T from "three";

// Density and longitudinal highlights share a mip chain. Draw once for the cast.
const canvas = document.createElement("canvas");
canvas.width = 256;
canvas.height = 512;
const pen = canvas.getContext("2d");
let seed = 459;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
for (let i = 0; i < 318; i++) {
  const root = rand() * 230 + 13,
    tip = root + 36 * (rand() - 0.5);
  const shade = 90 + Math.floor(165 * rand());
  pen.strokeStyle = "rgb(" + shade + "," + shade + "," + shade + ")";
  pen.lineWidth = 0.75 + 2.35 * rand();
  pen.beginPath();
  pen.moveTo(root, -2);
  pen.bezierCurveTo(root + 12, 160, tip - 16, 310, tip, 353 + 160 * rand());
  pen.stroke();
}
export const texture = new T.CanvasTexture(canvas);
texture.anisotropy = 4;

// Find the upper eyelid at each X from the Blink displacement, so the lash
// shares its skin weights and relative morph rather than floating in head space.
export function lashes(skin) {
  const {
    position: p,
    faceCoord: f,
    skinWeight,
    skinIndex,
  } = skin.geometry.attributes;
  const blink =
    skin.geometry.morphAttributes.position[skin.morphTargetDictionary.Blink];
  const lids = ["SoftEyes", "WideEyes"].map((name) => ({
    name,
    source:
      skin.geometry.morphAttributes.position[skin.morphTargetDictionary[name]],
    values: [],
  }));
  const points = [],
    weights = [],
    bones = [],
    offsets = [],
    indices = [];
  for (const side of [-1, 1]) {
    const candidates = [];
    for (let i = 0; i < p.count; i++)
      if (
        f.getX(i) * side > 16 &&
        f.getX(i) * side < 49 &&
        Math.abs(f.getY(i) - 3) < 6 &&
        f.getZ(i) > 91 &&
        blink.getY(i) < -0.001
      )
        candidates.push(i);
    for (let j = 0; j < 42; j++) {
      const u = (j + rand() * 0.6) / 42,
        x = 20 + 24 * u;
      let best = -1,
        min = Infinity;
      for (const i of candidates) {
        const score =
          (side * f.getX(i) - x) ** 2 +
          0.48 * (f.getY(i) - 4 + 12 * (u - 0.5) ** 2) ** 2 -
          0.37 * (f.getZ(i) - 96);
        if (score < min) {
          min = score;
          best = i;
        }
      }
      if (best < 0) continue;
      const l =
        (0.002 + 0.004 * Math.sin(Math.PI * u * 0.8)) * (0.76 + 0.32 * rand());
      const base = points.length / 3;
      const spread = side * (0.12 + 0.45 * u);
      for (const [dx, t] of [
        [-0.00032, 0],
        [0.00032, 0],
        [0.00013, 0.55],
        [-0.00013, 0.55],
        [0, 1],
      ]) {
        points.push(
          p.getX(best) +
            dx +
            side * (x - side * f.getX(best)) * 0.00085 +
            spread * l * t,
          p.getY(best) + l * t * t * 0.49,
          p.getZ(best) + l * t - 0.0004,
        );
        for (const { source, values } of lids)
          values.push(source.getX(best), source.getY(best), source.getZ(best));
        offsets.push(
          blink.getX(best),
          blink.getY(best) - l * t * 0.98,
          blink.getZ(best),
        );
        for (let k = 0; k < 4; k++) {
          bones.push(skinIndex.getComponent(best, k));
          weights.push(skinWeight.getComponent(best, k));
        }
      }
      indices.push(
        base,
        base + 1,
        base + 2,
        base,
        base + 2,
        base + 3,
        base + 3,
        base + 2,
        base + 4,
      );
    }
  }
  const g = new T.BufferGeometry();
  g.setIndex(indices);
  g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  g.setAttribute("skinWeight", new T.Float32BufferAttribute(weights, 4));
  g.setAttribute("skinIndex", new T.Uint16BufferAttribute(bones, 4));
  g.morphTargetsRelative = true;
  const close = new T.Float32BufferAttribute(offsets, 3);
  close.name = "Blink";
  g.morphAttributes.position = [
    close,
    ...lids.map(({ name, values }) => {
      const a = new T.Float32BufferAttribute(values, 3);
      a.name = name;
      return a;
    }),
  ];
  const fringe = new T.SkinnedMesh(
    g,
    new T.MeshBasicMaterial({ color: 0x311e1b, side: T.DoubleSide }),
  );
  fringe.name = "UpperLashes";
  fringe.frustumCulled = false;
  fringe.bind(skin.skeleton, skin.bindMatrix);
  skin.parent.add(fringe);
  return fringe;
}
