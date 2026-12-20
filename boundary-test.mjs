import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1100, height: 700 } });
const errors = [];
page.on("pageerror", (e) => {
  console.log(e);
  errors.push(e);
});
page.on("console", (m) => console.log(m.text().slice(0, 200)));
await page.addInitScript(() => {
  let next;
  window.requestAnimationFrame = (cb) => {
    next = cb;
    return 1;
  };
  let now = 0;
  window.tick = (n = 1) => {
    if (!now) now = performance.now();
    while (n > 0) {
      let steps = Math.min(n, 9);
      next((now += (steps * 1000) / 90));
      n -= steps;
    }
  };
});
await page.route("**/main.js*", async (route) => {
  const response = await route.fetch();
  await route.fulfill({
    response,
    body: (await response.text()).replace(
      "sim = await setup();",
      "sim = await setup(); window.play={hero,others,streetCats,sim,camera,t:()=>t,view:(x,y,z,w,h)=>{sim.reset();sim.p.set(x,y,z);hero.root.rotation.y=yaw=w;pitch=h}};",
    ),
  });
});
await page.goto("http://127.0.0.1:5174");
await page.waitForFunction(
  () => !document.querySelector("#demo").disabled,
  undefined,
  { polling: 100 },
);
await page.evaluate(() => document.querySelector("#demo").click());
await page.waitForFunction(() => window.play, undefined, { polling: 100 });
const key = (k) => page.keyboard.press(k);
const tick = (n) => page.evaluate((n) => window.tick(n), n);
async function view(...a) {
  await page.evaluate((a) => play.view(...a), a);
  await tick(16);
}
async function shot(name, n) {
  await tick(n);
  await page.screenshot({ path: "/tmp/" + name + ".jpg", quality: 93 });
}
await tick(8);
await view(0.88, 0.01, 2.86, -Math.PI / 2, -0.31);
await key("v");
await tick(55);
await key("v");
await key("e");
await shot("boxlegs", 83);
const results = await page.evaluate(() => {
  const { hero, others, sim } = play;
  const invalid = [hero, ...others].map((c) => {
    const bad = [];
    c.root.traverse((o) => {
      if (o.isBone && !o.matrixWorld.elements.every(Number.isFinite))
        bad.push(o.name);
    });
    for (const foot of c.feet) {
      const at = foot.getWorldPosition(c.root.position.clone());
      const y = at.y - c.root.position.y;
      if (!(y > 0 && y < 0.15)) bad.push(foot.name + " height " + y);
    }
    return bad;
  });
  const d = sim.p.clone();
  function path(x, y, z, dx, dz, speed, jump) {
    sim.reset();
    sim.p.set(x, y, z);
    d.set(0, 0, 0);
    for (let i = 0; i < 12; i++) sim.move(d, 0, false, 1 / 90);
    d.set(dx, 0, dz).normalize();
    let minZ = z,
      maxZ = z,
      maxX = Math.abs(x),
      low = sim.p.y;
    for (let i = 0; i < 195; i++) {
      sim.move(d, speed, jump && i % 94 === 0, 1 / 90);
      minZ = Math.min(minZ, sim.p.z);
      maxZ = Math.max(maxZ, sim.p.z);
      maxX = Math.max(maxX, Math.abs(sim.p.x));
      low = Math.min(low, sim.p.y);
    }
    return { minZ, maxZ, maxX, low };
  }
  const back = [],
    roof = [];
  for (const [speed, jump] of [
    [2.35, false],
    [4.25, false],
    [4.25, true],
  ]) {
    for (const x of [0, -2.53, 2.53])
      back.push(path(x, 0.02, 8.2, 0, 1, speed, jump));
    for (const x of [0, -5.73, 5.73])
      roof.push(path(x, 4.42, -12.89, Math.sign(x) * 0.45, -1, speed, jump));
    for (const s of [-1, 1])
      roof.push(path(5.51 * s, 4.42, -12.4, s, 0, speed, jump));
  }
  return { invalid, back, roof };
});
console.log(
  "bones",
  results.invalid,
  "rear",
  Math.max(...results.back.map((r) => r.maxZ)),
  "roof",
  Math.min(...results.roof.map((r) => r.minZ)),
  Math.max(...results.roof.map((r) => r.maxX)),
  Math.min(...results.roof.map((r) => r.low)),
);
await view(0, 0.02, 7.3, 0, 0.19);
await page.keyboard.down("s");
await shot("backwall", 139);
await page.keyboard.up("s");
await view(0, 4.425, -12.99, 0, 0.19);
await page.keyboard.down("w");
await key("Space");
await shot("faredge", 115);
await page.keyboard.up("w");
await browser.close();
assert.deepEqual(errors, []);
assert.ok(results.invalid.every((a) => a.length === 0));
assert.ok(results.back.every((r) => r.maxZ < 9.16));
assert.ok(
  results.roof.every((r) => r.minZ > -14.1 && r.maxX < 6.25 && r.low > 4.38),
);
