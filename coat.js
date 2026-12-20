import * as T from "three";
const V = T.Vector3;
const { sin, cos, PI } = Math;
const clamp = (x) => Math.min(1, Math.max(0, x));
export const coats = {
  茶トラ: [0xe9964a, 0x893917],
  黒: [0x292737, 0x181722],
  ハチワレ: [0x262432, 0x21212c],
  白: [0xfcefe2, 0xe6d9cf],
  サバトラ: [0xa9a69e, 0x433f40],
};

// The cross sections describe centre height, horizontal and vertical radius at each z.
const sections = {
  torso: [
    [-0.4, 0.41, 0.002, 0.004],
    [-0.355, 0.414, 0.091, 0.111],
    [-0.28, 0.38, 0.126, 0.154],
    [-0.19, 0.364, 0.137, 0.155],
    [-0.05, 0.347, 0.132, 0.15],
    [0.09, 0.351, 0.122, 0.139],
    [0.225, 0.361, 0.145, 0.158],
    [0.3, 0.356, 0.124, 0.142],
    [0.361, 0.361, 0.076, 0.093],
    [0.383, 0.36, 0.001, 0.002],
  ],
  head: [
    [-0.178, -0.044, 0.001, 0.002],
    [-0.168, -0.047, 0.045, 0.031],
    [-0.151, -0.04, 0.068, 0.055],
    [-0.135, -0.023, 0.083, 0.084],
    [-0.108, 0.003, 0.107, 0.105],
    [-0.04, 0.01, 0.143, 0.131],
    [0.028, 0.013, 0.148, 0.13],
    [0.096, 0.009, 0.114, 0.102],
    [0.137, 0, 0.05, 0.048],
    [0.147, 0, 0.002, 0.002],
  ],
  tail: [
    [0, 0, 0.043, 0.043],
    [0.16, 0, 0.038, 0.039],
    [0.44, 0, 0.033, 0.034],
    [0.67, 0, 0.029, 0.03],
    [0.718, 0, 0.023, 0.024],
    [0.739, 0, 0.002, 0.002],
  ],
};
function sampleShape(section, u) {
  const at = u * (section.length - 1),
    i = Math.min(Math.floor(at), section.length - 2),
    s = at - i;
  const a = section[i - 1] || section[i],
    b = section[i],
    c = section[i + 1],
    d = section[i + 2] || c;
  return b.map(
    (v, k) =>
      v +
      0.5 *
        s *
        (c[k] -
          a[k] +
          s *
            (2 * a[k] -
              5 * v +
              4 * c[k] -
              d[k] +
              s * (-a[k] + 3 * v - 3 * c[k] + d[k]))),
  );
}

function markings(part, x, y, z, jitter) {
  const side = Math.abs(x),
    noise = jitter * 0.011 + sin(x * 133 + z * 69) * 0.005;
  let wave, bib;
  if (part === "torso") {
    wave = cos(
      72 * z + sin(32 * z) * 0.83 + side * 11 + 3 * sin(y * 16) + noise * 65,
    );
    bib = clamp((0.26 - y - z * 0.09 + noise) * 24);
    return [
      clamp((wave - 0.32) * 2.5) * clamp((y - 0.27) * 6) +
        0.25 * clamp(1 - side * 21),
      bib,
    ];
  }
  if (part === "tail")
    return [
      clamp((cos(z * 61 + noise * 31) - 0.18) * 2.2),
      clamp((z - 0.667) * 70),
    ];
  wave = cos(111 * x + sin(z * 37) * 0.54 + noise * 65);
  return [
    clamp((wave - 0.17) * 2) * clamp((y + 0.006) * 22) +
      clamp((cos(132 * y + z * 21) - 0.4) * 2) * clamp((side - 0.09) * 26),
    clamp(
      (-0.007 - y + noise) * 25 +
        clamp((0.051 - side - y * 0.52) * 55) * clamp((-z - 0.09) * 40),
    ),
  ];
}
export function palette() {
  let c = {
    base: { value: new T.Color() },
    dark: { value: new T.Color() },
    tux: { value: 0 },
    damp: { value: 0 },
  };
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, c);
    shader.fragmentShader =
      "uniform vec3 base,dark;uniform float tux,damp;\n" +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `
 vec3 pigment=mix(base,dark,clamp(vColor.r,0.,1.));
 float cream=mix(.77,1.,tux)*vColor.g*step(-.5,tux);
 diffuseColor.rgb=mix(pigment,vec3(.99,.885,.735),cream)*vColor.b*(1.-damp*.31);`,
        )
        .replace(
          "#include <normal_fragment_begin>",
          "#include <normal_fragment_begin>\nnormal *= faceDirection;",
        )
        .replace(
          "#include <opaque_fragment>",
          `
 float rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);
 outgoingLight+=rim*(vec3(.14,.10,.08)+vec3(.18,.21,.28)*max(normal.y,0.))*(1.+damp);
 #include <opaque_fragment>`,
        );
  };
  function set(name) {
    const [a, b] = coats[name];
    c.base.value.set(a);
    c.dark.value.set(b);
    c.tux.value = name === "黒" ? -1 : +(name === "ハチワレ");
  }
  return { mat, set, damp: c.damp };
}

// Fur triangles are rooted directly in the loft, sharing normals and skin weights.
export function pelt(part, material, parent, detailed) {
  const section = sections[part],
    tail = part === "tail",
    head = part === "head";
  const rows = detailed ? 88 : 44,
    cols = detailed ? 64 : 32;
  const positions = [],
    colors = [],
    normals = [],
    indices = [],
    bones = [],
    weights = [];
  let seed = 679;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function vertex(p, n, ink, brightness, anchor = p.z) {
    positions.push(...p);
    normals.push(...n);
    colors.push(ink[0], ink[1], brightness);
    if (tail) {
      const t = clamp(anchor / 0.74) * 11,
        i = Math.min(10, Math.floor(t));
      bones.push(i, i + 1, 0, 0);
      weights.push(1 - (t - i), t - i, 0, 0);
    }
  }
  function surface(u, a) {
    let [z, y, w, h] = sampleShape(section, u);
    const x = w * cos(a),
      py = y + h * sin(a);
    if (head) {
      const bump = (cx, cy, wx, wy) =>
        Math.exp(-(((Math.abs(x) - cx) / wx) ** 2) - ((py - cy) / wy) ** 2);
      z +=
        clamp((-z - 0.067) * 18) *
        (0.018 * bump(0.066, 0.01, 0.036, 0.029) -
          0.009 * bump(0.065, 0.046, 0.05, 0.02) -
          0.006 * bump(0.038, -0.047, 0.026, 0.024));
    }
    return new V(x, py, z);
  }
  function normal(u, a) {
    let du = surface(clamp(u + 0.001), a).sub(surface(clamp(u - 0.001), a));
    return surface(u, a + 0.003)
      .sub(surface(u, a - 0.003))
      .cross(du)
      .normalize();
  }
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j < cols; j++) {
      const u = i / rows,
        a = (j / cols) * 2 * PI,
        p = surface(u, a),
        n = normal(u, a);
      vertex(p, n, markings(part, ...p, rand() - 0.5), 0.75 + rand() * 0.26);
      if (i < rows) {
        let k = i * cols + j,
          l = i * cols + ((j + 1) % cols);
        indices.push(k, l, k + cols, k + cols, l, l + cols);
      }
    }
  const count = detailed ? (tail ? 5000 : head ? 8400 : 18200) : 850;
  for (let i = 0; i < count; i++) {
    const u = 0.025 + 0.95 * rand(),
      a = rand() * 2 * PI,
      p = surface(u, a),
      n = normal(u, a);
    const ink = markings(part, ...p, rand() - 0.5);
    const tangent = new V(
      (rand() - 0.5) * 0.43,
      tail ? 0 : head ? -0.33 : -0.57,
      1,
    );
    tangent.addScaledVector(n, -n.dot(tangent)).normalize();
    const side = tangent
      .clone()
      .cross(n)
      .multiplyScalar((0.00055 + rand() * 0.0012) * (detailed ? 1 : 1.6));
    const len = (head ? 0.007 : tail ? 0.022 : 0.031) * (0.52 + rand() * 0.67);
    const end = p
      .clone()
      .addScaledVector(n, len * (0.22 + rand() * 0.38))
      .addScaledVector(tangent, len);
    const shade = 0.48 + rand() * 0.88,
      start = positions.length / 3;
    vertex(p.clone().sub(side), n, ink, shade, p.z);
    vertex(p.clone().add(side), n, ink, shade, p.z);
    vertex(end, n, ink, shade * 1.35, p.z);
    indices.push(start, start + 1, start + 2);
  }
  let g = new T.BufferGeometry();
  for (let [key, array] of Object.entries({
    position: positions,
    normal: normals,
    color: colors,
  }))
    g.setAttribute(key, new T.Float32BufferAttribute(array, 3));
  g.setIndex(indices);
  if (!tail) {
    const obj = new T.Mesh(g, material);
    parent.add(obj);
    return obj;
  }
  g.setAttribute("skinIndex", new T.Uint16BufferAttribute(bones, 4));
  g.setAttribute("skinWeight", new T.Float32BufferAttribute(weights, 4));
  const obj = new T.SkinnedMesh(g, material),
    chain = [];
  for (let i = 0; i < 12; i++) {
    let b = new T.Bone();
    if (i) b.position.z = 0.74 / 11;
    (chain[i - 1] || obj).add(b);
    chain.push(b);
  }
  obj.bind(new T.Skeleton(chain));
  obj.frustumCulled = false;
  parent.add(obj);
  return { obj, chain };
}

// Reuse one groomed unit ellipsoid across the articulated leg segments.
let legGeometry;
export function legPelt(mat, parent, w, d) {
  if (!legGeometry) {
    const sphere = new T.SphereGeometry(1, 28, 30).toNonIndexed();
    const pos = Array.from(sphere.attributes.position.array),
      norm = Array.from(sphere.attributes.normal.array),
      ink = [];
    function tint(y, l) {
      ink.push(0.39 * clamp(2 * cos(y * 11 + 1) - 0.55), 0, l);
    }
    for (let i = 1; i < pos.length; i += 3) tint(pos[i], 0.83);
    let seed = 321;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 900; i++) {
      const y = random() * 2 - 1,
        a = random() * PI * 2,
        r = Math.sqrt(1 - y * y);
      const n = new V(cos(a) * r, y, sin(a) * r),
        v = new V(-sin(a), 0, cos(a));
      const tip = n.clone().multiplyScalar(1.05 + random() * 0.045);
      tip.y -= 0.13 * r;
      const val = 0.5 + random() * 0.7;
      for (let k of [-1, 1, 0]) {
        pos.push(...(k ? n.clone().addScaledVector(v, k * 0.026) : tip));
        norm.push(...n);
        tint(y, k ? val : val * 1.3);
      }
    }
    legGeometry = new T.BufferGeometry();
    for (const [key, data] of Object.entries({
      position: pos,
      normal: norm,
      color: ink,
    }))
      legGeometry.setAttribute(key, new T.Float32BufferAttribute(data, 3));
  }
  const m = new T.Mesh(legGeometry, mat);
  parent.add(m);
  m.scale.set(w, 1, d);
  return m;
}
