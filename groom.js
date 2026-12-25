import { mobile } from "./touch.js";
import { muzzleLift } from "./cat-mouth.js";
import * as T from "three";
import { coatGrain, coatTexture } from "./coat-texture.js";
const toCentre = t => 2 * (Math.floor(t) + .5 - t);
const V = T.Vector3;
// The sternum has a short band of steep vertex normals. Filter it before
// sampling so neither the skin nor the coat catches a line of highlights.
function softenBreast({ attributes: { position, normal } }) {
  const n = new V();
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i), z = position.getZ(i);
    if (y < .267 || y > .316 || z > -.28) continue;
    const weight = (1 - T.MathUtils.smoothstep(Math.abs(y-.29),.004,.022)) *
      (1 - T.MathUtils.smoothstep(Math.abs(position.getX(i)),.023,.066)) *
      T.MathUtils.smoothstep(-z,.28,.31);
    n.fromBufferAttribute(normal, i);
    const angle = .93 - 6.7*(y-.29);
    const radius = Math.hypot(n.y,n.z);
    n.y = T.MathUtils.lerp(n.y,-radius*Math.sin(angle),weight);
    n.z = T.MathUtils.lerp(n.z,-radius*Math.cos(angle),weight);
    normal.setXYZ(i,...n.normalize());
  }
  normal.needsUpdate = true;
}

// Sample the rest mesh once. Each fibre follows the same four-bone palette
// as its attachment point, so the pattern deforms together with the coat.
function fibres(body, count, length, seed, detailed) {
  const g = body.geometry,
    a = g.attributes;
  const array = (n) => new Float32Array(count * 3 * n);
  const pos = array(3),
    norm = new Int16Array(count * 9),
    ink = array(3),
    weights = new Uint16Array(count * 12),
    blend = new Float32Array(4),
    bones = body.skeleton.bones.length <= 256 ? new Uint8Array(weights.length) : new Uint16Array(weights.length),
    lengths = array(3),
    // Tangential gathering vector and coat layer in four bytes per vertex.
    bundle = new Int8Array(count * 12);

  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const keys=["_sitoffset","_sitnormal","_loafoffset","_loafnormal"].filter(k=>a[k]);
  const corrections = keys.map(key=>({
    source:a[key], values:new Int8Array(count*12), mix:new Float32Array(4)
  }));
  const anchor = new V(),
    n = new V(),
    brush = new V(),
    v = new V(),
    cross = new V(),
    pigment = new V();
  const skin = new Float32Array(body.skeleton.bones.length);
  // Stratify by skin area. The remeshed toes, ear rims and seams contain
  // small triangles that otherwise steal most of the samples from the coat.
  const areas = new Float64Array(g.index.count / 3);
  let area = 0,
    triangle = 0;
  for (let i = 0; i < areas.length; i++) {
    const corner = (j) =>
      v.fromBufferAttribute(a.position, g.index.getX(3 * i + j));
    anchor.copy(corner(0));
    brush.copy(corner(1)).sub(anchor);
    cross.copy(corner(2)).sub(anchor);
    const head = anchor.z < -0.31 && anchor.y > 0.35;
    const density =
      anchor.y < 0.04 ? 0.24 : head ? 1.95 : anchor.z > 0.36 ? 1.14 : 1;
    // Allocate extra roots to the lateral ruff, within the same LOD budget.
    const ruff = T.MathUtils.smoothstep(Math.abs(anchor.x),.043,.085) *
      T.MathUtils.smoothstep(-anchor.z,.22,.35) *
      (1-T.MathUtils.smoothstep(-anchor.z,.431,.489)) *
      T.MathUtils.smoothstep(anchor.y,.255,.373) *
      (1-T.MathUtils.smoothstep(anchor.y,.46,.518));
    area += brush.cross(cross).length() * (density + 1.18*ruff);
    areas[i] = area;
  }
  // Interleave area strata so every prefix covers the whole animal. Reducing
  // drawRange then costs no buffer upload and never removes one entire limb.
  const order = [0, 4, 2, 6, 1, 5, 3, 7];
  const lanes = order.map((_, lane) =>
    order.slice(0, order.indexOf(lane)).reduce(
      (start, k) => start + Math.ceil((count - k) / 8), 0,
    ),
  );
  for (let sample = 0; sample < count; sample++) {
    const i = lanes[sample % 8]++;
    const target = (area * (sample + rand())) / count;
    while (triangle < areas.length - 1 && areas[triangle] < target) triangle++;
    const offset = triangle * 3;
    const r = Math.sqrt(rand()),
      b = rand() * r;
    anchor.setScalar(0);
    n.setScalar(0);
    pigment.setScalar(0);
    skin.fill(0);
    for(const c of corrections)c.mix.fill(0);
    for (let k = 0; k < 3; k++) {
      const idx = g.index.getX(offset + k),
        w = k === 0 ? 1 - r : k === 1 ? r - b : b;
      for(const c of corrections)
        for(let j=0;j<4;j++)c.mix[j]+=c.source.array[idx*4+j]*w;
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
      leg = y < 0.178,
      face = z < -0.319 && y > 0.35;
    const ear = face && y > 0.558;
    const cheek = face && z > -0.51 && y < 0.493;
    const ax = Math.abs(x);
    const eye =
      face &&
      z < -0.45 &&
      Math.abs(y - 0.508) < 0.033 &&
      Math.abs(ax - 0.046) < 0.033;
    const bib = !face && z < -0.16 && y < 0.36 && ax < 0.083;
    // Three lengths share the same follicle distribution and bone weights.
    const layer = rand();
    const guard = layer < 0.16, down = layer > 0.64;
    const tuft = Math.sin(x * 131 + 37 * y + 2 * Math.sin(71 * z)) *
      Math.cos(119 * z - 48 * y);
    if (ear) brush.set(x * 2.3, 1, 0.08);
    else if (eye) brush.set(x * 8, (y - 0.501) * 22, 0.7);
    else if (bib && !detailed) brush.set(x * 4, -1, 0.34);
    else if (face) {
      // Whisker pads fan outwards, then turn down into the ruff.
      const pad = T.MathUtils.smoothstep(-z, 0.485, 0.555);
      brush.set(
        x * (6 + 24 * pad),
        cheek ? -0.58 : y > 0.497 ? 0.86 : -0.24,
        1,
      );
    } else if (leg) brush.set(x * 0.3, -1, y < 0.075 ? -0.7 : 0.12);
    else if (tail) {
      const radial = Math.atan2(y - 0.416, x);
      const twist = 0.16 * Math.sin(7 * radial + z * 18);
      brush.set(-twist * Math.sin(radial), twist * Math.cos(radial), 1);
    } else if (z > 0.12) {
      // Sweep the flank coat down along the thigh, parting under the tail.
      const fall =
        T.MathUtils.smoothstep(z, 0.12, 0.32) *
        (1 - T.MathUtils.smoothstep(y, 0.33, 0.46));
      brush.set(
        x * (1.2 + 2 * fall),
        -0.61 - 0.35 * Math.sin(z * 12) - fall,
        1 - 0.88 * fall,
      );
    } else brush.set(x * 1.2, -0.61 - 0.35 * Math.sin(z * 12), 1);
    // Part at the spine. Carry the flank fur round the stifle instead of
    // letting the long back hairs stick out behind the leg.
    if (!face && !leg && !tail) {
      const haunch = Math.exp(
        -(((z - 0.227) / 0.119) ** 2 + ((y - 0.322) / 0.103) ** 2),
      );
      brush.z -= haunch * 0.53;
      brush.y -= haunch * 0.29;
      // Part the shorter coat under the tail, following each thigh.
      const breeches = T.MathUtils.smoothstep(z, .246, .323)
        * (1 - T.MathUtils.smoothstep(y, .34, .404));
      brush.x += breeches * Math.tanh(x * 60) * (.82 - 8 * ax);
      brush.y -= .3 * breeches;
      brush.x +=
        Math.tanh(x * 37) * 0.36 * T.MathUtils.smoothstep(y, 0.36, 0.49);
    }
    // Continue the whisker pad into a longer, downward-swept ruff.
    // Use a continuous falloff across the cheek, throat and breast.
    const ruff = T.MathUtils.smoothstep(z, -.49, -.392) *
      (1 - T.MathUtils.smoothstep(z, -.338, -.206)) *
      T.MathUtils.smoothstep(y, .233, .37) *
      (1 - T.MathUtils.smoothstep(y, .444, .535));
    if (ruff > 0) {
      brush.x = T.MathUtils.lerp(brush.x, x * 2.5, ruff);
      brush.y = T.MathUtils.lerp(brush.y, -1.04 + .16 * tuft, ruff);
      brush.z = T.MathUtils.lerp(brush.z, .42 + 3.4 * ax, ruff);
    }
    // Fade the long breeches into the short coat on the shank. Stagger
    // the boundary by tuft so it never reads as a cuff across the knee.
    const longCoat = T.MathUtils.smoothstep(y + .012 * tuft, .178, .306);
    if (!leg && (!bib || detailed) && longCoat < 1) {
      brush.x = T.MathUtils.lerp(x * .3, brush.x, longCoat);
      brush.y = T.MathUtils.lerp(-1, brush.y, longCoat);
      brush.z = T.MathUtils.lerp(.12, brush.z, longCoat);
    }
    const breast = T.MathUtils.smoothstep(-z,.17,.32) *
      T.MathUtils.smoothstep(y,.17,.27) * (1-T.MathUtils.smoothstep(y,.37,.465));
    if (detailed) {
      // Fan from the nasal bridge around the eye, then turn behind the jaw.
      const brow = T.MathUtils.smoothstep(-z,.33,.455) *
        T.MathUtils.smoothstep(y,.403,.49) * (1-T.MathUtils.smoothstep(y,.53,.575));
      const fan = T.MathUtils.smoothstep(ax,.014,.085);
      const shoulder = Math.exp(-(((z+.178)/.088)**2 + ((y-.307)/.115)**2));
      brush.lerp(v.set(x * 4,-1,.34),breast);
      brush.set(
        T.MathUtils.lerp(brush.x,x*(3+fan*11),brow),
        T.MathUtils.lerp(brush.y-.52*shoulder-.25*breast,1.2-1.45*fan,brow),
        T.MathUtils.lerp(brush.z-.38*shoulder,.25+fan,brow),
      );
    }
    // Shared low-frequency variation makes small clumps instead of uniform fuzz.
    brush.x += tuft * (guard ? 0.21 : 0.1) + 0.17 * Math.sin(y * 183 + z * 46) + 0.21 * (rand() - 0.5);
    brush.y += 0.13 * Math.sin(x * 145 + z * 74) + 0.2 * (rand() - 0.5);
    brush.addScaledVector(n, -n.dot(brush)).normalize();
    cross.crossVectors(brush, n).normalize();
    const width =
      (0.00042 + 0.00062 * rand()) * (face ? 0.78 : 1) * (guard ? 0.57 : down ? 1.36 : 1) * (mobile ? 1.13 : 1);
    let baseLength =
      (eye
        ? 0.0024
        : bib
          ? 0.033
          : face
            ? ear
              ? 0.006
              : cheek
                ? 0.014
                : 0.007
            : leg
              ? y < 0.046
                ? 0.004
                : 0.01
              : tail
                ? .032 - .010 * T.MathUtils.smoothstep(z,.43,1.015)
                : T.MathUtils.lerp(.01, .029 + .008 * Math.sin(z * 13), longCoat));
    if (detailed && !tail) {
      const head = T.MathUtils.smoothstep(-z,.31,.432)*T.MathUtils.smoothstep(y,.363,.47);
      const short = T.MathUtils.lerp(.005,.012,T.MathUtils.smoothstep(ax,.038,.1));
      const bodyLength = T.MathUtils.lerp(.009,.024+.0035*tuft,longCoat);
      baseLength = T.MathUtils.lerp(.0037,bodyLength,T.MathUtils.smoothstep(y,.029,.084));
      baseLength = T.MathUtils.lerp(baseLength,.032+.004*tuft,breast);
      baseLength = T.MathUtils.lerp(baseLength,ear ? .005 : short,head);
      if (eye) baseLength = .0024;
    }
    const mantle = T.MathUtils.smoothstep(y,.12,.27) *
      (1-T.MathUtils.smoothstep(y,.43,.54)) *
      (1-T.MathUtils.smoothstep(Math.abs(z),.26,.35));
    const lock = Math.sin(96*x+32*z+1.7*tuft)*Math.cos(95*y-24*z);
    // Lay locks towards the throat in overlapping rows. The long tips
    // diverge less than the soft undercoat at the jaw/neck transition.
    const sideRuff = ruff*T.MathUtils.smoothstep(ax,.038,.092);
    const part = 157*y + 49*z + 27*ax + .74*tuft;
    const comb = Math.sin(part);
    const plume = .019 + .0045*lock + .003*tuft + sideRuff*(.007+.003*comb);
    const legBlend = T.MathUtils.smoothstep(y,.06,.175)*T.MathUtils.smoothstep(z,.1,.2);
    const l = T.MathUtils.lerp(baseLength, plume, ruff) *
      (1+.13*mantle+.32*legBlend*(1-longCoat)) *
      (guard ? 1.28 + rand() * 0.36 : down ? 0.31 + rand() * 0.23 : 0.68 + rand() * 0.41) *
      (1 + tuft * 0.13) *
      (face ? (cheek ? length : 1) : T.MathUtils.lerp(length, Math.sqrt(length), ruff));
    brush.x+=ruff*(.22*lock+.09*tuft);
    brush.y-=sideRuff*.38*comb;
    brush.z+=sideRuff*.21*Math.cos(part);
    brush.addScaledVector(n,-n.dot(brush));
    brush.normalize();
    const lum = (1 + sideRuff*(.10*comb+.073*lock)) *
      (0.67 + 0.5 * rand()) * (0.94 + 0.12 * Math.sin(z * 371 + y * 249));
    brush
      .addScaledVector(n, (down ? 0.42 : 0.15) + rand() * (guard ? 0.38 : 0.26))
      .multiplyScalar(l);
    // Keep toe hairs above the contact plane.
    brush.y = Math.max(brush.y, 0.001 - y);
    // A warped field in bind space draws neighbouring tips into shared
    // locks. Project along the skin so roots never lift with the tips.
    const wave = 1.14 * length ** -.45;
    v.set(
      -Math.sin(wave * 222 * x + 1.6 * tuft + 32 * z),
      -Math.sin(wave * 202 * y + 64 * z + 1.7 * lock),
      -Math.sin(wave * 198 * z + 58 * y + 1.4 * tuft),
    );
    if (detailed) {
      // Offset each parting with a different warp. Points inside one
      // parting approach the same centre instead of a periodic wave.
      const pitch = .024;
      v.set(toCentre(x/pitch + .21*tuft + .25*lock), toCentre(y/.026 + .26*lock + z*9),
        toCentre(z/.022 + .23*tuft + y*13));
    }
    v.addScaledVector(n, -n.dot(v));
    const gather = Math.min(1, l / .018) * (eye ? .07 : face ? .45 : 1);
    for (let k=0;k<3;k++) {
      const j=12*i+4*k;
      bundle[j]=Math.round(v.x*70*gather);
      bundle[j+1]=Math.round(v.y*70*gather);
      bundle[j+2]=Math.round(v.z*70*gather);
      bundle[j+3]=guard ? 127 : down ? -127 : 0;
    }
    let sum = 0;
    for (let j = 0; j < 4; j++) {
      let top = 0;
      for (let q = 1; q < skin.length; q++) if (skin[q] > skin[top]) top = q;
      bones[12 * i + j] = top;
      blend[j] = skin[top];
      sum += skin[top];
      skin[top] = 0;
    }
    // Keep the exact unit sum after packing. Assign rounding residue
    // to the largest influence so tiny influences cannot underflow.
    let remaining = 65535;
    for (let j = 1; j < 4; j++) {
      const value = Math.round(65535 * blend[j] / sum);
      weights[12 * i + j] = value;
      remaining -= value;
    }
    weights[12 * i] = remaining;
    for (let k = 0; k < 3; k++) {
      const m = i * 3 + k;
      for(const c of corrections)c.values.set(c.mix,m*4);
      v.copy(anchor).addScaledVector(
        cross,
        k === 0 ? -width : k === 1 ? width : 0,
      );
      if (k === 2) {
        v.add(brush);
        brush.toArray(lengths, m * 3);
      }
      v.toArray(pos, m * 3);
      v.copy(n);
      if (k === 2) v.addScaledVector(brush, 0.19 / l).normalize();
      v.multiplyScalar(32767).round().toArray(norm, m * 3);
      v.copy(pigment);
      if (detailed) {
        const band = guard ? .91 : down ? 1.09 : 1;
        v.multiplyScalar(band*(1+.075*lock));
        // Preserve the black patches and Sumi's dark tips under neutral light.
        if (k === 2) v.addScalar((guard ? .045 : .016)*(1+.45*tuft)*
          T.MathUtils.smoothstep(pigment.x,.03,.29));
      }
      // Pale tips of guard hairs catch the light even on a dark coat.
      if (k === 2 && guard) v.addScalar(0.012 + 0.036 * pigment.y);
      v.multiplyScalar(lum * (k === 2 ? (guard ? 1.45 : 1.21) : 0.86)).toArray(
        ink,
        m * 3,
      );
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
      new T.BufferAttribute(data, name.startsWith("skin") ? 4 : 3, data === weights || data === norm),
    );
  geo.setAttribute("bundle",new T.BufferAttribute(bundle,4,true));
  corrections.forEach((c,i)=>geo.setAttribute(keys[i],new T.BufferAttribute(c.values,4,true)));
  const coat = new T.SkinnedMesh(geo, new T.MeshPhongMaterial());
  coat.bind(body.skeleton, body.bindMatrix);
  coat.frustumCulled = false;
  const center = new V(), viewer = new V();
  coat.onBeforeRender = (_, scene, camera) => {
    center.set(0, 0.33, 0).applyMatrix4(coat.matrixWorld);
    const distance = viewer.setFromMatrixPosition(camera.matrixWorld).distanceTo(center);
    const fade = T.MathUtils.smoothstep(distance, mobile ? 2.5 : 3.5, 10);
    geo.setDrawRange(0, 3 * Math.round(count * (1 - 0.88 * fade)));
  };
  body.parent.add(coat);
  return coat;
}

export function groom(body, { count = 93000, length = 1, seed = 1232 } = {}, lip) {
  const hinged = !!body.skeleton.getBoneByName("Mandible");
  const detailed = hinged;
  const seated = {value:0}, loaf={value:0};
  const tucked=!!body.geometry.attributes._loafoffset;
  const muscle = { value: 0 };
  const shoulders = {
    L: { value: new T.Vector4(0, 0, 0, 0) },
    R: { value: new T.Vector4(0, 0, 0, 0) },
  };
  const thighs = { L: { value: new V() }, R: { value: new V() } };
  const drift = { value: new V() };
  // X rain on the mantle, Y wet paws and undercoat, Z shake impulse.
  const wet = { value: new V() },
    variant = { value: 0 };
  if (detailed) softenBreast(body.geometry);
  const fur = fibres(
    body,
    mobile ? Math.round(count * 0.29) : count,
    length,
    seed,
    detailed,
  );
  for (const obj of [body, fur]) {
    const mat = new T.MeshPhongMaterial({
      vertexColors: true,
      transparent: obj === fur,
      depthWrite: obj !== fur,
      forceSinglePass: true,
      side: obj === fur ? T.DoubleSide : T.FrontSide,
      specular: 0x171413,
      shininess: 16,
    });
    obj.material = mat;
    mat.customProgramCacheKey = () => (obj === fur ? "cat-fibres" : "cat-base")+(tucked?"-loaf":"")+(hinged?"-jaw":"")+(detailed?"-grain":"");
    mat.onBeforeCompile = (s) => {
      s.uniforms.moisture = wet;
      if (detailed) s.uniforms.coatMap = { value: coatTexture() };
      s.uniforms.seated = seated;
      s.uniforms.loaf = loaf;
      s.uniforms.lip = lip;
      s.uniforms.muscle = muscle;
      s.uniforms.variant = variant;
      s.uniforms.bladeL = shoulders.L;
      s.uniforms.bladeR = shoulders.R;
      s.uniforms.thighL = thighs.L;
      s.uniforms.thighR = thighs.R;
      s.uniforms.drift = drift;
      s.vertexShader = `
        varying vec3 skinP;
        uniform vec3 moisture; varying float dampness;
        uniform float muscle, seated;
        attribute vec4 _sitoffset, _sitnormal;
        uniform float loaf;
        uniform vec3 lip; varying float jawHeight;
        ${tucked?"attribute vec4 _loafoffset, _loafnormal;":""}
        uniform vec4 bladeL, bladeR;
        uniform vec3 thighL, thighR;
        // A smooth elongated muscle belly and its analytic slope in YZ.
        // The slope bends the lighting normal along with the silhouette.
        vec3 belly(vec2 p, vec2 axis, vec2 scale) {
          vec2 across = vec2(-axis.y,axis.x);
          vec2 q = vec2(dot(p,axis),dot(p,across))*scale;
          float f = max(0.,1.-dot(q,q));
          return vec3(f*f,-4.*f*(axis*q.x*scale.x+across*q.y*scale.y));
        }
        ` +
        (obj === fur ? "attribute vec3 fibre; attribute vec4 bundle; uniform vec3 drift; varying float tip,edge; varying vec4 strandView;\n" : "") +
        s.vertexShader.replace(
          "#include <beginnormal_vertex>",
          `
    #include <beginnormal_vertex>
    skinP=position;
    ${obj === fur ? "skinP-=fibre;tip=step(.00001,length(fibre));edge=float(gl_VertexID%3==0?-1:gl_VertexID%3==1?1:0);" : ""}
    float boots=1.-smoothstep(.065,.265,skinP.y);
    float crown=smoothstep(.25,.51,skinP.y);
    float faceMask=smoothstep(.34,.51,-skinP.z)*smoothstep(.32,.43,skinP.y);
    dampness=mix(moisture.x*(.79+.21*crown),moisture.y,boots)*(1.-.38*faceMask);
    ${detailed ? `
    // The exposed crown takes rain first, while the chin stays sheltered.
    dampness *= 1.-.29*faceMask*(1.-smoothstep(.40,.51,skinP.y));
    dampness += .32*moisture.x*faceMask*smoothstep(.48,.565,skinP.y);
    ` : ""}
    vec3 bulge=vec3(0.);
    // A moving ridge under a wider patch of skin. The ridge tracks the
    // blade and the coat lags behind tangentially, anchored near the spine.
    if(skinP.z<-.018 && skinP.z>-.395 && skinP.y>.163 && skinP.y<.59){
      vec4 blade=mix(bladeL,bladeR,step(0.,skinP.x));
      float outer=smoothstep(.012,.082,abs(skinP.x));
      vec2 center=vec2(.412+.48*blade.y,-.204+.76*blade.x);
      vec2 axis=normalize(vec2(.114+blade.y,.083+blade.x));
      vec3 ridge=belly(skinP.yz-center,axis,vec2(8.1,20.));
      vec3 mantle=belly(skinP.yz-vec2(.412,-.214),vec2(.8,.6),vec2(6.7,8.));
      vec3 crest=vec3(sign(skinP.x),.41,0.)*outer*(.010*blade.z);
      vec3 slip=vec3(0.,.12*blade.y,.44*(blade.w-blade.x))*outer;
      // The triceps widens on load behind the moving shoulder. Leave
      // the wrist free and let the muscle flatten during recovery.
      vec3 arm=belly(skinP.yz-vec2(.292+.3*blade.y,-.208+.45*blade.x),
                     vec2(.96,-.28),vec2(9.,18.));
      vec3 brace=vec3(sign(skinP.x),-.16,.35)*outer*(.006*blade.z);
      bulge=crest*ridge.x+slip*mantle.x+brace*arm.x;
      objectNormal.yz-=arm.yz*dot(brace,normal);
      objectNormal.yz-=ridge.yz*dot(crest,normal)+mantle.yz*dot(slip,normal);
    }
    if(skinP.z>.04 && skinP.z<.385 && skinP.y>.152 && skinP.y<.51){
      float flank=smoothstep(.013,.076,abs(skinP.x));
      vec3 activation=mix(thighL,thighR,step(0.,skinP.x))*flank;
      vec3 quad=belly(skinP.yz-vec2(.302,.161),vec2(.8,.6),vec2(7.7,12.))*activation.x;
      vec3 ham=belly(skinP.yz-vec2(.305,.26),vec2(.96,.28),vec2(7.1,11.))*activation.y;
      vec3 rump=belly(skinP.yz-vec2(.388,.232),vec2(.6,.8),vec2(8.,10.))*activation.z;
      vec3 outward=vec3(sign(skinP.x),0.,0.);
      vec3 front=.010*outward+vec3(0.,.002,-.009);
      vec3 rear=.009*outward+vec3(0.,-.003,.009);
      vec3 crest=.007*outward+vec3(0.,.007,.002);
      bulge=front*quad.x+rear*ham.x+crest*rump.x;
      objectNormal.yz-=quad.yz*dot(front,normal)+ham.yz*dot(rear,normal)+rump.yz*dot(crest,normal);
    }
    // Keep the occiput round behind the ears. Use the strand root for
    // both skin and coat so the ends never detach during neck flexion.
    if(skinP.y>.245 && skinP.z<.29){
      vec3 nape=belly(skinP.yz-vec2(.563,-.298),vec2(.71,-.7042),vec2(8.,10.));
      float center=1.-smoothstep(.048,.119,abs(skinP.x));
      vec3 lift=vec3(0.,.016,.015)*center*(1.+.34*seated+.62*loaf);
      bulge+=lift*nape.x;
      objectNormal.yz-=nape.yz*dot(lift,normal);
      // The ribs spread sideways and the back rises as the spine folds.
      vec3 ribsFold=belly(skinP.yz-vec2(.431,-.029),vec2(0.,1.),vec2(3.2,5.4));
      vec3 spread=vec3(skinP.x*.13,.019,0.)*(.58*seated+loaf);
      bulge+=spread*ribsFold.x;
      objectNormal.yz-=ribsFold.yz*dot(spread,normal);
    }
          `,
        ).replace(
          "#include <begin_vertex>",
          `
    #include <begin_vertex>
    transformed+=bulge;
    // Lower jaw pivots back under the fixed whisker pads. The narrow
    // transition becomes the recessed lining, shared by coat and skin.
    jawHeight=skinP.y-lip.x;
    ${hinged ? `
    if(lip.z>0.){
      // Roll the muzzle out to either side of the philtrum, tapering
      // to zero before the nose. The same offset applies to the fur.
      ${muzzleLift}
      float throat=length((skinP.yz-vec2(.367,-.367))/vec2(.045,.043));
      transformed.z-=lip.z*.086*exp(-throat*throat)*(1.-smoothstep(.01,.055,abs(skinP.x)));
    }` : ""}
    if(lip.z>0. && skinP.z<-.394 && skinP.y<lip.x+.012){
      float seam=jawHeight-.004*(1.-smoothstep(.0,.011,abs(skinP.x)));
      float lower=1.-smoothstep(-.008,.002,seam);
      float lever=smoothstep(.394,-lip.y,-skinP.z)*(1.-smoothstep(.025,.061,abs(skinP.x)));
      float drop=lower*lever*lip.z;
      ${hinged ? `
      // Skinning supplies the arc. Recess only the lining between lips.
      transformed.z+=drop*2.75*(1.-lower);
      ` : `
      transformed.y-=drop;
      transformed.z+=drop*(.21+2.0*(1.-lower));`}
      jawHeight-=drop;
    }
    vec2 delta=(skinP.yz-vec2(.36,-.068))*vec2(7.,5.);
    float ribs=max(0.,1.-dot(delta,delta));
    transformed.x+=clamp(skinP.x*13.,-1.,1.)*ribs*ribs*muscle;
    ${obj === fur ? `
    strandView=vec4(0.,0.,0.,bundle.w);
    if(tip>.5){
      float strand=length(fibre);
      float softness=smoothstep(.065,.26,skinP.y)*smoothstep(-.45,-.24,skinP.z);
      float tuft=sin(155.*skinP.z+71.*skinP.y+sin(103.*skinP.x));
      float soak=clamp(dampness*(1.+.18*tuft),0.,1.);
      float guard=max(0.,bundle.w);
      vec3 sway=drift-normal*dot(normal,drift)*.78;
      // The outer layer swings further. Compress the normal component
      // first, retaining the length of a soaked hair along the flank.
      vec3 offset=strand*softness*(.52+.48*smoothstep(.009,.04,strand))
        *(1.-.73*soak)*(1.+.18*tuft+.21*bundle.w)*sway;
      ${detailed ? `
      offset+=bundle.xyz*min(.016,strand*.61)*(.09+soak*(1.-.36*guard));
      offset.y-=strand*soak*.13*softness;
      ` : "offset+=bundle.xyz*min(.008,strand*.36)*(.13+.93*soak);"}
      offset-=soak*(.114*fibre+.67*max(0.,dot(fibre,normal))*normal);
      offset.x+=strand*softness*moisture.z*(.32+.11*guard);
      offset.y-=strand*softness*(seated*.24*(1.-.56*soak)+soak*(.19+.055*guard));
      offset+=normal*max(0.,.026*strand-dot(fibre+offset,normal));
      offset.y=max(offset.y,.001-position.y);
      transformed+=offset;
      strandView.xyz=mat3(modelViewMatrix)*mat3(skinMatrix)*(fibre+offset)/strand;
    }` : ""}
   `,
        );
      // Offsets and lighting normals were fitted after skinning. Apply
      // the same barycentric correction at both ends of each fibre.
      s.vertexShader=s.vertexShader.replace('#include <skinnormal_vertex>',`
        #include <skinnormal_vertex>
        objectNormal=mix(objectNormal,_sitnormal.xyz,seated*_sitnormal.w);
        ${tucked?"objectNormal=mix(objectNormal,_loafnormal.xyz,loaf*_loafnormal.w);":""}
      `).replace('#include <skinning_vertex>',`
        #include <skinning_vertex>
        transformed+=.1*seated*_sitoffset.xyz;
        ${tucked?"transformed+=.1*loaf*_loafoffset.xyz;":""}
        ${obj === fur ? "transformed.y=mix(transformed.y,max(transformed.y,.001),max(seated,loaf));" : ""}
      `);
      s.fragmentShader =
        (detailed ? "uniform sampler2D coatMap;\n" : "") +
        (obj === fur ? "varying float tip,edge; varying vec4 strandView;\n" : "") +
        "varying vec3 skinP;varying float dampness;uniform float variant;uniform vec3 lip; varying float jawHeight;\n" +
        s.fragmentShader
          .replace(
            "#include <color_fragment>",
            `
    #include <color_fragment>
    vec3 coat=diffuseColor.rgb;
    float lining=0.;
    if(lip.z>0. && skinP.z<-.475){
      float x=abs(skinP.x);
      float span=1.-smoothstep(.019,.032,x);
      float upper=.0038*(1.-smoothstep(0.,.012,x))-.0015+.002*smoothstep(.018,.03,x);
      float lower=lip.z*sqrt(max(0.,1.-pow(x/.029,2.)))*span;
      ${hinged ? `
      float open=clamp(lip.z/.029,0.,1.);
      float lateral=x/mix(.014,.022,open);
      float arc=sqrt(max(0.,1.-lateral*lateral));
      upper=.0035*exp(-pow(x/.007,2.))-.0036*exp(-pow(abs(x-.013)/.009,2.));
      lower=lip.z*arc*(.75+.21*arc);
      ` : ""}
      float inset=min(upper-jawHeight,jawHeight+lower);
      lining=smoothstep(0.,.002,inset)*smoothstep(.0006,.003,lower);
      ${obj === fur ? "diffuseColor.a*=1.-lining;" : ""}
    }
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
    ${detailed ? coatGrain : `
    float clumps=sin(skinP.x*174.+skinP.y*96.+sin(skinP.z*57.));
    float grain=sin(978.*skinP.x+453.*skinP.y+9.*clumps+84.*skinP.z);
    float scatter=sin(639.*skinP.z+327.*skinP.x+5.*sin(242.*skinP.y+clumps));
    grain+=.86*scatter+.55*sin(1062.*skinP.y+1340.*skinP.z+8.*scatter);
    // On short facial fur the long-coat turbulence reads as swirls.
    // Comb fine bands up the bridge and out across the cheek instead.
    float face=smoothstep(.31,.44,-skinP.z)*smoothstep(.34,.45,skinP.y);
    float flank=smoothstep(.023,.093,abs(skinP.x))*(1.-smoothstep(.505,.56,skinP.y));
    float fine=sin(2031.*skinP.x+264.*skinP.y+1.6*scatter);
    float sweep=sin(1837.*skinP.y+376.*abs(skinP.x)-302.*skinP.z+1.45*scatter);
    grain=mix(grain,mix(fine,sweep,flank),face);
    scatter*=1.-.84*face;
    float detail=1.-smoothstep(.001,.005,length(fwidth(skinP)));
    float ridges=sin(172.*skinP.z+81.*skinP.y+1.6*clumps+2.1*sin(88.*skinP.x));
    float soaked=clamp(dampness*(1.+.18*ridges+.09*clumps),0.,1.);
    float strands=1.+detail*(.071*grain+.046*scatter+.11*soaked*ridges);
    `}
    diffuseColor.rgb=coat*mix(vec3(1.),vec3(.46,.50,.55),soaked)*strands;
    ${obj === fur ? `
    float guard=max(0.,strandView.w);
    float down=max(0.,-strandView.w);
    float widthFade=smoothstep(.31,1.,abs(edge)/max(.025,1.-tip));
    float taper=1.-smoothstep(.14+.24*guard,1.,tip);
    diffuseColor.a*=(.84+.12*down-.09*guard)*(.08+.92*taper)
       *(1.-.63*widthFade)*(1.-.25*soaked*down);
    diffuseColor.rgb*=.89+.21*tip+.11*guard;
    ` : ""}
   `,
          )
          .replace(
            "#include <normal_fragment_begin>",
            `#include <normal_fragment_begin>
    ${obj === fur ? "normal*=faceDirection;" : ""}`,
          )
          .replace(
            "#include <lights_phong_fragment>",
            `#include <lights_phong_fragment>
             material.specularShininess=mix(12.,72.,soaked);
             material.specularColor*=mix(.48,2.1,soaked);`,
          )
          .replace(
            "#include <opaque_fragment>",
            `
    float rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);
    vec3 sheen=mix(vec3(.34,.4,.52),vec3(.94,.91,1.),smoothstep(.02,.44,lightness));
    float velvet=pow(1.-abs(dot(normalize(vViewPosition),normal)),1.6);
    float throat=smoothstep(.30,.39,-skinP.z)*(1.-smoothstep(.433,.49,-skinP.z))
      *(1.-smoothstep(.39,.495,skinP.y));
    outgoingLight+=sqrt(max(coat,vec3(0.)))*(velvet*.054+.054*throat)*(1.-.72*soaked);
    // Only illuminated edges scatter. Use the skinned strand tangent
    // for a broad dry halo and narrower wet glints along individual locks.
    vec3 Vcoat=normalize(vViewPosition);
    vec3 tint=mix(sqrt(max(coat,vec3(.0))),sheen,.21);
    outgoingLight+=reflectedLight.indirectDiffuse*rim*.19;
    ${obj === fur ? `
    vec3 Tcoat=strandView.xyz/max(.001,length(strandView.xyz));
    float veil=(.42+.58*tip)*(.86+.49*guard-.39*down);
    outgoingLight+=reflectedLight.directSpecular*soaked*(.37+.31*ridges);
    #if NUM_DIR_LIGHTS > 0
      vec3 Lcoat=directionalLights[0].direction;
      vec3 Hcoat=Lcoat+Vcoat;
      Hcoat/=max(.0001,length(Hcoat));
      float along=dot(Tcoat,Hcoat);
      float hairSpec=pow(max(0.,1.-along*along),mix(9.,42.,soaked));
      float through=pow(max(0.,-dot(Lcoat,Vcoat)),2.6);
      float lit=smoothstep(-.37,.59,dot(normal,Lcoat));
      vec3 sun=directionalLights[0].color;
      ${detailed ? `
      float facing=smoothstep(-.48,.18,dot(normal,Lcoat));
      vec3 transmitted=mix(tint,vec3(1.,.78,.49),
        .32*smoothstep(.02,.28,coat.r-coat.b));
      outgoingLight+=sun*transmitted*through*facing*(.018+1.08*rim)*veil*(1.-.72*soaked);
      ` : "outgoingLight+=sun*tint*through*(.035+.38*rim)*veil*(1.-.52*soaked);"}
      outgoingLight+=sun*hairSpec*lit*veil*(.012+.082*soaked)*(.83+.17*ridges);
    #endif
    ` : ""}
    if(lining>0.){
      float depth=clamp(-jawHeight/max(.001,lip.z),0.,1.);
      vec3 gum=mix(vec3(.008,.001,.002),vec3(.095,.016,.023),depth*depth);
      ${hinged ? `
      gum*=.5+.5*smoothstep(.0,.75,depth);
      gum+=vec3(.044,.009,.01)*smoothstep(.79,.98,depth);` : ""}
      outgoingLight=mix(outgoingLight,gum*(.5+.5*lining),lining);
    }
    #include <opaque_fragment>`,
          );
    };
  }
  return {
    wet, seated, loaf, muscle, shoulders, thighs, drift,
    paint(name) {
      variant.value = ["茶トラ", "黒", "ハチワレ", "白", "サバトラ"].indexOf(
        name,
      );
    },
  };
}
