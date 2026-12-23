import assert from "node:assert/strict";
import * as T from "three";
import { pawprints } from "./street/pawprints.js";

const scene = new T.Scene();
const marks = pawprints(scene);
const mesh = scene.getObjectByName("WetPawprints");
const a = new T.Group(), b = new T.Group();
let waves = 0;
scene.userData.puddleAt = p => p.z < 0;
scene.userData.ripple = () => waves++;
const step = (cat,index,z,y=0) => scene.userData.footfall(cat,index,0,y,z,false);
step(a,1,-1);
assert.equal(waves,1);
step(a,0,1);
step(b,1,1);
step(a,1,1,.5);
assert.equal(mesh.count,0);
step(a,1,1);
step(a,1,2);
assert.equal(mesh.count,2);
const stamp = mesh.geometry.attributes.stamp;
assert.ok(stamp.getY(0)>stamp.getY(1));
for(let i=0;i<120;i++){
  step(a,2,-1);
  step(a,2,1);
}
assert.equal(mesh.count,96);
marks.tick(9.1);
assert.equal(mesh.visible,false);
marks.reset();
step(a,2,1);
assert.equal(mesh.count,0);
