import assert from "node:assert/strict";
import { PerspectiveCamera } from "three";
import { reusePlanar } from "./planar-reuse.js";

const world = {matrixWorldAutoUpdate: true};
const camera = new PerspectiveCamera();
let count = 0;
const mirror = {
  onBeforeRender() {
    assert.equal(world.matrixWorldAutoUpdate, false);
    count++;
  },
};
reusePlanar(mirror);
const step = (expected, c = camera) => {
  c.updateMatrixWorld();
  mirror.onBeforeRender(null, world, c);
  assert.equal(count, expected);
  assert.equal(world.matrixWorldAutoUpdate, true);
};
step(1);
camera.position.z += .03;
step(1);
camera.position.z += .03;
step(2);
camera.position.y += .1;
step(3);
camera.rotation.y += .2;
step(4);
camera.fov += 5;
camera.updateProjectionMatrix();
step(5);
step(6, camera.clone());
const failed = {onBeforeRender() { throw Error("lost"); }};
reusePlanar(failed);
assert.throws(() => failed.onBeforeRender(null, world, camera), /lost/);
assert.equal(world.matrixWorldAutoUpdate, true);
