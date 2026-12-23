import assert from "node:assert/strict";
import { phoneCadence, resolution } from "./resolution.js";
for (const mobile of [true, false]) {
  const control = resolution(mobile);
  const ratio = () =>
    control.ratio(...(mobile ? [844, 390, 3] : [1440, 900, 2]));
  const initial = ratio();
  const step = (n, ms) => {
    for (let i = 0; i < n; i++) control.sample(ms);
  };
  step(1, 3000);
  step(100, 16.67);
  assert.equal(ratio(), initial);
  step(250, 50);
  assert.ok(ratio() < initial && ratio() >= initial * (mobile ? 0.8 : 0.7));
  step(2100, 16.67);
  assert.equal(ratio(), initial);
  assert.ok(control.ratio(5120, 2880, 2) ** 2 * 5120 * 2880 <= 3200001);
}

for (const rate of [30, 60, 90, 120]) {
  const due = phoneCadence();
  let frames = 0;
  for (let i = 0; i < 10 * rate; i++) if (due(i * 1000 / rate)) frames++;
  assert.ok(Math.abs(frames - 10 * Math.min(rate, 60)) <= 1, rate + "Hz: " + frames);
  assert.ok(due(20000));
}

// Sustained slow frames trigger one step; a short stall or brief recovery
// should not churn HDR targets during a chapter transition.
for (const mobile of [true, false]) {
  const adaptive = resolution(mobile);
  const ratio = () => adaptive.ratio(844, 390, 2);
  const original = ratio();
  for (let i = 0; i < 40; i++) adaptive.sample(23);
  assert.equal(ratio(), original);
  for (let i = 0; i < 32; i++) if (adaptive.sample(23)) break;
  const lower = ratio();
  assert.ok(lower < original);
  for (let i = 0; i < 240; i++) adaptive.sample(16.67);
  assert.equal(ratio(), lower);
}
