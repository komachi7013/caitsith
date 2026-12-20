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
      "sim = await setup(); window.play={hero,others,streetCats,sim,t:()=>t,view:(x,y,z,w,h)=>{sim.reset();sim.p.set(x,y,z);hero.root.rotation.y=yaw=w;pitch=h}};",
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
if (process.env.MOVIE) {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.addStyleTag({
    content: "header,nav,footer,#hint,#notice{display:none!important}",
  });
  let n = 0;
  async function clip(frames) {
    for (let j = 0; j < frames; j++) {
      await tick(3);
      await page.screenshot({
        path: "/tmp/stray-" + n++ + ".jpg",
        quality: 94,
      });
    }
  }
  await view(0.75, 0.01, 3.04, -1.44, -0.015);
  await clip(9);
  await key("e");
  await clip(100);
  await key("e");
  await clip(79);
  await key("r");
  await view(-0.08, 0.01, 0.1, 1.1, 0.13);
  await clip(9);
  await key("e");
  await clip(70);
  await key("r");
  await key("v");
  await view(0.11, 0.01, 1.75, -0.93, -0.31);
  await clip(77);
  console.log(n);
  await browser.close();
  process.exit();
}
async function stats(name, n) {
  await shot(name, n);
  const data = await page.evaluate(() => {
    const { hero, others, streetCats } = play;
    const nose = (c) => {
      let o;
      c.root.traverse((x) => {
        if (x.name.startsWith("Nasal")) o = x;
      });
      const point = o.position.clone().set(0, 0.465, -0.569);
      o.applyBoneTransform(207, point);
      return o.localToWorld(point);
    };
    return [
      document.querySelector("#hint").innerText,
      document.querySelector("#notice").innerText,
      ...others.map((c) => [
        ...c.root.position.toArray(),
        nose(c).distanceTo(nose(hero)),
        c.affection,
      ]),
    ];
  });
  console.log(
    name,
    JSON.stringify(data, (k, v) => (typeof v == "number" ? +v.toFixed(3) : v)),
  );
  return data;
}
await view(0.75, 0.01, 3.04, -1.44, -0.015);
assert.match((await stats("kit", 18))[0], /まばたき/);
await key("q");
await key("e");
await stats("blink", 115);
assert.ok((await stats("leap", 103))[4][0] < 1.97);
assert.ok((await stats("land", 129))[4][1] < 0.02);
await key("e");
assert.ok((await stats("kiss", 136))[4][3] < 0.092);
await tick(108);
await key("e");
assert.match((await stats("rub", 146))[1], /頬/);
await key("r");
await view(-0.08, 0.01, 0.1, 1.1, 0.13);
await stats("tom", 22);
await key("e");
assert.ok((await stats("tomnose", 135))[3][3] < 0.08);
await tick(115);
await view(0.66, 0.01, 0.41, -1.43, -0.29);
await stats("fly", 25);
await tick(520);
assert.ok((await stats("roofcat", 12))[2][1] > 4.4);
assert.deepEqual(errors, []);
await browser.close();
