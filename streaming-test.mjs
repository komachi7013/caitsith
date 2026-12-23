import assert from "node:assert/strict";
import * as T from "three";
import { routeAssets, releaseMap } from "./streaming.js";

const counts = [0, 0, 0];
const jobs = counts.map((_, i) => async () => {
  counts[i]++;
  if (i === 1 && counts[i] === 1) throw Error("simulated offline");
});
const prepare = routeAssets(...jobs);
assert.ok(prepare(0) && prepare(6));
assert.deepEqual(counts, [0, 0, 0]);
assert.ok(prepare(7) && prepare(7));
assert.deepEqual(counts, [1, 0, 0]);
const log = console.warn;
try {
  console.warn = () => {};
  await prepare.resume(18);
} finally {
  console.warn = log;
}
assert.ok(prepare(11));
assert.equal(prepare(13), false);
assert.deepEqual(counts, [1, 1, 1]);
assert.equal(prepare(18, performance.now() + 5000), false);
await prepare.resume(18);
assert.ok(prepare(18));
assert.deepEqual(counts, [1, 2, 1]);

const old = new T.Scene(),
  next = new T.Scene();
const shared = new T.Mesh(
  new T.BoxGeometry(),
  new T.MeshStandardMaterial({ map: new T.Texture() }),
);
const only = new T.InstancedMesh(
  new T.BoxGeometry(),
  new T.MeshStandardMaterial({ map: new T.Texture() }),
  2,
);
old.add(shared, only);
next.add(shared.clone());
const released = new Set();
for (const obj of [
  shared.geometry,
  shared.material.map,
  only,
  only.geometry,
  only.material.map,
])
  obj.addEventListener("dispose", () => released.add(obj));
releaseMap(old, next);
assert.deepEqual([...released].length, 3);
assert.ok(
  [only, only.geometry, only.material.map].every((v) => released.has(v)),
);
console.log("Staged loading, retry and exclusive GPU resource disposal passed");

// A fresh game must not fetch the apartment before the cat leaves the alley.
const early = [];
const job = (name) => async () => {
  early.push(name);
};
const street = routeAssets(job("lane"), job("river"), job("train"), null, {
  housing: job("housing"),
  room: job("room"),
  skyline: job("skyline"),
});
assert.ok(street(0, 0, 68));
assert.deepEqual(early, []);
assert.ok(street(1, 0, 58));
assert.equal(street(2, 0, 46.5), false);
assert.deepEqual(early, ["housing"]);
await street.resume(2);
assert.deepEqual(early, ["housing", "room"]);
assert.ok(street(5, 0, 32));
await street.resume(7);
assert.deepEqual(early, ["housing", "room", "skyline"]);
assert.ok(street(7, 0, 20));
assert.deepEqual(early, ["housing", "room", "skyline", "lane"]);
const demo = routeAssets(job("lane"), job("river"), job("train"), null, {
  housing: job("housing"),
  room: job("demo"),
  skyline: job("skyline"),
});
assert.ok(demo(-1, 0, 7.3));
assert.equal(demo(-1, 0, 1), false);
assert.equal(early.at(-1), "demo");

let releasedStreet = false;
const deferred = [];
const onPhone = routeAssets(async () => {}, async () => deferred.push("river"),
  async () => {}, null, {
    housing: async () => {}, skyline: async () => {}, room: async () => {},
    canPrefetchValley: () => releasedStreet,
  });
await onPhone.resume(11);
assert.ok(onPhone(10) && onPhone(11));
assert.deepEqual(deferred, []);
releasedStreet = true;
assert.ok(onPhone(11));
assert.deepEqual(deferred, ["river"]);
releasedStreet = false;
await onPhone.resume(13);
assert.ok(onPhone(13));
