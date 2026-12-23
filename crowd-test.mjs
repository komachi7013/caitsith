import assert from "node:assert/strict";
import * as T from "three";
import { crowdDetail } from "./street/crowd-detail.js";

const g = new T.BoxGeometry();
g.clearGroups();
const source = g.index;
const reduced = new T.Uint16BufferAttribute([0,1,2], 1);
g.userData.distanceIndices = [{index: reduced, error: .005}];
const a = new T.Mesh(g);
const b = a.clone();
const camera = new T.PerspectiveCamera(90, 1, .01, 100);
const choose = crowdDetail([a,b]);
const check = (expected, enabled = true) => {
  choose(camera, 1000, enabled);
  assert.equal(a.geometry, g);
  assert.equal(b.geometry.index, expected);
};
a.position.z = -12;
b.position.z = -2;
check(source);
b.visible = false;
check(reduced);
a.position.z = -4.9;
check(reduced); // inside hysteresis band
a.position.z = -4;
check(source);
a.position.z = -4.9;
check(source);
a.position.z = -10;
check(reduced);
check(source, false);
