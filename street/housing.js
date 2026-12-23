import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { applyWind } from "./wind.js";
import { distantCity } from "./skyline.js";
import * as T from "three";
import { GLTFLoader } from "../model-loader.js";
import url from "./Asanagi.glb?url";
import { annex } from "./annex.js";
import { stairs } from "./housing-layout.js";
export let loadHousing;
export let setPorchView = () => {};
export async function residential(
  scene,
  solids,
  demoObjects,
  demoBodies,
  extras,
  glow,
) {
  const block = new T.Group();
  block.name = "Asanagi";
  scene.add(block, extras);
  const lane = extras.getObjectByName("DeliveryLane");
  const city = distantCity(block);
  const rails = [],
    partition = [];
  loadHousing = async (finish) => {
    const { scene: facade } = await new GLTFLoader().loadAsync(url);
    facade.traverse(configure);
    // These Blender primitives share facade space (including shader UVs).
    // Keep movable laundry, camera cutaways and sorted glass independent.
    const batches = new Map();
    const identity = new T.Matrix4();
    for (const part of facade.children) {
      if (!part.isMesh || part.children.length || part.material.transparent ||
          !part.matrix.equals(identity) || /^(Drying|Partition|FacadeRails)_/.test(part.name)) continue;
      const key = part.material;
      if (!batches.has(key)) batches.set(key, []);
      batches.get(key).push(part);
    }
    for (const parts of batches.values()) {
      if (parts.length < 2) continue;
      const merged = mergeGeometries(parts.map(o => o.geometry));
      if (!merged) continue;
      parts[0].geometry = merged;
      for (const part of parts.slice(1)) part.removeFromParent();
    }
    finish(facade);
    block.add(facade);
    return facade;
  };
  function configure(o) {
    if (!o.isMesh) return;
    let m = o.material;
    if (o.name.startsWith("FacadeRails_")) rails.push(o);
    if (o.name.startsWith("Partition_")) partition.push(o);
    if (m.name.startsWith("Leaf") || m.name.startsWith("Linen"))
      m.side = T.DoubleSide;
    if (m.name === "ThinGlass") {
      m.transparent = true;
      m.opacity = 0.13;
      m.depthWrite = false;
      m.side = T.FrontSide;
    }
    if (m.map) m.map.anisotropy = 4;
    if (["Stucco", "Cedar", "Glazed ceramic", "Ivory paint"].includes(m.name)) {
      m.onBeforeCompile = (shader) => {
        shader.vertexShader =
          "varying vec3 facade;\n" +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\nfacade=position;",
          );
        shader.fragmentShader =
          "varying vec3 facade;\n" +
          shader.fragmentShader.replace(
            "#include <color_fragment>",
            `
     #include <color_fragment>
     float base=1.-smoothstep(.0,.68,facade.y);
     float streak=texture2D(map,vec2(dot(facade.xz,vec2(1.34)),facade.y*.087)).r;
     diffuseColor.rgb*=clamp(.86+.32*streak-.41*base,.32,1.08);
    `,
          );
      };
    }

    if (o.name.startsWith("Drying_")) {
      o.material = m = m.clone();
      applyWind(m, "laundry");
    }
  }
  setPorchView = (eye, p) => {
    // Keep the foreground railing from masking the cat when inspecting windows.
    const cut = p.y > 2.39 && p.x > 1.29 && p.z < 6.94 && eye.x < 1.31;
    for (const mesh of rails) mesh.visible = !cut;
    for (const mesh of partition)
      mesh.visible = !(p.y > 2.39 && p.z < -3.1 && eye.z > -3.1);
  };
  const fixtures = [];
  const hit = (x, z, w, d, top, bottom = 0, props = {}) => {
    const item = {
      x,
      z,
      w,
      d,
      y: (top + bottom) / 2,
      h: top - bottom,
      top,
      disabled: true,
      ...props,
    };
    solids.push(item);
    fixtures.push(item);
  };
  annex(block, hit);
  // Courtyard perimeter, low garden walls, and the end of the apartment wing.
  hit(-3.38, 7.72, 0.82, 33.2, 8);
  hit(3.38, 17.67, 0.79, 13.52, 8);
  hit(4.49, 11.55, 1.95, 0.46, 0.64);
  hit(4.81, 9.07, 3.52, 4.19, 5);
  hit(5.3, -0.58, 4.63, 15.18, 2.5);
  hit(5.3, 1.9, 4.63, 10.08, 5.4, 2.5);
  for (const s of [-1, 1]) hit(s * 3.02, 23.94, 1.42, 0.2, 7);
  for (const z of [-6, 6.1, 18.2]) hit(-2.53, z, 0.275, 0.275, 9);
  for (const [s, centres] of [
    [-1, [-5.5, 0.95, 7.4, 13.85, 20.3]],
    [1, [14.22, 20.67]],
  ]) {
    for (const [j, z] of centres.entries()) {
      hit(s * 2.78, z - 0.65, 0.43, 0.51, 1.02);
      if (j % 2) hit(s * 2.68, z + 1.49, 0.46, 1.78, 1.17);
    }
  }
  hit(2.095, -0.62, 1.71, 15.05, 2.5, 2.34, { landing: true });
  hit(1.29, -0.54, 0.098, 14.95, 4.12, 2.5, { cameraPass: true });
  hit(1.58, -0.33, 0.48, 1.92, 3.16, 2.5);
  hit(1.563, -3.67, 0.26, 0.39, 2.88, 2.5);
  // Keep the player on the public walkway at all closed windows.
  for (const z of [4.4, -0.6]) hit(2.87, z + 1.4, 0.22, 1.12, 4.64, 2.51);
  hit(1.94, -0.61, 1.42, 14.88, 2.34, 0, { landing: true });
  for (const x of [1.293, 2.896])
    hit(x, 9.342, 0.094, 4.965, 4.13, 0, { cameraPass: true });
  for (let i = 0; i < stairs.count; i++)
    hit(
      stairs.x,
      stairs.foot - (i + 0.5) * stairs.run,
      1.64,
      stairs.run,
      (i + 1) * stairs.rise,
      0,
      { tread: true, cameraPass: true },
    );
  hit(2.1, -3.101, 1.64, 0.099, 3.098, 2.5, {
    divider: true,
    cameraPass: true,
  });
  // Stop a sideways jump over the last end of the walkway.
  hit(2.12, -8.42, 1.65, 0.07, 3.08, 2.5);
  const tv = new T.PointLight(0x80bfff, 1, 4);
  tv.position.set(3.71, 1.42, -1.72);
  block.add(tv);
  for (const [x, y, z, c, p, r] of [
    [2.21, 4.02, 7.19, 0xffcb85, 7, 6],
    [2.31, 4.32, 0.43, 0x8ecfff, 4, 5],
    [2.31, 4.83, -5.37, 0xffc589, 3, 4],
    [3.22, 3.09, 11.49, 0xffab50, 8, 5],
  ]) {
    const l = new T.PointLight(c, p, r);
    l.position.set(x, y, z);
    block.add(l);
  }
  for (const z of [-6, 6.1, 18.2]) {
    const lamp = new T.SpotLight(0xbbd9ff, 23, 7, 1.05, 0.7);
    lamp.position.set(-1.39, 3.89, z);
    lamp.target.position.set(-0.94, 0.01, z);
    block.add(lamp, lamp.target, glow(-1.39, 3.886, z, 0xc4e0ff, 1.53, 0.44));
  }
  for (const z of [4.4, -0.6, -5.6]) {
    block.add(glow(2.65, 2.24, z + 1.42, 0xffb266, 1.27, 0.32));
  }
  const light = new T.HemisphereLight(0xa0b8ff, 0xffad86, 0.29);
  block.add(light);
  const lamps = block.children
    .filter((o) => o.isLight && o !== tv)
    .map((o) => [o, o.intensity]);
  // Keep the light count stable when geometry enters the view. Three.js
  // specializes the shaders of every lit material for each light count.
  const lighting = new T.Group();
  scene.add(lighting);
  // Both maps have seven local point lights. Leave the spot and sky
  // slots present but dark in demo mode so switching modes reuses programs.
  lighting.add(tv);
  for (const [lamp] of lamps) (lamp.isPointLight ? lighting : scene).add(lamp);
  let open;
  return (enabled, sim, p, time = 0) => {
    if (open !== enabled) {
      open = enabled;
      lighting.visible = open;
      for (const o of demoObjects) o.visible = !open;
      for (const o of demoBodies) sim.enable(o, !open);
      for (const o of fixtures) sim.enable(o, open);
    }
    const weight =
      Number(open) * (1 - T.MathUtils.smoothstep(p.z, 34, 46)) *
      (1 -
        T.MathUtils.smoothstep(p.y, 3.6, 4.38) *
          T.MathUtils.smoothstep(-p.z, 7, 8.8));
    for (const [lamp, base] of lamps) lamp.intensity = base * weight;
    tv.intensity =
      1.21 + 0.32 * Math.sin(time * 4.6) + 0.14 * Math.cos(time * 13.1);
    tv.intensity *= weight;
    extras.visible = open;
    lane.visible = p.z > 18;
    block.visible = open && p.z < 46;
    city.visible = p.z < 22;
  };
}
