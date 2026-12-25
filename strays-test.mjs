import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1100, height: 700 }, isMobile: !!process.env.TOUCH_COATS, hasTouch: !!process.env.TOUCH_COATS });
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
      "sim = await setup(); window.play={T,canvas,hero,others,streetCats,sim,t:()=>t,view:(x,y,z,w,h)=>{sim.reset();sim.p.set(x,y,z);hero.root.rotation.y=yaw=w;pitch=h}};",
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
if (process.env.CAT_BENCH) {
  try {
    await view(0.75, 0.01, 3.04, -1.44, -0.015);
    const metrics = await page.evaluate(() => {
      const { T, canvas, hero, others } = play;
      const cats = [hero,...others];
      const gl = canvas.getContext(), pixel = new Uint8Array(4);
      // Read one pixel so elapsed time includes completion, not just submission.
      function measure(render) {
        const times = [];
        for (let i=-15; i<60; i++) {
          canvas.info.reset();
          const start = performance.now();
          render(i);
          gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
          if (i>=0) times.push(performance.now()-start);
        }
        times.sort((a,b)=>a-b);
        const {calls,triangles} = canvas.info.render;
        if (!triangles || gl.getError()!==gl.NO_ERROR) throw Error("Bad benchmark frame");
        return {calls,triangles,median:times[30],p95:times[56]};
      }
      canvas.info.autoReset = false;
      const alley = measure(()=>window.tick(2));
      const studio = new T.Scene();
      studio.add(new T.HemisphereLight(0xffffff,0x777777),new T.DirectionalLight());
      const view = new T.OrthographicCamera(-1.65,1.65,1.05,-1.05,.01,12);
      view.position.set(0,.55,-4);
      view.lookAt(0,.4,0);
      const models = cats.map(({root},i)=>{
        root.visible=true;
        root.position.set((i-1.5)*.76,0,0);
        root.rotation.set(0,.34,0);
        studio.add(root);
        const body = root.getObjectsByProperty("isMesh",true).find(o=>o.name.startsWith("Body"));
        return [body.skeleton.bones.length, body.geometry.index.count/3];
      });
      const group = measure(i=>{
        for(const cat of cats) cat.animate((i+15)/60,1,false,0,false,false,false,
          {air:0,sneak:false,tailLift:false,gaze:0},1/60);
        canvas.render(studio,view);
      });
      return {size:[gl.drawingBufferWidth,gl.drawingBufferHeight],models,alley,group};
    });
    console.log("BENCH",JSON.stringify(metrics));
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
  process.exit(0);
}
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
    const { hero, others } = play;
    const nose = (c) => {
      // Sample the tip of the nose leather, not the smaller nostril rims.
      const o = c.root.getObjectsByProperty("isSkinnedMesh", true)
        .find((mesh) => /^Nasal(?!Rim)/.test(mesh.name));
      const pos = o.geometry.attributes.position;
      let tip = 0;
      for (let i = 1; i < pos.count; i++)
        if (pos.getZ(i) < pos.getZ(tip)) tip = i;
      return o.localToWorld(o.getVertexPosition(tip, o.position.clone()));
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
const heroPosition = () => page.evaluate(() => play.sim.p.toArray());
const beforeGreeting = await heroPosition();
await key("e");
assert.ok((await stats("kiss", 136))[4][3] < 0.092);
assert.ok(
  Math.hypot(...(await heroPosition()).map((v, i) => v - beforeGreeting[i])) <
    0.005,
);
await tick(108);
// A second greeting in the same chapter awards no extra trust. A separate
// slow blink from the care menu takes Hachi from 25 to 45.
assert.match(await page.locator("#hint").innerText(), /鼻であいさつ/);
await key("c");
assert.ok(await page.locator("#slowBlink").isVisible());
await page.evaluate(() => document.querySelector("#slowBlink").click());
await tick(184);
assert.match(await page.locator("#hint").innerText(), /頬/);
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
// Simulate converging paths at the edge shared by the kitten and tom.
await key("r");
const distances = await page.evaluate(() => {
  const { sim, others } = play;
  const [, tom, kit] = others.map((c) => c.root);
  tom.position.set(-0.05, 0.007, 1.22);
  kit.position.copy(tom.position);
  window.tick(1);
  const between = tom.position.distanceTo(kit.position);
  // Descend directly over the larger cat, then turn to face it.
  sim.p.copy(tom.position);
  sim.p.y = 0.95;
  let min = Infinity;
  for (let i = 0; i < 72; i++) {
    window.tick(1);
    for (const c of [tom, kit])
      if (Math.abs(sim.p.y - c.position.y) < 0.21)
        min = Math.min(min, c.position.distanceTo(sim.p));
  }
  return { between, min };
});
console.log("cat separation", distances);
assert.ok(
  distances.between > 0.4 &&
    Number.isFinite(distances.min) &&
    distances.min > 0.39,
);
assert.deepEqual(errors, []);
await browser.close();
