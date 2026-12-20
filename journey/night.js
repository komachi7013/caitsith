import { city } from "../street/skyline.js";
import { extension } from "../street/housing-layout.js";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import railURL from "./Railcar.glb?url&inline";
import { underpass } from "../street/underpass.js";
const car = (await new GLTFLoader().loadAsync(railURL)).scene;
export function rail(scene) {
  const train = new T.Group();
  scene.add(train);
  car.updateMatrixWorld(true);
  car.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    m.onBeforeCompile = (shader) => {
      shader.vertexShader =
        "varying float trackZ;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          "#include <project_vertex>\n trackZ=(modelMatrix*instanceMatrix*vec4(transformed,1.)).z;",
        );
      shader.fragmentShader =
        "varying float trackZ;\n" +
        shader.fragmentShader.replace(
          "#include <clipping_planes_fragment>",
          "#include <clipping_planes_fragment>\n if(trackZ < -33.55 || trackZ > 7.35) discard;",
        );
    };
    const cars = new T.InstancedMesh(o.geometry, m, 2);
    for (let i = 0; i < 2; i++)
      cars.setMatrixAt(
        i,
        new T.Matrix4()
          .makeTranslation(0, 0, -i * 9.53)
          .multiply(o.matrixWorld),
      );
    train.add(cars);
  });
  return train;
}
export function evening(scene, solids) {
  const box = new T.Group();
  scene.add(box);
  const walls = [];
  const paper = new T.MeshStandardMaterial({ color: 0xb47e46, roughness: 1 });
  const cube = new T.BoxGeometry();
  function panel(x, y, z, w, h, d, mat = paper, angle = 0, solid = false) {
    const item = new T.Mesh(cube, mat);
    item.position.set(x, y, z);
    item.rotation.z = angle;
    item.scale.set(w, h, d);
    box.add(item);
    if (solid) {
      const b = {
        x,
        y,
        z,
        w,
        h,
        d,
        top: y + h / 2,
        disabled: true,
        cameraPass: true,
      };
      walls.push(b);
      solids.push(b);
    }
  }
  panel(0, 0.004, 7.45, 1.46, 0.01, 1.7);
  panel(0, 0.285, 8.27, 1.46, 0.57, 0.044, paper, 0, true);
  const tape = new T.MeshStandardMaterial({ color: 0x80552e });
  for (const s of [-1, 1]) {
    panel(s * 0.715, 0.28, 7.45, 0.037, 0.56, 1.67, paper, 0, true);
    panel(s * 0.88, 0.596, 7.45, 0.355, 0.024, 1.61, paper, s * 0.26);
    panel(s * 0.74, 0.29, 7.82, 0.024, 0.54, 0.15, tape);
    panel(s * 0.715, 0.568, 7.45, 0.036, 0.018, 1.67, tape);
  }
  box.position.z = 33 + extension;
  walls.forEach((w) => (w.z += 33 + extension));
  let active;
  return (state, sim, dt) => {
    const on = state >= 0;
    if (active !== on) {
      active = box.visible = on;
      for (const wall of walls) sim.enable(wall, on);
    }
  };
}
export function overCity({ scene, hit, halo, rng }) {
  const updateCity = city(scene, hit, halo);
  const updateRain = underpass(scene, hit, halo, rng);
  return (t, p) => {
    updateCity(t, p);
    updateRain(t, p);
  };
}
