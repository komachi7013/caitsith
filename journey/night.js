import { city } from "../street/skyline.js";
import { court } from "../street/housing-layout.js";
import * as T from "three";
import { GLTFLoader } from "../model-loader.js";
import railURL from "./Railcar.glb?url";

import { underpass } from "../street/underpass.js";

export function rail(scene) {
  const train = new T.Group();
  train.name = "FirstLightExpress";
  scene.add(train);
  const shell = new T.Group();
  shell.name = "SprungBody";
  train.add(shell);
  const wheels = new Map();
  const axle = new T.Matrix4(),
    spin = new T.Matrix4();
  // Blender links the four wheelsets to one set of local geometries.
  // All eight axle transforms are shared across rim, hub and shaft.
  const pivots = [];
  train.load = async (finish) => {
    const car = (await new GLTFLoader().loadAsync(railURL)).scene;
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
      const rotating = o.name.startsWith("Axle_");
      if (rotating && wheels.has(o.geometry)) return;
      const cars = new T.InstancedMesh(o.geometry, m, rotating ? 8 : 2);
      cars.name = o.name;
      if (rotating) {
        if (!pivots.length) {
          for (const part of car.children.filter(
            (child) => child.geometry === o.geometry,
          ))
            for (let i = 0; i < 2; i++)
              pivots.push(
                new T.Matrix4()
                  .makeTranslation(0, 0, -i * 9.53)
                  .multiply(part.matrixWorld),
              );
          if (pivots.length !== 8) throw Error("Missing wheelset pivots");
        }
        cars.instanceMatrix.setUsage(T.DynamicDrawUsage);
        wheels.set(o.geometry, cars);
      } else {
        for (let i = 0; i < 2; i++)
          cars.setMatrixAt(
            i,
            new T.Matrix4()
              .makeTranslation(0, 0, -i * 9.53)
              .multiply(o.matrixWorld),
          );
      }
      (rotating || o.name.startsWith("Suspension_") ? train : shell).add(cars);
    });
    finish(train);
    lastZ = undefined;
    travel(train.position.z, 0);
  };
  let lastZ;
  function travel(z, speed) {
    train.position.set(4.67, 0, z);
    if (z === lastZ) return;
    lastZ = z;
    // Positive X rotation cancels forward velocity at the bottom of the tyre.
    // Absolute distance avoids frame-rate drift, even on chapter restore.
    spin.makeRotationX((z + 28.16) / 0.337);
    for (let i = 0; i < pivots.length; i++) {
      axle.multiplyMatrices(pivots[i], spin);
      for (const mesh of wheels.values()) mesh.setMatrixAt(i, axle);
    }
    for (const mesh of wheels.values()) mesh.instanceMatrix.needsUpdate = true;
    const load = T.MathUtils.smoothstep(speed, 0, 6);
    shell.position.y =
      load * (0.006 * Math.sin(2.7 * z) + 0.002 * Math.sin(6.4 * z));
    shell.rotation.z = load * 0.0035 * Math.sin(1.22 * z);
  }
  travel(-39.36, 0);
  train.travel = travel;
  return train;
}
export function evening(scene, solids) {
  // Parcel meshes are in the story-only Blender block. Keep camera and
  // collision volumes independent of the curved cardboard tabs.
  const walls = [
    [0, 0.285, 8.27, 1.46, 0.57, 0.044],
    ...[-1, 1].map((s) => [s * 0.715, 0.28, 7.45, 0.037, 0.56, 1.67]),
  ].map(([x, y, z, w, h, d]) => ({
    x,
    y,
    z: z + 33 + court,
    w,
    h,
    d,
    top: y + h / 2,
    disabled: true,
    cameraPass: true,
  }));
  solids.push(...walls);
  let active;
  return (state, sim, dt) => {
    const on = state >= 0;
    if (active !== on) {
      active = on;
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
