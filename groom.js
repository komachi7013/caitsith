import { mobile } from "./touch.js";
import * as T from "three";
const V = T.Vector3;
// Sample the rest mesh once. Each fibre follows the same four-bone palette
// as its attachment point, so the pattern deforms together with the coat.
function fibres(body, count, length, seed) {
  const g = body.geometry,
    a = g.attributes;
  const array = (n) => new Float32Array(count * 3 * n);
  const pos = array(3),
    norm = array(3),
    ink = array(3),
    weights = array(4),
    bones = new Uint16Array(weights.length),
    lengths = array(3);

  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const anchor = new V(),
    n = new V(),
    brush = new V(),
    v = new V(),
    cross = new V(),
    pigment = new V();
  const skin = new Float32Array(body.skeleton.bones.length);
  for (let i = 0; i < count; i++) {
    const offset = 3 * Math.floor((rand() * g.index.count) / 3);
    const r = Math.sqrt(rand()),
      b = rand() * r;
    anchor.setScalar(0);
    n.setScalar(0);
    pigment.setScalar(0);
    skin.fill(0);
    for (let k = 0; k < 3; k++) {
      const idx = g.index.getX(offset + k),
        w = k === 0 ? 1 - r : k === 1 ? r - b : b;
      anchor.addScaledVector(v.fromBufferAttribute(a.position, idx), w);
      n.addScaledVector(v.fromBufferAttribute(a.normal, idx), w);
      pigment.addScaledVector(v.fromBufferAttribute(a.color, idx), w);
      for (let j = 0; j < 4; j++)
        skin[a.skinIndex.array[idx * 4 + j]] +=
          a.skinWeight.array[idx * 4 + j] * w;
    }
    n.normalize();
    const { x, y, z } = anchor,
      tail = z > 0.364 && y > 0.31,
      leg = y < 0.242,
      face = z < -0.319 && y > 0.35;
    const ear = face && y > 0.575;
    const cheek = face && z > -0.51 && y < 0.493;
    if (ear) brush.set(x, 1, 0.08);
    else if (face) brush.set(x * 5, cheek ? -0.75 : 0.32, 1);
    else if (leg) brush.set(0, -1, 0.06);
    else if (tail) brush.set(0, 0, 1);
    else brush.set(x * 1.2, -0.61 - 0.35 * Math.sin(z * 12), 1);
    // Shared low-frequency variation makes small clumps instead of uniform fuzz.
    brush.x += 0.17 * Math.sin(y * 183 + z * 46) + 0.21 * (rand() - 0.5);
    brush.y += 0.13 * Math.sin(x * 145 + z * 74) + 0.2 * (rand() - 0.5);
    brush.addScaledVector(n, -n.dot(brush)).normalize();
    cross.crossVectors(brush, n).normalize();
    const width = (0.0004 + 0.00082 * rand()) * (face ? 0.72 : 1);
    const l =
      (face
        ? ear
          ? 0.006
          : cheek
            ? 0.019
            : 0.006
        : leg
          ? 0.011
          : tail
            ? 0.029
            : 0.029 + 0.008 * Math.sin(z * 13)) *
      (0.56 + rand() * 0.77) *
      (face ? (cheek ? length : 1) : length);
    const lum =
      (0.44 + 0.79 * rand()) * (0.94 + 0.12 * Math.sin(z * 371 + y * 249));
    brush.addScaledVector(n, 0.19 + rand() * 0.51).multiplyScalar(l);
    let sum = 0;
    for (let j = 0; j < 4; j++) {
      let top = 0;
      for (let q = 1; q < skin.length; q++) if (skin[q] > skin[top]) top = q;
      bones[12 * i + j] = top;
      weights[12 * i + j] = skin[top];
      sum += skin[top];
      skin[top] = 0;
    }
    for (let j = 0; j < 4; j++) weights[12 * i + j] /= sum;
    for (let k = 0; k < 3; k++) {
      const m = i * 3 + k;
      v.copy(anchor).addScaledVector(
        cross,
        k === 0 ? -width : k === 1 ? width : 0,
      );
      if (k === 2) {
        v.add(brush);
        brush.toArray(lengths, m * 3);
      }
      v.toArray(pos, m * 3);
      n.toArray(norm, m * 3);
      v.copy(pigment)
        .multiplyScalar(lum * (k === 2 ? 1.45 : 0.86))
        .toArray(ink, m * 3);
      if (k) {
        bones.copyWithin(m * 4, 12 * i, 12 * i + 4);
        weights.copyWithin(m * 4, 12 * i, 12 * i + 4);
      }
    }
  }
  const geo = new T.BufferGeometry();
  for (const [name, data] of Object.entries({
    position: pos,
    normal: norm,
    color: ink,
    skinWeight: weights,
    skinIndex: bones,
    fibre: lengths,
  }))
    geo.setAttribute(
      name,
      new T.BufferAttribute(data, name.startsWith("skin") ? 4 : 3),
    );
  const coat = new T.SkinnedMesh(geo, new T.MeshPhongMaterial());
  coat.bind(body.skeleton, body.bindMatrix);
  coat.frustumCulled = false;
  body.parent.add(coat);
  return coat;
}

export function groom(body, { count = 79000, length = 1, seed = 1232 } = {}) {
  const wet = { value: 0 },
    variant = { value: 0 };
  const fur = fibres(
    body,
    mobile ? Math.round(count * 0.32) : count,
    length,
    seed,
  );
  for (const obj of [body, fur]) {
    const mat = new T.MeshPhongMaterial({
      vertexColors: true,
      side: obj === fur ? T.DoubleSide : T.FrontSide,
      specular: 0x171413,
      shininess: 16,
    });
    obj.material = mat;
    mat.onBeforeCompile = (s) => {
      s.uniforms.soaked = wet;
      s.uniforms.variant = variant;
      s.vertexShader =
        "varying vec3 skinP;uniform float soaked;\n" +
        (obj === fur ? "attribute vec3 fibre;\n" : "") +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          `
    #include <begin_vertex>
    skinP=position;
    ${obj === fur ? "transformed-=fibre*soaked*.44;" : ""}
   `,
        );
      s.fragmentShader =
        "varying vec3 skinP;uniform float variant,soaked;\n" +
        s.fragmentShader
          .replace(
            "#include <color_fragment>",
            `
    #include <color_fragment>
    vec3 coat=diffuseColor.rgb;
    float lightness=dot(coat,vec3(.34,.55,.11));
    vec3 grey=vec3(.94,.99,1.07)*lightness;
    if(variant==1.)coat=vec3(.008,.01,.015)+grey*.043;
    if(variant==2.){
      float nose=step(skinP.z,-.425)*smoothstep(-.007,.007,.035-abs(skinP.x)-(skinP.y-.493)*.78);
      float bib=smoothstep(.0,.024,.29-skinP.y-skinP.z*.32);
      coat=mix(vec3(.008,.009,.017)+grey*.046,vec3(.88,.85,.79)*(.81+.4*lightness),max(max(nose,bib),1.-smoothstep(.082,.104,skinP.y)));
    }
    if(variant==3.)coat=vec3(.66,.63,.61)+.31*grey;
    if(variant==4.)coat=grey*vec3(1.,.97,.94);
    diffuseColor.rgb=coat*(1.-.37*soaked);
   `,
          )
          .replace(
            "#include <normal_fragment_begin>",
            `#include <normal_fragment_begin>
    ${obj === fur ? "normal*=faceDirection;" : ""}`,
          )
          .replace(
            "#include <opaque_fragment>",
            `
    float rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);
    outgoingLight+=rim*(.045+.16*max(normal.y,0.))*vec3(.89,.88,1.)*(1.+soaked);
    #include <opaque_fragment>`,
          );
    };
  }
  return {
    wet,
    paint(name) {
      variant.value = ["茶トラ", "黒", "ハチワレ", "白", "サバトラ"].indexOf(
        name,
      );
    },
  };
}
