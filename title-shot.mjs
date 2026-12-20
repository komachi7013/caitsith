import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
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
      "sim = await setup(); window.play={camera,hero,renderView,sim,cup,scars,cook,resident,scene,solids,view:(x,y,z,w,h)=>{sim.reset();sim.p.set(x,y,z);hero.root.rotation.y=yaw=w;pitch=h}};",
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
await page.addStyleTag({
  content: "body>*:not(canvas),body:after{display:none!important}",
});
for (const [n, x, y, z, tx, ty, tz, angle] of [
  [4, -0.6, 0.36, 8.5, -0.64, 0.425, 6.9, 2.32],
  [5, -0.48, 0.37, 8.59, -0.66, 0.43, 6.9, 2.43],
  [6, -0.57, 0.32, 8.54, -0.67, 0.4, 6.9, 2.1],
]) {
  await page.evaluate(
    ([x, y, z, tx, ty, tz, angle]) => {
      window.tick(10);
      const { camera, hero, renderView, scene } = play;
      hero.root.rotation.y = angle;
      camera.position.set(x, y, z);
      camera.lookAt(tx, ty, tz);
      camera.fov = 47;
      camera.updateProjectionMatrix();
      renderView(scene, camera);
    },
    [x, y, z, tx, ty, tz, angle],
  );
  await page.screenshot({ path: "/tmp/title" + n + ".jpg", quality: 95 });
}
await browser.close();
