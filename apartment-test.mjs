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
      "sim = await setup(); window.play={sim,cup,scars};",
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
async function move(k, n, j = false) {
  await page.keyboard.down(k);
  if (j) await key("Space");
  await tick(n);
  await page.keyboard.up(k);
}
async function snap(name, n = 10) {
  await tick(n);
  const state = await page.evaluate(() => [
    play.sim.p.toArray(),
    play.cup.position.toArray(),
    play.scars.visible,
    document.querySelector("#hint").innerText,
  ]);
  console.log(
    name,
    JSON.stringify(state, (k, v) =>
      typeof v === "number" ? +v.toFixed(2) : v,
    ),
  );
  await page.screenshot({ path: "/tmp/" + name + ".jpg" });
  if (name === "scratch") assert.equal(state[2], true);
  if (name === "down") assert.ok(state[1][1] < 2.61 && state[1][2] < -4.77);
  if (/^s[123]$/.test(name))
    assert.ok(Math.abs(state[0][1] - [0, 3.12, 3.71, 4.3][+name[1]]) < 0.03);
  return state;
}
await tick(12);
if (process.env.MOVIE) {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.addStyleTag({
    content: "header,nav,footer,#hint,#notice{display:none!important}",
  });
  let n = 0;
  async function capture(frames, k, j = false) {
    if (k) await page.keyboard.down(k);
    if (j) await key("Space");
    for (let i = 0; i < frames; i++) {
      await tick(3);
      await page.screenshot({ path: "/tmp/apt-" + n++ + ".jpg", quality: 93 });
    }
    if (k) await page.keyboard.up(k);
  }
  await key("b");
  await tick(8);
  await capture(9);
  await capture(51, "w");
  await capture(6);
  await key("e");
  await capture(59);
  await key("b");
  await tick(8);
  await move("w", 58);
  await move("ArrowLeft", 60);
  await tick(10);
  await capture(12, "w");
  await capture(4);
  for (const k of ["w", "d", "d"]) {
    await capture(10, k, true);
    await capture(19);
  }
  await capture(10);
  await key("b");
  await tick(8);
  await move("w", 68);
  await capture(12, "w");
  await capture(6);
  await key("e");
  await capture(52);
  console.log(n);
  await browser.close();
  process.exit();
}
await key("b");
await snap("entry");
await move("w", 108);
await snap("room");
await move("w", 45);
await snap("sofa");
await key("e");
await snap("scratch", 69);
await key("b");
await tick(8);
await move("w", 104);
await snap("mug");
await key("e");
await snap("swat", 42);
await snap("down", 90);
await key("b");
await tick(8);
await move("w", 58);
await move("ArrowLeft", 60);
await move("w", 37);
await snap("before");
await move("w", 30, true);
await snap("s1", 55);
for (let i = 2; i < 4; i++) {
  await move("d", 30, true);
  await snap("s" + i, 55);
}
await key("b");
await tick(10);
await move("w", 107);
await tick(15);
await move("d", 30, true);
await snap("table", 65);
await key("e");
const dropped = await snap("teaDrop", 115);
assert.ok(dropped[1][1] < 2.62);
await tick(219);
assert.ok((await snap("back"))[0][0] < 3);
await key("r");
await tick(16);
await move("w", 225);
await move("d", 80);
await tick(20);
for (let i = 0; i < 4; i++) {
  await move("w", 60, true);
  await tick(22);
}
await move("d", 97);
const inside = await snap("alleyToRoom");
assert.ok(inside[0][0] > 3.35 && inside[0][1] >= 2.5);
assert.equal(inside[2], false);
assert.ok(inside[1][1] > 2.91);
assert.deepEqual(errors, []);
await browser.close();
