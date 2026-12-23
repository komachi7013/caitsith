import { reusePlanar } from "../planar-reuse.js";
import { court, laneCenter, extension } from "./housing-layout.js";
import { mobile } from "../touch.js";
import { reflectionAtlas, reflectionMix, sampleSky } from "./radiance.js";
import { aggregate } from "./photo-maps.js";
import * as T from "three";
import { GLTFLoader } from "../model-loader.js";
import { Reflector } from "three/addons/objects/Reflector.js";
import streetURL from "./Tsukimi.glb?url";
import moistureURL from "./maps/basins.jpg?url&inline";

// A planar reflection is sampled through the Blender aggregate normal.
// A separate 6 x 20 m mask keeps the asphalt cracks and pool edges in place.
function pavement(scene, mat, basins) {
  const base = Reflector.ReflectorShader;
  const mirror = new Reflector(
    new T.PlaneGeometry(138, 138).translate(0, -10, 0),
    {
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
   uniform sampler2D roadData, aggregate, tarMap, basins;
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
    vec3 chips=texture2D(roadData,ground/1.6).rgb-.5;
    float basin=mask.r-.15*chips.b-.065*chips.g;
    float wet=smoothstep(.355,.735,basin);
    float grit=clamp(.51+chips.g*.86+chips.b*.25,.08,.93);
    rock*=1.+chips.r*(1.32-.91*wet);
    normal+=.17*vec2(chips.b,chips.r);
    float fissure=mask.b;
    normal+=.38*(texture2D(aggregate,tiles*.236).xy*2.-1.);
    vec2 bend=normal*mix(vec2(.025,.057),vec2(.00072,.00122),wet)*(.58+.92*grit);
    for(int i=0;i<5;i++){
      vec2 off=ground-trails[i].xy;
      bend+=.017*wet*off/(length(off)+.01)*ripple(off,clock-trails[i].z);
    }
    vec2 cell=floor(ground*1.35);
    float rnd=fract(sin(dot(cell,vec2(31.91,77.12)))*27315.);
    vec2 off=(fract(ground*1.35)-.5)*.741;
    bend+=.009*wet*off/(length(off)+.01)*ripple(off,mod(clock+rnd*7.,4.9));
    vec2 r=vUv.xy/vUv.w+bend;
    vec2 blur=mix(vec2(.0075,.022),vec2(.0005,.001),wet)*(.66+grit);
    vec3 reflected=.4*texture2D(tDiffuse,r).rgb;
    reflected+=.15*(texture2D(tDiffuse,r+blur).rgb+texture2D(tDiffuse,r-blur).rgb+
                 texture2D(tDiffuse,r+blur*vec2(1,-1)).rgb+texture2D(tDiffuse,r+blur*vec2(-1,1)).rgb);
    float slope=abs(cameraPosition.y)/max(.01,length(cameraPosition-vec3(ground.x,0.,-ground.y)));
    float fresnel=.02+.98*pow(1.-clamp(slope,0.,1.),5.);
    float grain=clamp(.78+normal.x*.46+normal.y*.34,.18,1.32);
    // A thin wet film also scatters light at angles away from the mirror peak.
    float film=pow(1.-clamp(slope,0.,1.),2.);
    float spec=mix(.053+.19*fresnel,.24+.24*film+.49*fresnel,wet);
    spec*=mix(1.11,.67,grit*(1.-wet));
    vec3 surface=rock*(.60-.29*wet)*vec3(.81,.92,1.13)*grain;
    vec3 color=surface+reflected*spec*(1.-.64*chips.g*(1.-wet))*mix(grain,1.,wet);
    color*=1.-.72*fissure;
    gl_FragColor=vec4(color,1.);
    `,
          ),
      },
    },
  );
  // The first-floor concrete slabs finish at y=0. Keep wet asphalt
  // below their top surface so the two materials never compete for depth.
  mirror.position.y = -0.004;
  mirror.rotation.x = -Math.PI / 2;
  mat.normalMap.anisotropy = 4;
  mat.map.anisotropy = 4;
  const trails = Array.from({ length: 5 }, () => new T.Vector3(0, 0, -20));
  Object.assign(mirror.material.uniforms, {
    roadData: { value: aggregate },
    aggregate: { value: mat.normalMap },
    tarMap: { value: mat.map },
    basins: { value: basins },
    trails: { value: trails },
    clock: { value: 0 },
  });
  const reflect = mirror.onBeforeRender;
  mirror.onBeforeRender = function (renderer, ...args) {
    if (!renderer.extensions.has("EXT_color_buffer_float"))
      mirror.getRenderTarget().texture.type = T.UnsignedByteType;
    reflect.call(this, renderer, ...args);
  };
  reusePlanar(mirror);
  scene.add(mirror);
  // Read the same mask once for wet paws. No GPU readback in the game loop.
  const image = basins.image;
  const cv = document.createElement("canvas");
  cv.width = image.width;
  cv.height = image.height;
  const ctx = cv.getContext("2d");
  ctx.drawImage(image, 0, 0);
  // Gameplay only tests the red channel against one fixed threshold.
  // The renderer still samples the original full-resolution texture.
  const {width, height} = cv;
  const pixels = ctx.getImageData(0, 0, width, height).data;
  const wetCells = new Uint8Array(Math.ceil(width * height / 8));
  for(let i=0;i<width*height;i++)
    if(pixels[4*i]>142) wetCells[i>>3] |= 1 << (i&7);
  cv.width = cv.height = 0;
  let index = 0;
  const puddleAt = (p) => {
    if (p.y > 0.14 || Math.abs(p.x) >= 4.8 || p.z < -10) return false;
    const col = Math.floor(
        T.MathUtils.euclideanModulo((p.x + 3) / 6, 1) * width,
      ),
      row = Math.floor(
        T.MathUtils.euclideanModulo((10 + p.z) / 20, 1) * height,
      );
    const i = col + row * width;
    return !!(wetCells[i>>3] & (1 << (i&7)));
  };
  scene.userData.puddleAt = puddleAt;
  scene.userData.ripple = (x,z) => {
    trails[index].set(x, -z, mirror.material.uniforms.clock.value);
    index = (index + 1) % trails.length;
  };
  return (time, p) => {
    mirror.material.uniforms.clock.value = time;
    return puddleAt(p);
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
    if (m.name === "Showcase glazing") {
      m.transparent = true;
      m.depthWrite = false;
      m.customProgramCacheKey = () => "vending-pane";
      m.onBeforeCompile = (shader) => {
        shader.uniforms.finishAtlas = reflectionAtlas;
        shader.uniforms.finishLight = reflectionMix;
        shader.fragmentShader = sampleSky + "\n" + shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `vec3 sight = normalize(vViewPosition);
           vec3 ray = inverseTransformDirection(reflect(-sight, normal),viewMatrix);
           float rim = pow(1.-clamp(dot(sight,normal),0.,1.),5.);
           outgoingLight = .09*outgoingLight+.75*finishRadiance(ray,.14);
           diffuseColor.a = .075+.40*rim;
           #include <opaque_fragment>`,
        );
      };
    }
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
      m.position.z += 33 + court;
      copies.push(m);
    }
  });
  extras.add(...copies);
  // Reuse the full-resolution laundry, kitchen, vending machines and fans.
  // Skip the end walls and roofs so the delivery lane stays continuous.
  const lane = new T.Group();
  lane.name = "DeliveryLane";
  lane.position.z = laneCenter;
  street.traverse((o) => {
    if (
      !o.isMesh ||
      !/^(East|West|Laundry|Coffee|Spring|Izakaya|Marquees|Condenser|Impeller|Drain|Service|Steel_?service_?racks)/.test(
        o.name,
      )
    )
      return;
    if (/^(Condenser|Impeller)/.test(o.name) && o.position.z < -3.35) return;
    // Fit the last reused facade between the next bay and the market gate.
    // Its unscaled end at world z=42.15 would seal both first counters.
    const endBay = /^(East|West)_03_/.test(o.name);
    function laneCopy() {
      const copy = o.clone();
      if (endBay) {
        const joint = -6.75;
        copy.scale.z = (joint - (31.86 + extension - laneCenter)) / 5.5;
        copy.position.z = joint * (1 - copy.scale.z);
      }
      return copy;
    }
    // The apartment's low parapet becomes a full service wall in this
    // lane. Reuse the concrete panels with their original Blender UVs.
    if (/^East_0[23]_Cast/.test(o.name)) {
      for (const level of [1, 2]) {
        const panel = laneCopy();
        panel.position.y += level * 2.42;
        lane.add(panel);
      }
    }
    const copy = laneCopy();
    // The original alley terminates in a shutter. Blender batches its
    // triangles with the shop signs, which still belong on this street.
    const racks = o.name.startsWith("Steel");
    if (o.name.startsWith("Marquees") || racks) {
      const {
        index,
        attributes: { position },
      } = o.geometry;
      const kept = [];
      for (let i = 0; i < (index?.count ?? position.count); i += 3) {
        const a = index ? index.getX(i) : i,
          b = index ? index.getX(i + 1) : i + 1,
          c = index ? index.getX(i + 2) : i + 2;
        if (
          Math.max(position.getZ(a), position.getZ(b), position.getZ(c)) >=
          (racks ? -3.51 : -8.2)
        )
          kept.push(a, b, c);
      }
      if (!kept.length) return;
      copy.geometry = o.geometry.clone();
      copy.geometry.setIndex(kept);
    }
    if (copy.name.startsWith("Impeller")) fans.push(copy);
    lane.add(copy);
  });
  extras.add(lane);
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
