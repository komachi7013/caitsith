import { residential } from "./street/housing.js";
import { market } from "./street/market.js";
import * as T from "three";
import { loadDistrict } from "./street/district.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
export const scene = new T.Scene(),
  solids = [],
  fans = [];
export const V = T.Vector3;
scene.background = new T.Color(0x374a91);
scene.fog = new T.FogExp2(0x253476, 0.043);
scene.add(new T.HemisphereLight(0xdde6ff, 0xb6a1bb, 0.89));
let moon = new T.DirectionalLight(0xaad6ff, 1.45);
moon.position.set(4, 10, -7);
scene.add(moon);
const cube = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(1, 16, 12),
  materials = new Map();
export function mesh(g, c, x, y, z, w, h, d, parent = scene) {
  if (!c.isMaterial && !materials.has(c))
    materials.set(c, new T.MeshLambertMaterial({ color: c }));
  let m = new T.Mesh(g, c.isMaterial ? c : materials.get(c));
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  parent.add(m);
  return m;
}
export const box = (...a) => mesh(cube, ...a),
  ball = (...a) => mesh(sphere, ...a);
export function group(x = 0, y = 0, z = 0, parent = scene) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
const lit = (color) => new T.MeshBasicMaterial({ color });
export function solid(c, x, y, z, w, h, d) {
  solids.push({ x, y, z, w, h, d, top: y + h / 2 });
  if (c) return box(c, x, y, z, w, h, d);
}
function texture(w, h, draw) {
  let a = document.createElement("canvas");
  a.width = w;
  a.height = h;
  draw(a.getContext("2d"), w, h);
  let tex = new T.CanvasTexture(a);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
const halo = texture(128, 128, (c) => {
  let g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "white");
  g.addColorStop(0.3, "#ffffff55");
  g.addColorStop(1, "#ffffff00");
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
});
export function glow(x, y, z, c, s, opacity = 0.42) {
  let sprite = new T.Sprite(
    new T.SpriteMaterial({
      map: halo,
      color: c,
      transparent: true,
      opacity,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  sprite.position.set(x, y, z);
  sprite.scale.setScalar(s);
  scene.add(sprite);
  return sprite;
}
function light(x, y, z, c, p, r = 6) {
  let l = new T.PointLight(c, p, r, 1.65);
  l.position.set(x, y, z);
  scene.add(l);
}
function panel(tex, x, y, z, w, h, angle = 0) {
  let m = mesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide }),
    x,
    y,
    z,
    w,
    h,
    1,
  );
  m.rotation.y = angle;
  return m;
}
function sign(text, x, y, z, w, h, bg, fg, angle = 0) {
  panel(
    texture(256, Math.round((256 * h) / w), (c, W, H) => {
      c.fillStyle = bg;
      c.fillRect(0, 0, W, H);
      c.strokeStyle = fg;
      c.lineWidth = 4;
      c.strokeRect(10, 10, W - 20, H - 20);
      c.fillStyle = fg;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.shadowBlur = 12;
      c.shadowColor = fg;
      if (h > w) {
        c.font =
          "bold " + Math.min(186, (H - 56) / text.length) + "px sans-serif";
        Array.from(text).forEach((v, i) =>
          c.fillText(v, 128, 28 + ((i + 0.5) * (H - 56)) / text.length),
        );
      } else {
        c.font =
          "bold " + Math.min(H * 0.7, 225 / text.length) + "px sans-serif";
        c.fillText(text, 128, H * 0.52);
      }
    }),
    x,
    y,
    z,
    w,
    h,
    angle,
  );
  glow(x, y, z + 0.09, bg, h * 1.5, 0.33);
}
function wire(points, r = 0.014, c = 0x121325) {
  let curve = new T.CatmullRomCurve3(points.map((p) => new V(...p)));
  scene.add(
    new T.Mesh(
      new T.TubeGeometry(curve, 20, r, 5),
      new T.MeshLambertMaterial({ color: c }),
    ),
  );
}
let seed = 57;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
function vending(z) {
  solid(null, -2.56, 1.02, z, 0.925, 2.04, 1.31);
}
function ac(x, y, z) {
  solid(null, x - 0.0325, y - 0.32, z, 1.435, 0.64, 1.24);
}
function city() {
  const lights = ["#ffbf77", "#f68c68", "#99defc", "#ffe0a5", "#606299"].map(
    lit,
  );
  for (let i = 0; i < 100; i++) {
    let x = rand() * 70 - 35,
      z = rand() * 65 - 35,
      h = 8 + rand() * 21;
    if (z < -18 || Math.abs(x) < 11) continue;
    box(0x131a34, x, h / 2, z, 4, h, 4);
    for (let j = 1; j < h / 2; j++)
      for (let k = -1; k <= 1; k++)
        if (rand() < 0.55)
          box(
            lights[Math.floor(rand() * 5)],
            x + k * 1.12,
            j * 2,
            z + 2,
            0.79,
            0.7,
            0.045,
          );
  }
  for (let side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      let z = 7 - i * 5.5,
        h = side === 1 && i >= 2 ? 2.42 : [11.62, 14.39, 9.11, 11.78][i];
      solid(null, side * 5, h / 2, z, 4, h, 5.5);
    }
  }
  rearPanel = box(0x29243b, 0, 5, 10.2, 10, 10, 0.5);
  // The front of the wooden slats is at z=9.667, ahead of the backing wall.
  solid(null, 0, 5, 9.99, 10, 10, 0.66);
}
let rearPanel;
solid(null, 0, -0.2, 24, 60, 0.4, 116);
const demoStart = scene.children.length;
city();
vending(4.48);
vending(5.84);
// Flush proxies for the glazed laundry front, wood lattice and hanging signs.
solid(null, 2.878, 1.31, 4.86, 0.268, 2.62, 4.51);
solid(null, -2.84, 1.34, -1.64, 0.36, 2.68, 5.52);
solid(null, -2.53, 1.4, 0.844, 0.738, 2.049, 0.184);
solid(null, -1.98, 2.01, -7.096, 0.778, 2.719, 0.184);
for (let i = 0; i < 7; i++)
  glow(-2.067, 2.44, 0.75 - i * 0.8, 0xff4624, 1.55, 0.47);
light(-1.72, 2, -1.1, 0xff5420, 12);
light(-1.69, 1.51, 5.03, 0x67cfff, 5);
light(2.1, 2.2, 4.5, 0xff3879, 6.5);
light(1.5, 3, -6, 0x50caff, 9);
for (let i = 0; i < 4; i++) ac(2.13, 0.62 * (i + 1), 0.25 - i * 1.52);
const oldStreet = solids.slice(1);
box(0x786b71, 2.56, 2.45, -5.62, 1.02, 0.1, 4.7);
solid(null, 4.8, 2.45, -5.62, 5.5, 0.1, 4.7);
solid(null, 7.59, 3.9, -5.62, 0.15, 3, 5);
for (let z of [-3.22, -8]) solid(null, 5.25, 3.9, z, 4.5, 3, 0.13);
solid(null, 5.25, 5.4, -5.6, 4.5, 0.13, 5);
for (let z of [-3.63, -6.94])
  solid(null, 3, 3.9, z, 0.13, 3, z < -6 ? 2.1 : 0.81);
solid(null, 3, 4.77, -4.96, 0.14, 1.2, 2);
ac(2.12, 3.12, -6.1);
ac(2.12, 3.78, -7.69);
solid(null, 0, 2.2, -11.7, 14, 4.4, 6);
for (let i = 0; i < 3; i++)
  glow((i - 1) * 1.94, 2.85, -8.35, 0x408dff, 2.31, 0.65);
light(0, 3, -7.93, 0x248aff, 7);
light(1.3, 2, 1.1, 0x6bdfff, 4);
// Continuous perimeter above the jump apex. Leave the condenser approach open.
const railX = 6.5,
  rear = -14.46,
  front = -8.7;
solid(null, 0, 5.6, rear, 2 * railX + 0.16, 2.5, 0.16);
box(0x191e31, 0, 5.31, rear, 2 * railX, 0.055, 0.055);
for (let j = -3; j <= 3; j++) box(0x161d35, j * 2, 4.85, rear, 0.05, 0.9, 0.05);
for (const sign of [-1, 1]) {
  const x = sign * railX;
  solid(null, x, 5.6, (front + rear) / 2, 0.16, 2.5, front - rear + 0.16);
  box(0x191e31, x, 5.31, (front + rear) / 2, 0.055, 0.055, front - rear);
  for (let j = 0; j <= 3; j++)
    box(0x161d35, x, 4.85, rear + ((front - rear) * j) / 3, 0.05, 0.9, 0.05);
  solid(null, sign * 4.75, 5.6, front, 3.5, 2.5, 0.16);
  box(0x191e31, sign * 4.75, 5.31, front, 3.5, 0.055, 0.055);
  for (const u of [3, 4.75])
    box(0x161d35, sign * u, 4.85, front, 0.05, 0.9, 0.05);
}
glow(2.1, 4.66, -9.75, 0xffd782, 2);
const parcelStart = solids.length;
for (let [x, z] of [
  [-1.68, 6.69],
  [2, 2.86],
  [-2.15, -4.8],
  [-1.89, -5.65],
]) {
  solid(0x99613d, x, 0.294, z, 0.89, 0.588, 0.74);
  solids.at(-1).cardboard = true;
  box(0xd69d62, x, 0.29, z, 0.17, 0.59, 0.754);
  box(0xe7cba4, x + 0.19, 0.32, z + 0.375, 0.21, 0.14, 0.01);
}
// A low passage behind stacked delivery crates.
for (let i = 0; i < 3; i++) {
  const y = 0.32 + i * 0.64;
  solid(i === 1 ? 0x963324 : 0x975128, -1.93, y, 2.69, 0.74, 0.64, 1.27);
  for (let k = 0; k < 4; k++)
    box(0x391925, -1.548, y, 2.27 + k * 0.28, 0.023, 0.32, 0.18);
}
solid(0x735240, -2.62, 0.67, 2.69, 0.68, 0.12, 1.27);
// Multi-scale surface grain in world space keeps material scale constant across buildings.
function weather() {
  const grain = texture(512, 512, (c, w, h) => {
    const data = c.createImageData(w, h);
    for (let i = 0; i < data.data.length; i += 4) {
      data.data[i] = data.data[i + 1] = data.data[i + 2] = rand() * 255;
      data.data[i + 3] = 255;
    }
    c.putImageData(data, 0, 0);
  });
  grain.colorSpace = T.NoColorSpace;
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  for (let mat of materials.values()) {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.grain = { value: grain };
      shader.vertexShader =
        "varying vec3 wallP,wallN;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `
 #include <begin_vertex>
 wallP=(modelMatrix*vec4(position,1.)).xyz;
 wallN=abs(mat3(modelMatrix)*normal);`,
        );
      shader.fragmentShader =
        "uniform sampler2D grain; varying vec3 wallP,wallN;\n" +
        shader.fragmentShader.replace(
          "#include <color_fragment>",
          `
 vec2 p=wallN.y>max(wallN.x,wallN.z)?wallP.xz:vec2(wallN.x>wallN.z?wallP.z:wallP.x,wallP.y);
 float grit=texture2D(grain,p*.43).r;
 float stains=texture2D(grain,p*.008).r;
 float streak=texture2D(grain,p*vec2(.036,.001)).r;
 float fade=smoothstep(0.,.95,wallP.y);
 float dirt=clamp(.29+grit*.46+stains*.36+streak*.31,.25,1.45);
 if(abs(abs(wallP.x)-3.)<.002 || abs(wallP.z-9.95)<.002){
 vec2 tile=fract(p*vec2(3.,7.));
 dirt*=mix(.39,1.,smoothstep(.0,.043,min(tile.x,tile.y)));
 }
 diffuseColor.rgb*=dirt*(.48+.52*fade);
 diffuseColor.rgb+=vec3(.026,.013,.003)*max(.0,.52-streak)*(1.-fade);
 `,
        );
    };
  }
}

function details() {
  // Pipework, cable clips, wall-mounted junction boxes.
  for (const side of [-1, 1]) {
    for (const z of [8.28, 2.05, side === 1 ? -6.51 : -4.53]) {
      const x = side * 2.8;
      wire(
        [
          [x, 0, z],
          [x, 1.66, z],
          [x, 1.98, z - 0.17],
          [x, 2.18, z - 0.38],
          [x, 4.7, z - 0.38],
        ],
        0.053,
        0x656273,
      );
      for (let i = 0; i < 6; i++) {
        box(
          0x282831,
          x,
          0.22 + i * 0.69,
          z - (i >= 3 ? 0.38 : 0),
          0.147,
          0.04,
          0.143,
        );
      }
      box(0x707487, side * 2.765, 1.27, z + 0.36, 0.22, 0.61, 0.41);
      box(0x222834, side * 2.649, 1.38, z + 0.36, 0.018, 0.115, 0.236);
      for (let j = 0; j < 4; j++)
        box(
          0x222633,
          side * 2.646,
          1.06 + j * 0.032,
          z + 0.36,
          0.019,
          0.013,
          0.257,
        );
    }
  }
  // Weathered paper labels, carton seams and printed markings.
  const label = texture(512, 256, (c) => {
    c.fillStyle = "#dcc49f";
    c.fillRect(0, 0, 512, 256);
    c.fillStyle = "#472520";
    c.font = "bold 50px sans-serif";
    c.fillText("↑↑  取扱注意", 21, 65);
    c.font = "22px sans-serif";
    c.fillText("月見商店　／　青果部　　12 kg", 21, 108);
    for (let j = 0; j < 130; j++) c.fillRect(24 + j * 3.4, 133, rand() * 3, 83);
    c.strokeStyle = "#572316";
    c.lineWidth = 7;
    c.strokeRect(5, 5, 502, 246);
  });
  for (let [x, z] of [
    [-1.68, 6.69],
    [2, 2.86],
    [-2.15, -4.8],
    [-1.89, -5.65],
  ]) {
    const side = Math.sign(x);
    panel(label, x + 0.224, 0.32, z + 0.383, 0.278, 0.143);
    panel(
      label,
      x - side * 0.448,
      0.339,
      z,
      0.347,
      0.174,
      (-side * Math.PI) / 2,
    );
    box(0x563626, x, 0.587, z, 0.014, 0.009, 0.73);
    box(0x5c3824, x, 0.307, z + 0.381, 0.01, 0.55, 0.01);
    for (let j of [-1, 1])
      box(0x916040, x, 0.572, z + j * 0.176, 0.881, 0.02, 0.343);
  }
  for (let i = 0; i < 3; i++) {
    const y = 0.32 + 0.64 * i;
    for (let j of [-1, 1]) {
      box(0x993921, -1.93, y + j * 0.268, 2.69, 0.788, 0.055, 1.311);
      for (let k = 0; k < 8; k++)
        box(
          0x8a3521,
          -2.246 + k * 0.09,
          y + j * 0.041,
          3.333,
          0.034,
          0.441,
          0.036,
        );
    }
    box(0x381b18, -1.93, y, 3.331, 0.704, 0.351, 0.02);
  }
  // The cafe closes off the alley only in the original free-exploration map.
  const cafeStart = scene.children.length;
  for (let i = -1; i <= 1; i++) {
    const x = i * 1.86;
    box(0x151522, x, 1.53, 9.87, 1.82, 3.06, 0.14);
    for (let j = -2; j <= 2; j++) {
      box(0x65382b, x + j * 0.347, 1.44, 9.76, 0.315, 2.82, 0.071);
      box(
        lit(i === 0 ? 0xffbe76 : 0xb65a39),
        x + j * 0.347,
        1.755,
        9.71,
        0.287,
        1.61,
        0.032,
      );
    }
    for (let j = 0; j < 9; j++)
      box(0x382628, x, 1 + j * 0.19, 9.68, 1.82, 0.029, 0.026);
  }
  box(0x271a26, 0, 3.12, 9.644, 5.9, 0.15, 0.71);
  sign("夜 喫 茶", 0, 3.69, 9.66, 2.65, 0.81, "#793337", "#ffd18b", Math.PI);
  light(0, 2.3, 9.21, 0xff9558, 5);
  for (const item of scene.children.slice(cafeStart)) rearPanel.attach(item);
  // Ivy leaves, stems, planters.
  const leafShape = new T.BufferGeometry();
  leafShape.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [0, 0, 0, -0.52, 0.36, 0, 0, 0.47, 0.23, 0.52, 0.36, 0, 0, 1, 0.08],
      3,
    ),
  );
  leafShape.setIndex([0, 2, 1, 0, 3, 2, 1, 2, 4, 2, 3, 4]);
  leafShape.computeVertexNormals();
  const greens = [0x32633a, 0x236054, 0x549247, 0x537e42].map(
    (color) => new T.MeshLambertMaterial({ color, side: T.DoubleSide }),
  );
  for (let [x, z] of [
    [2.49, 6],
    [-2.41, -5.99],
    [2.41, 8.43],
  ]) {
    solid(0x874737, x, 0.15, z, 0.65, 0.3, 0.63);
    box(0xb25f49, x, 0.31, z, 0.704, 0.071, 0.68);
    box(0x251728, x, 0.352, z, 0.63, 0.018, 0.61);
    for (let j = 0; j < 23; j++) {
      let a = rand() * Math.PI * 2,
        h = 0.12 + rand() * 0.55,
        r = 0.14 + rand() * 0.22;
      let stem = new V(x + r * Math.sin(a), 0.32 + h, z + r * Math.cos(a));
      wire(
        [
          [x, 0.32, z],
          [
            x + r * 0.3 * Math.sin(a),
            0.32 + h * 0.67,
            z + r * 0.3 * Math.cos(a),
          ],
          stem.toArray(),
        ],
        0.004,
        0x3d5c35,
      );
      for (let k = 0; k < 6; k++) {
        let l = mesh(
          leafShape,
          greens[j % 4],
          stem.x,
          stem.y - k * 0.03,
          stem.z,
          0.08,
          0.119 + rand() * 0.092,
          0.12,
        );
        l.rotation.order = "YXZ";
        l.rotation.y = a + k * 2.4;
        l.rotation.x = 0.6 + rand() * 1.53;
      }
    }
  }
  for (let i = 0; i < 50; i++) {
    let x = (rand() > 0.5 ? -1 : 1) * (1.05 + rand() * 1.53);
    const leaf = mesh(
      leafShape,
      greens[i % 4],
      x,
      0.005,
      rand() * 14 - 6,
      0.053,
      0.117,
      0.019,
    );
    leaf.rotation.order = "YXZ";
    leaf.rotation.y = rand() * 6.28;
    leaf.rotation.x = Math.PI / 2;
  }
  // Manhole with cast-iron tread.
  const cover = texture(512, 512, (c) => {
    c.fillStyle = "#1d222b";
    c.fillRect(0, 0, 512, 512);
    c.translate(256, 256);
    c.strokeStyle = "#595362";
    c.lineWidth = 6;
    for (let j = 0; j < 10; j++) {
      c.beginPath();
      c.arc(0, 0, 40 + j * 22, 0, Math.PI * 2);
      c.stroke();
      for (let k = 0; k < 32; k++) {
        c.rotate(Math.PI / 16);
        c.fillStyle = "#514d55";
        c.fillRect(39 + j * 22, 0, 21, 5);
      }
      c.rotate(0.093);
    }
  });
  const lid = mesh(
    new T.CircleGeometry(0.395, 48),
    new T.MeshPhongMaterial({ map: cover, shininess: 18 }),
    -0.89,
    0.008,
    5.16,
    1,
    1,
    1,
  );
  lid.rotation.x = -Math.PI / 2;
}
details();
export const pedestrian = {
  x: -0.71,
  y: 0.89,
  z: 2.3,
  w: 0.52,
  h: 1.78,
  d: 0.44,
  top: 1.78,
};
oldStreet.push(...solids.slice(parcelStart));
solids.push(pedestrian);
solid(null, -2, 0.88, -2.17, 0.46, 1.76, 0.35);
solid(null, 6.98, 3.38, -3.92, 0.35, 1.76, 0.46);
weather();

export function batch() {
  let groups = new Map();
  for (let m of scene.children.slice()) {
    if (
      m === rearPanel ||
      !m.isMesh ||
      m.isReflector ||
      m.material.map ||
      m.material.isShaderMaterial
    )
      continue;
    if (!m.geometry.index) continue;
    if (!groups.has(m.material)) groups.set(m.material, []);
    groups.get(m.material).push(m);
  }
  for (let [mat, list] of groups) {
    if (list.length < 2) continue;
    let geo = mergeGeometries(
      list.map((m) => {
        m.updateMatrix();
        scene.remove(m);
        return m.geometry.clone().applyMatrix4(m.matrix);
      }),
    );
    scene.add(new T.Mesh(geo, mat));
  }
}
batch();

const extras = new T.Group();
export const updateRoad = await loadDistrict(scene, fans, glow, extras);
const demoObjects = scene.children
  .slice(demoStart)
  .filter((o) => !o.isReflector);
for (const o of oldStreet) o.demo = true;
export const setHousing = await residential(
  scene,
  solids,
  demoObjects,
  oldStreet,
  extras,
  glow,
);

import { loadRoom } from "./apartment/room.js";
export const setMarket = await market(scene, solids, rearPanel, glow);
export const room = await loadRoom(scene, solid, light, glow);
