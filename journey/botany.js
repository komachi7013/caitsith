import { airTime, slipstream, plantGLSL } from "../street/wind.js";
// CC0 models. The origins are the stems, not the catalogue's layout grid.
import * as T from "three";
import { GLTFLoader } from "../model-loader.js";
import fernURL from "./Ferns.glb?url";
import grassURL from "./Grasses.glb?url";
import flowerURL from "./Dandelions.glb?url";
import potURL from "./Houseplant.glb?url";
import { mobile } from "../touch.js";

const loader = new GLTFLoader();
const [ferns, grass, flowers, house] = await Promise.all(
  [fernURL, grassURL, flowerURL, potURL].map(
    async (url) => (await loader.loadAsync(url)).scene.children,
  ),
);
function foliage(parent, source, sites, flex = 0) {
  const mat = source.material.clone();
  mat.transparent = false;
  mat.side = T.DoubleSide;
  mat.alphaTest = 0.39;
  mat.map.anisotropy = 4;
  mat.metalness = 0;
  mat.normalScale?.multiplyScalar(0.65);
  mat.customProgramCacheKey = () => "leaf-transmission";
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms,{airTime,slipstream,leafFlex:{value:flex}});
    s.vertexShader = plantGLSL + "uniform float leafFlex;\n" +
      s.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      vec3 stem=(modelMatrix*instanceMatrix[3]).xyz;
      float tip=max(0.,position.y)*smoothstep(.0,.16,position.y);
      transformed+=localBend(bendPlant(stem,tip,tip*leafFlex,step(4.35,stem.y)));`);
    s.fragmentShader = s.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
     // Let the sunrise pass through leaf blades when seen against the sky.
     #if NUM_DIR_LIGHTS > 0
     float through=pow(max(0.,dot(-normalize(vViewPosition),directionalLights[0].direction)),3.);
     outgoingLight+=diffuseColor.rgb*directionalLights[0].color*(.025+.26*through);
     #endif
     #include <opaque_fragment>`,
    );
  };
  const mesh = new T.InstancedMesh(source.geometry, mat, sites.length);
  mesh.name = "Botany_" + source.name;
  mesh.receiveShadow = true;
  const o = new T.Object3D();
  sites.forEach(([x, y, z, scale, angle], i) => {
    o.position.set(x, y, z);
    o.scale.setScalar(scale);
    o.rotation.y = angle;
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    mesh.setColorAt(
      i,
      new T.Color().setRGB(
        0.91 + 0.09 * Math.sin(i * 13),
        0.93 + 0.065 * Math.cos(i * 7),
        0.84 + 0.11 * Math.cos(i * 17),
      ),
    );
  });
  parent.add(mesh);
}

export function indoorPots(parent) {
  foliage(parent, house[0], [
    [6.274, 4.15, -3.477, 0.31, -0.2],
    [7.237, 3.588, -7.4, 0.43, 2.18],
    [4.782, 2.992, -3.813, 0.41, -0.46],
  ]);
}
export function balconyPots(parent) {
  foliage(
    parent,
    house[0],
    [
      [2.58, 2.751, -4.14, 0.53, 1.34],
      [2.58, 2.751, -3.82, 0.46, -1.18],
    ],
    0.048,
  );
}
export function streetPlants(blocks, roofs) {
  // Recessed edges and curb seams, outside the run and landing corridors.
  // ServiceCourt's raised kerb is 84 mm high. Root tufts in the
  // expansion joints and keep the taller grass clear of the meter pipes.
  const kerb = [-1,1].flatMap(s =>
    [65.51,68.51,71.51,73.51].map((z,i) =>
      [s * 2.09, .079, z, .66 + i*.064, i*2.4+s]));
  foliage(blocks.get("Court"), grass[1], kerb, .17);
  foliage(blocks.get("Court"), grass[0],
    kerb.map(([x,y,z,size,a])=>[x*.964,y,z+.001,size*1.24,a+1.3]),.12);
  foliage(
    blocks.get("Arcade"),
    ferns[1],
    [-1, 1].flatMap((s) =>
      [32.25, 26.75].map((z) => [s * 3.74, 0.468, z + 1.56, 0.59, z]),
    ),
    0.055,
  );
  roofs.forEach(({ x, y, front, edge, w }, i) => {
    const points = [];
    for (const side of [-1, 1])
      for (let j = 0; j < 4; j++)
        points.push([
          x + side * (w / 2 - 0.32),
          y - 0.003,
          edge + (front - edge) * (0.21 + 0.056 * j),
          0.38 + 0.12 * ((i + j) % 3),
          j * 1.3,
        ]);
    foliage(blocks.get("Roof" + i), grass[0], points, 0.24);
  });
  foliage(
    blocks.get("FreightLane"),
    ferns[0],
    [
      [-1.98, 0, -6.17, 0.71, 1.44],
      [1.92, 0, -9.36, 0.64, 1.7],
      [-1.91, 0, -11.7, 0.85, 0.1],
    ],
    0.08,
  );
}
export function riverbank(parent, height) {
  // Seed independently of the story RNG. Use individual meshes in the
  // foreground and retain the cheaper grass field beyond the path.
  let seed = 2456;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [species, count] of [
    [ferns, 42],
    [flowers, 13],
    [grass, 82],
  ]) {
    for (const part of species) {
      const points = [];
      for (let i = 0; i < (mobile ? Math.ceil(count * 0.52) : count); i++) {
        const z = -36.8 - rand() * (species === ferns ? 9.1 : 21.3);
        const margin =
          0.72 + 0.24 * Math.sin(z * 0.71) + 0.15 * Math.cos(z * 1.86);
        const x =
          (i % 2 ? -1 : 1) *
          (margin + 0.37 + rand() * (species === ferns ? 1.81 : 0.88));
        const scale = (0.75 + 0.52 * rand()) * (species === flowers ? 1.61 : 1);
        points.push([x, Math.max(0,height(x,z)) - .003, z, scale, rand() * Math.PI * 2]);
      }
      if (species === flowers && part === flowers[0]) {
        for (const [x, z] of [
          [1.19, -39.04],
          [1.05, -39.31],
          [-1.21, -42.51],
          [1.08, -54.06],
          [1.32, -54.25],
          [-1.39, -55.47],
        ])
          points.push([
            x,
            Math.max(0,height(x,z)) - .002,
            z,
            1.48 + rand() * 0.34,
            rand() * Math.PI * 2,
          ]);
      }
      foliage(parent, part, points, 0.18);
    }
  }
}
