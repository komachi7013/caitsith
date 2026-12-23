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
      "sim = await setup(); window.play={sim,cup,scars,cook,resident,scene,solids,view:(x,y,z,w,h)=>{sim.reset();sim.p.set(x,y,z);hero.root.rotation.y=yaw=w;pitch=h}};",
    ),
  });
});
await page.goto(process.env.GAME_URL || "http://127.0.0.1:5174");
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
if (process.env.MOVIE) {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.addStyleTag({
    content: "header,nav,footer,#hint,#notice{display:none!important}",
  });
  let n = 0;
  async function capture(frames) {
    for (let i = 0; i < frames; i++) {
      await tick(3);
      await page.screenshot({ path: "/tmp/npc-" + n++ + ".jpg", quality: 93 });
    }
  }
  await key("v");
  await view(0.6, 0.012, 6.83, 0.447, -0.254);
  await capture(69);
  await key("q");
  await capture(74);
  await view(-0.975, 0.02, -1.09, 0.76, -0.337);
  await capture(17);
  await key("q");
  await capture(56);
  await key("e");
  await capture(91);
  await view(5.68, 2.88, -4.17, -1.777, -0.401);
  await capture(19);
  await key("q");
  await capture(52);
  console.log("frames", n);
  await browser.close();
  process.exit();
}

const state = async () =>
  page.evaluate(async () => {
    const passerby = play.scene.getObjectByName("Walk");
    const pedestrian = play.solids.find((s) => s.x === -0.71);
    return {
      z: passerby.position.z,
      proxy: pedestrian.z,
      hips: play.cook.getObjectByName("CookHips").position.y,
      head: play.resident.getObjectByName("HomeHead").rotation.z,
    };
  });
if (process.env.GAIT) {
  await key("v");
  await view(0.79, 0.01, 6.21, 0.425, -0.25);
  let frames = [];
  for (let i = 0; i < 32; i++) {
    await tick(4);
    frames.push(
      await page.evaluate(() => {
        const root = play.scene.getObjectByName("Walk");
        const foot = root.getObjectByName("WalkFoot1");
        const a = foot.getWorldPosition(foot.position.clone());
        return [root.position.z, a.y, a.z];
      }),
    );
  }
  console.log(
    "stride sample",
    frames.filter((_, i) => i % 4 === 0),
  );
  const planted = frames
    .slice(1)
    .filter((a, i) => Math.abs(a[2] - frames[i][2]) < 0.004);
  assert.ok(planted.length >= 9);
  assert.ok(Math.max(...frames.map((a) => a[1])) > 0.16);
  await shot("steps", 1);
  await key("q");
  await shot("notice", 67);
  const watch = await state();
  await tick(42);
  const paused = await state();
  assert.ok(Math.abs(watch.z - paused.z) < 0.015);
  await tick(110);
  assert.ok((await state()).z > paused.z + 0.18);
  await view(-0.97, 0.02, -1.088, 0.76, -0.388);
  await tick(40);
  await key("e");
  await shot("offer", 80);
  const fish = () =>
    page.evaluate(() => {
      const o = play.scene.getObjectByName("OfferedFish");
      return [o.visible, o.position.y];
    });
  const held = await fish();
  await shot("eat", 49);
  const landed = await fish();
  console.log({ held, landed });
  assert.ok(held[0] && held[1] > 0.23 && landed[0] && landed[1] < 0.15);
  await tick(72);
  assert.equal((await fish())[0], false);
  assert.deepEqual(errors, []);
  await browser.close();
  process.exit();
}
const before = await state();
await shot("stroll", 90);
const after = await state();
console.log(before, after);
assert.ok(after.z > before.z + 0.65 && after.z === after.proxy);
await key("v");
await view(0, 0.02, 5.9, 0.32, -0.395);
await shot("passer", 76);
await view(-0.97, 0.02, -1.088, 0.76, -0.388);
await shot("chef", 32);
await key("e");
await shot("feed", 54);
assert.ok((await state()).hips < 0.68);
await view(5.77, 2.88, -4.26, -1.84, -0.443);
await shot("tenant", 32);
await key("q");
await shot("call", 56);
assert.ok((await state()).head > 0.09);
assert.deepEqual(errors, []);
await browser.close();
