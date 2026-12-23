import assert from "node:assert/strict";
import { PerspectiveCamera, Vector3 } from "three";
import { followCamera } from "./framing.js";
import { meadowView } from "./journey/first-light.js";

const preference = { matches: false };
globalThis.matchMedia = () => preference;
const camera = new PerspectiveCamera(65, 1.6, 0.025, 95);
const rig = followCamera(camera);
const p = new Vector3(0, 0, 46);
const ctx = {
  p,
  y: 0,
  t: 0,
  dt: 1 / 90,
  stage: 2,
  motion: { speed: 2.35 },
  forward: new Vector3(0, 0, -1),
  pitch: 0.045,
  away: false,
  errand: {},
  first: false,
};
const step = () => {
  ctx.t += ctx.dt;
  return rig.frame(ctx);
};
for (let i = 0; i < 90; i++) step();
assert.ok(camera.fov > 69);
rig.manual(ctx.t);
for (let i = 0; i < 90; i++) step();
assert.ok(Math.abs(camera.fov - 65) < 0.15 && step().assist < 0.001);
ctx.first = true;
step();
assert.equal(camera.fov, 65);
ctx.first = false;
ctx.motion.air = 0.1;
ctx.y = 1.2;
assert.ok(Math.abs(step().height - ctx.y) <= 0.191);
preference.matches = true;
rig.reset();
for (let i = 0; i < 60; i++) step();
assert.equal(camera.fov, 65);
assert.equal(step().assist, 0);
assert.equal(step().lead.length(), 0);

let shots = 0;
for (const aspect of [844 / 390, 1100 / 700, 390 / 844]) {
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  for (const side of [-1, 1])
    for (const yaw of [0, 1.6, Math.PI, -1.6]) {
      const origin = new Vector3(0, 0.01, 0);
      const pair = { age: 0, side, offset: new Vector3(side * 1.1, 0, -0.45) };
      const cat = { position: pair.offset.clone() };
      camera.position.set(Math.sin(yaw) * 2, 0.8, Math.cos(yaw) * 2);
      camera.lookAt(0, 0.42, 0);
      const previous = camera.position.clone();
      for (let j = 0; j < 400; j++) {
        pair.age = j / 60;
        cat.position.lerpVectors(
          pair.offset,
          new Vector3(0.71 * side, 0, 0),
          Math.min(1, Math.max(0, (pair.age - 2) / 1.3)),
        );
        meadowView(pair, camera, origin, cat, Math.max(0, pair.age - 4.1));
        camera.updateMatrixWorld();
        assert.ok(
          camera.position.distanceTo(previous) < 0.19,
          "discontinuous orbit",
        );
        previous.copy(camera.position);
        for (const subject of [cat.position, origin]) {
          assert.ok(camera.position.distanceTo(subject) > 0.79);
          if (pair.age >= 1.28) {
            const ndc = subject
              .clone()
              .add(new Vector3(0, 0.29, 0))
              .project(camera);
            assert.ok(
              Math.abs(ndc.x) < 0.9 && Math.abs(ndc.y) < 0.9 && ndc.z < 1,
              "cat outside view",
            );
          }
        }
      }
      shots++;
    }
}
console.log("manual, first-person, reduced motion and meadow camera", shots);
