import { extension } from "./housing-layout.js";
import { mobile } from "../touch.js";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { Reflector } from "three/addons/objects/Reflector.js";
import streetURL from "./Tsukimi.glb?url";
import moistureURL from "./maps/basins.jpg?url&inline";

// A planar reflection is sampled through the Blender aggregate normal.
// A separate 6 x 20 m mask keeps the asphalt cracks and pool edges in place.
function pavement(scene, mat, basins) {
  const base = Reflector.ReflectorShader;
  const mirror = new Reflector(new T.PlaneGeometry(138, 138), {
    textureWidth: mobile ? 512 : 1024,
    textureHeight: mobile ? 320 : 640,
    multisample: 0,
    clipBias: 0.0002,
    shader: {
      ...base,
      vertexShader: base.vertexShader
        .replace("void main", "varying vec2 ground; void main")
        .replace("vUv =", "ground=position.xy;vUv ="),
      fragmentShader: base.fragmentShader
        .replace(
          "void main",
          `
   varying vec2 ground;
   uniform sampler2D aggregate, tarMap, basins;
   uniform float clock;
   uniform vec3 trails[5];
   float ripple(vec2 offset,float age){
     float radius=length(offset);
     float d=radius-age*.34;
     return sin(d*137.)*exp(-abs(d)*38.)*max(0.,1.-age*1.45);
   }
   void main`,
        )
        .replace(
          /vec4 base = texture2DProj[^;]+;\s*gl_FragColor[^;]+;/,
          `
    vec2 st=(ground+vec2(3.,10.))/vec2(6.,20.);
    vec2 tiles=st*vec2(2.45,8.17);
    vec3 rock=texture2D(tarMap,tiles).rgb;
    vec2 normal=texture2D(aggregate,tiles).xy*2.-1.;
    vec3 mask=texture2D(basins,st).rgb;
    float wet=smoothstep(.34,.72,mask.r);
    float fissure=mask.b;
    normal+=.38*(texture2D(aggregate,tiles*.236).xy*2.-1.);
    vec2 bend=normal*mix(vec2(.025,.057),vec2(.00072,.00122),wet);
    for(int i=0;i<5;i++){
      vec2 off=ground-trails[i].xy;
      bend+=.017*wet*off/(length(off)+.01)*ripple(off,clock-trails[i].z);
    }
    vec2 cell=floor(ground*1.35);
    float rnd=fract(sin(dot(cell,vec2(31.91,77.12)))*27315.);
    vec2 off=(fract(ground*1.35)-.5)*.741;
    bend+=.009*wet*off/(length(off)+.01)*ripple(off,mod(clock+rnd*7.,4.9));
    vec2 r=vUv.xy/vUv.w+bend;
    vec2 blur=mix(vec2(.006,.018),vec2(.0005,.0008),wet);
    vec3 reflected=.4*texture2D(tDiffuse,r).rgb;
    reflected+=.15*(texture2D(tDiffuse,r+blur).rgb+texture2D(tDiffuse,r-blur).rgb+
                 texture2D(tDiffuse,r+blur*vec2(1,-1)).rgb+texture2D(tDiffuse,r+blur*vec2(-1,1)).rgb);
    float slope=abs(cameraPosition.y)/max(.01,length(cameraPosition-vec3(ground.x,0.,-ground.y)));
    float fresnel=pow(1.-clamp(slope,0.,1.),3.);
    float grain=clamp(.78+normal.x*.46+normal.y*.34,.18,1.32);
    float spec=mix(.098+.19*fresnel,.265+.65*fresnel,wet);
    vec3 surface=rock*(.58-.34*wet)*vec3(.71,.88,1.27)*grain;
    vec3 color=surface+reflected*spec*mix(grain,1.,wet);
    color*=1.-.72*fissure;
    gl_FragColor=vec4(color,1.);
    `,
        ),
    },
  });
  mirror.rotation.x = -Math.PI / 2;
  mat.normalMap.anisotropy = 4;
  mat.map.anisotropy = 4;
  const trails = Array.from({ length: 5 }, () => new T.Vector3(0, 0, -20));
  Object.assign(mirror.material.uniforms, {
    aggregate: { value: mat.normalMap },
    tarMap: { value: mat.map },
    basins: { value: basins },
    trails: { value: trails },
    clock: { value: 0 },
  });
  scene.add(mirror);
  // Read the same mask once for wet paws. No GPU readback in the game loop.
  const image = basins.image;
  const cv = document.createElement("canvas");
  cv.width = image.width;
  cv.height = image.height;
  const ctx = cv.getContext("2d");
  ctx.drawImage(image, 0, 0);
  const pixels = ctx.getImageData(0, 0, cv.width, cv.height).data;
  let index = 0,
    last = -1;
  return (time, p, speed) => {
    mirror.material.uniforms.clock.value = time;
    if (p.y > 0.14 || Math.abs(p.x) >= 4.8 || p.z < -10) return false;
    const col = Math.floor(
        T.MathUtils.euclideanModulo((p.x + 3) / 6, 1) * cv.width,
      ),
      row = Math.floor(
        T.MathUtils.euclideanModulo((10 + p.z) / 20, 1) * cv.height,
      );
    const water = pixels[4 * (col + row * cv.width)] > 142;
    if (water && time - last > 0.18 && speed > 0.1) {
      trails[index].set(p.x + ((index % 2) - 0.5) * 0.14, -p.z, time);
      index = (index + 1) % trails.length;
      last = time;
    }
    return water;
  };
}

function weathering(m) {
  // The normal maps provide short-range detail. World space adds soot below
  // ledges, oxidised edges and a darker damp zone above the pavement.
  const machine = m.name === "Service enamel";
  m.customProgramCacheKey = () => (machine ? "enamel" : "masonry");
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      "varying vec3 masonry;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>\n #ifdef USE_INSTANCING
 masonry=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
 #else
 masonry=(modelMatrix*vec4(position,1.)).xyz;
 #endif\n`,
      );
    s.fragmentShader =
      "varying vec3 masonry;\n" +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        `
    #include <color_fragment>
    float damp=1.-smoothstep(.0,.92,masonry.y);
    float grime=texture2D(map,vec2((masonry.x+masonry.z)*1.63,masonry.y*.073)).r;
    diffuseColor.rgb*=mix(.48,1.,smoothstep(0.,.58,masonry.y));
    diffuseColor.rgb*=clamp(.80+grime*.37-damp*.09,.4,1.13);
    ${machine ? "diffuseColor.rgb*=1.-.22*pow(1.-fract((masonry.y+.01)/.62),4.);" : ""}
  `,
      );
  };
}
export async function loadDistrict(scene, fans, glow, extras) {
  const [{ scene: street }, wet] = await Promise.all([
    new GLTFLoader().loadAsync(streetURL),
    new T.TextureLoader().loadAsync(moistureURL),
  ]);
  let ground;
  const seen = new Set();
  street.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    if (m.name === "Rain pavement") {
      ground = o;
      return;
    }
    if (o.name.startsWith("Impeller")) fans.push(o);
    if (seen.has(m)) return;
    seen.add(m);
    if (m.map) m.map.anisotropy = 4;
    if (
      [
        "Cast concrete",
        "Porcelain tile",
        "Service enamel",
        "Charred cedar",
      ].includes(m.name)
    )
      weathering(m);
    if (m.name === "Electric signs") m.emissiveIntensity = 2.1;
    if (m.name === "Vending diffuser") m.emissiveIntensity = 1.1;
  });
  ground.removeFromParent();
  wet.wrapS = wet.wrapT = T.RepeatWrapping;
  const copies = [];
  street.traverse((o) => {
    if (o.isMesh && o.name.startsWith("Coffee_")) {
      const m = o.clone();
      m.position.x += 0.78;
      m.position.z += 33 + extension;
      copies.push(m);
    }
  });
  extras.add(...copies);
  street.traverse((o) => {
    if (!o.isMesh || o.position.z > -5.35) return;
    if (o.name.startsWith("Condenser") || o.name.startsWith("Impeller")) {
      const m = o.clone();
      extras.add(m);
      if (m.name.startsWith("Impeller")) fans.push(m);
    }
  });
  // Linked copies in Blender share geometry in the GLB. Batch stationary
  // copies only; moving rotors keep independent pivots.
  const shared = new Map();
  street.traverse((o) => {
    if (!o.isMesh || o.name.startsWith("Impeller") || o.material.transparent)
      return;
    if (!shared.has(o.geometry)) shared.set(o.geometry, []);
    shared.get(o.geometry).push(o);
  });
  for (const [geometry, copies] of shared) {
    if (copies.length < 2) continue;
    const instances = new T.InstancedMesh(
      geometry,
      copies[0].material,
      copies.length,
    );
    copies.forEach((mesh, i) => {
      mesh.updateMatrixWorld(true);
      instances.setMatrixAt(i, mesh.matrixWorld);
      mesh.removeFromParent();
    });
    street.add(instances);
  }
  scene.add(street);
  for (const [x, y, z, c, s, a] of [
    [-1.91, 4.05, 1.52, 0xff1d44, 3.55, 0.52],
    [-2.1, 4.75, -4.85, 0x20a9ff, 4, 0.57],
    [2.15, 3.75, 6.16, 0x16ccff, 2.7, 0.41],
    [2.48, 2.82, 5.51, 0xff2070, 2.8, 0.32],
    [-2.06, 1.31, 5.11, 0x62cfff, 3, 0.21],
    [-1.96, 1.98, -6.9, 0xff4b13, 2.8, 0.52],
    [0, 3.46, -8.26, 0x25bbff, 4.4, 0.5],
    [-0.9, 6.05, -10.81, 0xff1a73, 4, 0.55],
  ])
    glow(x, y, z, c, s, a);
  return pavement(scene, ground.material, wet);
}
