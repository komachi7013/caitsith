import { reflectionAtlas, reflectionMix, sampleSky } from "./radiance.js";
import { photoFinish } from "./photo-maps.js";
import * as T from "three";
import { mobile } from "../touch.js";

// A seamless shared detail tile. R = worn finish, G = alternating warp/weft,
// B = brushed grain. The mip chain averages all three channels to neutral.
function makeGrain() {
  const size = 256,
    data = new Uint8Array(size * size * 4);
  let seed = 761;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296 - 0.5;
  const coarse = Float32Array.from({ length: 1024 }, rand);
  const sample = (x, y) => coarse[(x % 32) + (y % 32) * 32];
  for (let y = 0; y < size; y++) {
    const scratch = rand();
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const u = x >> 3,
        v = y >> 3,
        a = (x % 8) / 8,
        b = (y % 8) / 8;
      const stain =
        (1 - b) * ((1 - a) * sample(u, v) + a * sample(u + 1, v)) +
        b * ((1 - a) * sample(u, v + 1) + a * sample(u + 1, v + 1));
      const thread = ((x >> 2) + (y >> 2)) % 2 ? x : y;
      data[i] = 128 + 128 * stain + 116 * rand();
      data[i + 1] =
        128 + 84 * Math.sin(((thread + 0.5) * Math.PI) / 2) + 54 * rand();
      data[i + 2] = 128 + 160 * scratch + 85 * rand();
      data[i + 3] = 255;
    }
  }
  const t = new T.DataTexture(data, size, size);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
function finish(m) {
  if (
    !m.isMeshStandardMaterial ||
    !m.name ||
    m.transparent ||
    (m.emissiveIntensity > 0 && m.emissive.getHex() !== 0)
  )
    return;
  if (
    /^(linen( \d+)?|.* linen|loom|kilim|welting|washi|rice paper|shoji)$/i.test(
      m.name,
    )
  )
    return "woven";
  if (
    /steel|aluminium|extruded edging|bogies|enamel|copper|zinc|gunmetal|chrome|brass|iron|galvanized|anodised|oxide|aged teal/i.test(
      m.name,
    )
  )
    return "metal";
  if (/glazing|\bglass|pane$|bottle|glazed ceramic|porcelain|celadon|lacquer/i.test(m.name))
    return "glaze";
  if (
    /concrete|timber|cedar|pine|oak|walnut|stucco|plaster|tile|abutment|membrane|bark|trail|slate|limewash|bitumen|clay|ivory paint/i.test(
      m.name,
    )
  )
    return "matte";
}

// Wrap, rather than replace, the district's own rain, wind and weathering hooks.
// Coordinates follow the object so moving doors don't slide through their grain.
export function surfaceFinish(renderer) {
  const grain = makeGrain(),
    seen = new Set();
  const limit = Math.min(
    mobile ? 4 : 8,
    renderer.capabilities.getMaxAnisotropy(),
  );
  const visit = (o) => {
    if (!o.isMesh) return;
    const m = o.material;
    if (seen.has(m)) return;
    seen.add(m);
    const photo =
      m.isMeshStandardMaterial && !m.transparent && photoFinish(m.name);
    if (o.isSkinnedMesh && !photo) return;
    const kind = photo ? "photo" : finish(m);
    if (!kind) return;
    // Grain and optical behaviour are independent. Oxidation maps used to
    // remove all sky reflection from the steel beneath them.
    const optical = photo ? finish(m) : kind;
    const reflective = optical === "metal" || optical === "glaze" ||
      (photo && /oak|walnut|timber|cedar/i.test(m.name)) ||
      /porcelain|platform tile|indigo tiles|membrane|bitumen/i.test(m.name);
    for (const map of [m.map, m.normalMap, m.roughnessMap]) {
      if (map && map.generateMipmaps) map.anisotropy = limit;
    }
    const previous = m.onBeforeCompile,
      key = m.customProgramCacheKey();
    m.customProgramCacheKey = () => key + ":finish:" + kind + (reflective ? ":probe" : "");
    m.onBeforeCompile = function (shader, renderer) {
      previous.call(this, shader, renderer);
      shader.uniforms.surfaceGrain = { value: photo ? photo[0] : grain };
      if (reflective) {
        shader.uniforms.finishAtlas = reflectionAtlas;
        shader.uniforms.finishLight = reflectionMix;
      }
      if (photo)
        shader.uniforms.surfaceParams = {
          value: new T.Vector4(...photo.slice(1)),
        };
      shader.vertexShader =
        "varying vec3 finishPoint;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\n finishPoint=position;",
        );
      shader.fragmentShader =
        `#define FINISH_${kind}
      ${reflective ? "#define FINISH_PROBE\n" + sampleSky : ""}
      varying vec3 finishPoint;
      uniform sampler2D surfaceGrain;
      uniform vec4 surfaceParams;
      ` +
        shader.fragmentShader
          .replace(
            "#include <roughnessmap_fragment>",
            `#include <roughnessmap_fragment>
        #ifdef FINISH_photo
          // Project onto the dominant plane in bind space, including moving sleeves.
          vec3 axis = abs(cross(dFdx(finishPoint),dFdy(finishPoint)));
          vec2 uvFinish = axis.y>max(axis.x,axis.z) ? finishPoint.xz :
            (axis.z>axis.x ? finishPoint.xy : finishPoint.zy);
          vec3 detail = texture2D(surfaceGrain,uvFinish/surfaceParams.x).rgb-.5;
          diffuseColor.rgb *= 1.+detail.r*surfaceParams.y;
          roughnessFactor=clamp(roughnessFactor+detail.g*surfaceParams.z,.13,1.);
          float relief=detail.b*surfaceParams.w;
          // A second scale breaks up the repeating grain without adding a map.
          vec3 broad=texture2D(surfaceGrain,uvFinish.yx/(surfaceParams.x*4.73)+.37).rgb-.5;
          diffuseColor.rgb*=1.+broad.r*surfaceParams.y*.43;
          roughnessFactor=clamp(roughnessFactor+broad.g*surfaceParams.z*.56,.12,1.);
        #else
        vec2 grainUV = vec2(finishPoint.x+.71*finishPoint.z,finishPoint.y-.63*finishPoint.z);
        vec3 grainSample = texture2D(surfaceGrain,grainUV*2.4).rgb-.5;
        #ifdef FINISH_woven
          float relief = grainSample.g;
          diffuseColor.rgb *= 1.+.57*relief;
          roughnessFactor = clamp(roughnessFactor+.19*relief,.58,1.);
        #elif defined(FINISH_metal)
          float relief = mix(grainSample.r,grainSample.b,.55);
          diffuseColor.rgb *= 1.+.24*relief;
          roughnessFactor = clamp(roughnessFactor+.29*relief,.13,.91);
        #elif defined(FINISH_glaze)
          float relief = grainSample.r*.24;
          roughnessFactor = clamp(roughnessFactor*.84+.24*relief,.09,.78);
        #else
          float relief = grainSample.r;
          diffuseColor.rgb *= 1.+.39*relief;
          roughnessFactor=clamp(roughnessFactor+.27*relief,.32,1.);
        #endif
        relief*=.00048;
        #endif
        `,
          )
          .replace(
            "#include <normal_fragment_maps>",
            `#include <normal_fragment_maps>
        // Perturb in the tangent plane using height slopes measured in metres.
        vec3 px=dFdx(-vViewPosition), py=dFdy(-vViewPosition);
        vec3 tx=cross(py,normal), ty=cross(normal,px);
        float area=dot(px,tx);
        vec3 slope=(tx*dFdx(relief)+ty*dFdy(relief))*sign(area)/max(abs(area),1.e-8);
        normal=normalize(normal-clamp(slope,vec3(-.16),vec3(.16)));
        `,
          )
          .replace(
            "#include <lights_fragment_maps>",
            `#include <lights_fragment_maps>
        #ifdef FINISH_PROBE
          vec3 rayFinish=reflect(-geometryViewDir,geometryNormal);
          vec3 worldRay=inverseTransformDirection(rayFinish,viewMatrix);
          float gloss=1.-material.roughness;
          // Very rough lobe approximates diffuse sky bounce on shaded faces.
          vec3 worldNormal=inverseTransformDirection(geometryNormal,viewMatrix);
          iblIrradiance+=.46*finishRadiance(worldNormal,.76);
          radiance+=finishRadiance(worldRay,material.roughness)*(.54+1.48*gloss);
          #if NUM_HEMI_LIGHTS > 0
            float elevation=dot(rayFinish,hemisphereLights[0].direction);
            radiance+=mix(hemisphereLights[0].groundColor,hemisphereLights[0].skyColor,
              smoothstep(-.36,.38,elevation))*(.065+.13*gloss);
          #endif
        #endif
        `,
          );
    };
  };
  return (scene) => scene.traverse(visit);
}
