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
await page.goto(process.env.GAME_URL || "http://127.0.0.1:5173");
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
// Keep the eyes at 73% width for the portrait crop of the same shot.
await page.evaluate(() => {
  window.tick(30);
  const { camera, hero, renderView, scene } = play;
  hero.root.rotation.y = 2.36;
  for(let k=0;k<90;k++)
    hero.animate(2+k/90,0,false,0,false,false,false,
      { turn:0, air:0, sneak:false, gaze:.105 },1/90);
  camera.position.set(-.57,.32,8.78);
  camera.lookAt(-.64,.40,6.9);
  camera.fov = 47;
  camera.updateProjectionMatrix();
  renderView(scene, camera);
});
assert.deepEqual(errors, []);
await page.screenshot({ path: process.env.TITLE_OUT || "/tmp/title.jpg", quality: 95 });
await browser.close();
