import { extension } from "./street/housing-layout.js";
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
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text().slice(0, 250));
  console.log(m.text().slice(0, 200));
});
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
    body: (await response.text())
      .replace(
        "story.hud(hour);",
        `story.hud(hour);
       if(story.story){
         const sample={hour,stage:story.stage,x:sim.p.x,y:sim.p.y,z:sim.p.z-(away?shift:0),fog:(away?outer.scene:scene).fog.density};
         const prev=window.lastSample;
         if(prev){
           const d=Math.hypot(sample.x-prev.x,sample.z-prev.z);
           if(!Number.isFinite(d+hour)||hour<prev.hour||hour-prev.hour>.014)throw Error("clock "+JSON.stringify([prev,sample]));
           if(prev.stage===10&&sample.stage===11&&(d>.08||Math.abs(prev.fog-sample.fog)>.001))throw Error("rooftop join "+JSON.stringify([prev,sample]));
           if(sample.stage===10&&sample.y<2.58&&d>.15)throw Error("window "+JSON.stringify([prev,sample]));
         }
         window.lastSample=sample;
       }`,
      )
      .replace(
        "renderView(away ? outer.scene : scene, camera);",
        `
       if(!camera.position.toArray().every(Number.isFinite))throw Error("invalid camera");
       if(!${!!process.env.FAST})renderView(away ? outer.scene : scene, camera);`,
      )
      .replace(
        "sim = await setup();",
        "sim = await setup(); window.play={camera,hero,streetCats,story,get sim(){return sim},cup,scars,cook,resident,scene,solids,look:(w,h)=>{yaw=w;pitch=h}};",
      ),
  });
});
if (process.env.DAWN_TEST)
  await page.addInitScript(() =>
    localStorage.setItem("caitsith.night.v2", "18"),
  );
if (process.env.HOME_TEST)
  await page.addInitScript(() =>
    localStorage.setItem("caitsith.night.v2", "7"),
  );
if (process.env.TRAIL)
  await page.addInitScript(() =>
    localStorage.setItem("caitsith.moonstreet.chapter1", "7"),
  );
await page.goto("http://127.0.0.1:5174");
await page.waitForFunction(
  () => !document.querySelector("#demo").disabled,
  undefined,
  { polling: 100 },
);
await page.evaluate(() => document.querySelector("#story").click());
await page.waitForFunction(() => window.play, undefined, { polling: 100 });
const key = (k) => page.keyboard.press(k);
const tick = (n) => page.evaluate((n) => window.tick(n), n);
// Drive the same keyboard handlers as a player. Leave room for braking.
async function walkTo(x, z) {
  for (const [axis, target, minus, plus] of [
    ["x", x, "a", "d"],
    ["z", z, "w", "s"],
  ]) {
    const distance =
      target - (await page.evaluate((axis) => play.sim.p[axis], axis));
    if (Math.abs(distance) < 0.04) continue;
    await walk(
      distance < 0 ? minus : plus,
      Math.round((Math.abs(distance) * 90) / 2.35),
    );
    await tick(22);
  }
}
async function check(want) {
  const o = await page.evaluate(() => ({
    stage: play.story.stage,
    hour: play.story.hour.toFixed(3),
    p: play.sim.p.toArray().map((v) => v.toFixed(1)),
    hint: document.querySelector("#hint").textContent,
    cat: play.streetCats.cats.map((c) =>
      c.root.position
        .toArray()
        .map((a) => a.toFixed(1))
        .join(","),
    ),
  }));
  console.log(o);
  assert.equal(o.stage, want);
}
async function walk(k, n, j = false) {
  await page.keyboard.down(k);
  if (j) await key("Space");
  await tick(n);
  await page.keyboard.up(k);
}
if (!process.env.DAWN_TEST) {
  if (!process.env.TRAIL) {
    if (!process.env.HOME_TEST) {
      await tick(12);
      await check(0);
      await snap("box");
      const stress = await page.evaluate(() => {
        const { sim } = play,
          start = sim.p.clone(),
          dir = start.clone();
        let count = 0;
        for (const [z, limit] of [
          [54.36, 0.6965],
          [49.7, 2.175],
          [38, 4.3],
          [17, 2.97],
        ]) {
          for (const side of [-1, 1])
            for (const slope of [-0.14, 0.14])
              for (const hop of [false, true]) {
                if (hop && z > 54) continue; // The cardboard rim is low enough to jump.
                sim.reset();
                sim.p.set(0, 0.015, z);
                dir.set(side, 0, z > 54 ? slope * 0.22 : slope).normalize();
                for (let i = 0; i < 155; i++) {
                  const angle =
                    (-side * Math.PI) / 2 + Math.sin(i * 0.09) * 0.66;
                  sim.move(dir, 4.25, hop && i === 30, 1 / 90, angle);
                  if (i > 115)
                    sim.separate(
                      dir.clone().set(sim.p.x - side * 0.58, sim.p.y, sim.p.z),
                      0.86,
                      angle,
                    );
                  if (Math.abs(sim.p.x) > limit - 0.145)
                    throw Error(
                      "wall " + JSON.stringify([z, side, slope, hop, i, sim.p]),
                    );
                }
                count++;
              }
        }
        sim.reset();
        sim.p.copy(start);
        return count;
      });
      console.log("wall stress", stress);
      assert.equal(stress, 28);
      await key("b");
      await tick(4);
      assert.ok(await page.evaluate(() => play.sim.p.z > 5));
      await walk("w", 64);
      await check(1);
      await key("e");
      await tick(20);
      await check(1);
      await walkTo(0, extension + 34.7);
      await snap("gate");
      await page.evaluate(() => play.look(0, -0.134));
      await snap("neon");
      await page.evaluate(() => play.look(0, 0.045));
      await walkTo(0, extension + 31.4);
      await check(2);
      await snap("avenue");
      const crowd = () =>
        page.evaluate(() =>
          play.solids.filter((o) => o.dynamic && o.speed).map((o) => o.z),
        );
      const before = await crowd();
      await walkTo(0.73, extension + 28.04);
      await page.waitForTimeout(3500);
      await snap("street");
      const after = await crowd();
      assert.ok(
        after.length === 4 &&
          after.filter((v, i) => Math.abs(v - before[i]) > 0.2).length >= 2,
      );
      await key("e");
      await tick(300);
      await check(3);
      await walkTo(0, extension + 23.75);
      await snap("market");
      await walkTo(-2.05, extension + 23.75);
      await snap("cook");
      await page.evaluate(() => play.look(1.2, -0.185));
      await snap("grill");
      await page.evaluate(() => play.look(0, 0.045));
      await check(3);
      await key("e");
      await tick(180);
      await check(4);
      const savedHour = await page.evaluate(() => play.story.hour);
      await page.reload();
      await page.waitForFunction(
        () => !document.querySelector("#story").disabled,
        undefined,
        { polling: 100 },
      );
      await page.evaluate(() => document.querySelector("#story").click());
      await tick(12);
      await check(4);
      assert.ok(
        (await page.evaluate(() => play.story.hour)) >= savedHour - 0.014,
      );
      await walkTo(0.75, extension + 28.04);
      await tick(100);
      await check(4);
      await key("e");
      await tick(250);
      await check(5);
      await walkTo(-0.08, extension + 19.1);
      await snap("soba");
      await check(5);
      await key("e");
      await tick(245);
      await check(6);
      await walkTo(0.1, extension + 14.34);
      await walkTo(1.78, extension + 14.34);
      await snap("exit");
      await check(6);
      await key("e");
      await tick(260);
      await check(7);
      await walkTo(0.08, extension + 10.85);
      await snap("through");
      assert.ok(
        await page.evaluate(() => {
          let found = 0;
          play.scene.traverse((o) => {
            if (o.name.startsWith("Back_lane_") && !o.visible) found++;
          });
          return found >= 3 && !play.scene.getObjectByName("DemoCafe").visible;
        }),
      );
    }
    await tick(18);
    await walkTo(0, 19.48);
    await snap("homes");
    await walkTo(0, 13.13);
    await snap("stairFront");
    await page.evaluate(() => play.look(-0.68, -0.245));
    await snap("facade");
    await page.evaluate(() => play.look(0, 0.11));
    // Probe both directions at sneak, walk, touch-run, and sprint speeds.
    const crossings = await page.evaluate(() => {
      const { sim } = play,
        save = sim.p.clone(),
        results = [];
      const dir = save.clone();
      for (const speed of [1, 2.35, 3.55, 4.25])
        for (const up of [true, false]) {
          sim.reset();
          sim.p.set(2.08, up ? 0.02 : 2.52, up ? 12.65 : 6.05);
          dir.set(0, 0, up ? -1 : 1);
          for (let i = 0; i < 20; i++) sim.move(dir, 0, false, 1 / 90);
          for (let i = 0; i < (90 * 16) / speed; i++) {
            sim.move(dir, speed, false, 1 / 90);
            if (up ? sim.p.z < 6.48 : sim.p.z > 12.37) break;
          }
          results.push([speed, up, +sim.p.z.toFixed(2), +sim.p.y.toFixed(2)]);
        }
      sim.reset();
      sim.p.copy(save);
      return results;
    });
    console.log("stairs", JSON.stringify(crossings));
    assert.ok(
      crossings.every(([, up, z, y]) =>
        up ? z < 6.5 && y > 2.46 : z > 12.32 && y < 0.1,
      ),
    );
    await tick(18);
    await walkTo(2.075, 13.13);
    await snap("stair");
    await walk("w", 162);
    await snap("midstep");
    for (let i = 0; i < 4; i++) await walkTo(2.075, 5.97);
    await snap("landing");
    assert.ok(await page.evaluate(() => play.sim.p.y > 2.46));
    await walkTo(2.075, 3.37);
    await page.evaluate(() => play.look(-1.57, -0.151));
    await snap("study");
    await page.evaluate(() => play.look(0, 0.11));
    await walkTo(2.075, 0.48);
    await snap("gallery");
    await walkTo(2.075, -1.57);
    await page.evaluate(() => play.look(-1.57, -0.173));
    await snap("plants");
    await page.evaluate(() => play.look(0, 0.11));
    await walkTo(2.075, -2.32);
    await snap("screen");
    await check(7);
    await walk("w", 35);
    await tick(15);
    assert.ok(await page.evaluate(() => play.sim.p.z > -3));
    await walk("w", 52, true);
    await tick(41);
    await snap("balcony");
    await walkTo(2.075, -5.06);
    await page.evaluate(() => play.look(-1.57, 0.11));
    await snap("window");
    await page.evaluate(() => play.look(0, 0.16));
    await walk("d", 73);
    await snap("inside");
    await tick(8);
    await check(8);
    if (process.env.CUP_TEST) {
      await walkTo(5.06, -5.27);
    } else await walk("d", 76);
    await tick(12);
    await check(8);
    await key("e");
    await tick(205);
    await check(9);
    await key("q");
    await tick(340);
    assert.ok(
      await page.evaluate(
        () =>
          Math.abs(play.sim.p.x - 2.29) < 0.12 &&
          Math.abs(play.sim.p.z + 5.26) < 0.12,
      ),
    );
    await check(10);
    for (let i = 0; i < 3; i++) {
      await walk("w", 60, true);
      await tick(22);
    }
    await walk("w", 37);
    await check(10);
    await key("e");
    await tick(270);
    await check(11);
    assert.ok(await page.locator("#finale").isHidden());
  }
  await snap("entry");
  const roofProbes = await page.evaluate(async () => {
    const { default: roofs } = await import("/street/roofs.json?import");
    const sim = play.sim,
      start = sim.p.clone(),
      idle = start.clone().set(0, 0, 0);
    let n = 0;
    for (const [i, r] of roofs.entries()) {
      for (const side of [-1, 1])
        for (const jump of [true, false]) {
          const dir = idle.clone().set(side, 0, 0);
          sim.reset();
          sim.p.set(0, r.y + 0.02, (r.front + r.edge) / 2);
          sim.checkpoint();
          for (let j = 0; j < 180; j++) {
            sim.move(dir, 4.25, jump && j === 69, 1 / 90);
            if (
              Math.abs(sim.p.x - r.x) > r.w / 2 - 0.12 ||
              sim.p.y < r.y - 0.04
            )
              throw Error("roof side " + i + " " + JSON.stringify(sim.p));
          }
          n++;
        }
      if (i === 6) break;
      sim.reset();
      sim.p.set(0, r.y + 0.02, r.edge + 0.64);
      sim.checkpoint();
      for (let j = 0; j < 70; j++)
        sim.move(idle.clone().set(0, 0, -1), 4.25, false, 1 / 90);
      if (sim.p.z < r.edge + 0.15 || sim.p.y < r.y - 0.04)
        throw Error("roof rim " + i);
      sim.p.set(0, -7, r.edge - 0.5);
      sim.move(idle, 0, false, 1 / 90);
      if (sim.p.z <= r.edge || sim.p.y < r.y - 0.04)
        throw Error("roof fall " + i);
      n += 2;
    }
    sim.reset();
    sim.p.copy(start);
    sim.checkpoint();
    return n;
  });
  assert.equal(roofProbes, 40);
  console.log("roof stress", roofProbes);
  await walkTo(-5.68, 52);
  await page.evaluate(() => play.look(1.57, 1.06));
  await snap("roads");
  await page.evaluate(() => play.look(0, 0.19));
  await walkTo(0, 52);
  for (let i = 0; i < 6; i++) {
    await walk("w", i === 0 ? 106 : 226);
    await snap("lip" + i);
    if (i === 2 || i === 4) {
      await page.evaluate(
        (i) => play.look(i === 2 ? -0.94 : 0.29, i === 2 ? 0.16 : -0.09),
        i,
      );
      await snap("vista" + i);
      await page.evaluate(() => play.look(0, 0.19));
    }
    await walk("w", 54, true);
    await tick(42);
    await check(11 + Math.floor((i + 1) / 2));
  }
  await walk("w", 119);
  await snap("crossing");
  await walk("w", 83);
  await snap("viaduct");
  await walk("w", 104);
  await snap("pier");
  await walk("w", 93);
  await snap("girders");
  await key("v");
  await page.evaluate(() => play.look(0.28, -0.73));
  await snap("rivets");
  await key("v");
  await page.evaluate(() => play.look(0, 0.19));
  await walk("w", 57);
  await snap("rain");
  await check(15);
  await key("e");
  await tick(75);
  await check(16);
  await walk("w", 104);
  await snap("shutter");
  await page.evaluate(() => play.look(-0.24, 0.64));
  await snap("puddle");
  await page.evaluate(() => play.look(0, 0.19));
  await walk("w", 105);
  await snap("drain");
  await key("f");
  await tick(51);
  await check(17);
  await walk("a", 40);
  await walk("w", 151);
  await snap("boxes");
  for (let i = 0; i < 2; i++) {
    await walk("w", 54, true);
    await tick(40);
  }
  await snap("bell");
  await key("e");
  await tick(125);
} else {
  await tick(24);
}
async function snap(name) {
  await tick(12);
  const point = await page.evaluate(() => [
    play.story.stage,
    ...play.sim.p.toArray().map((x) => +x.toFixed(2)),
    document.querySelector("#hint").textContent,
  ]);
  console.log(name, point);
  if (!process.env.FAST)
    await page.screenshot({ path: "/tmp/tr-" + name + ".jpg", quality: 95 });
}
await check(18);
const probes = await page.evaluate(() => {
  const sim = play.sim,
    start = sim.p.clone(),
    idle = start.clone().set(0, 0, 0);
  let count = 0;
  for (const z of [-12.98, -13.2, -16, -19.5, -22.9, -23.05]) {
    for (const sign of [-1, 1])
      for (const dz of [-0.42, 0, 0.42])
        for (const jump of [false, true]) {
          const dir = idle.clone().set(sign, 0, dz).normalize();
          sim.reset();
          sim.p.set(0, 0.02, z);
          sim.checkpoint();
          for (let i = 0; i < 12; i++) sim.move(idle, 0, false, 1 / 90);
          for (let i = 0; i < 124; i++) {
            sim.move(dir, 4.25, jump && i === 5, 1 / 90);
            const p = sim.p;
            if (
              !Number.isFinite(p.y) ||
              p.y < -0.03 ||
              Math.abs(p.x) > (p.z <= -12.5 && p.z >= -23.49 ? 1.121 : 2.58) ||
              p.z > 0
            )
              throw Error(JSON.stringify(p));
          }
          count++;
        }
  }
  sim.reset();
  sim.p.set(0, 0.02, -17);
  sim.checkpoint();
  sim.p.y = -9;
  for (let i = 0; i < 150; i++) sim.move(idle, 0, false, 1 / 90);
  if (sim.p.y < 0 || Math.abs(sim.p.z + 17) > 0.1)
    throw Error("bridge recovery");
  sim.reset();
  sim.p.copy(start);
  sim.checkpoint();
  return count;
});
assert.equal(probes, 72);
console.log("bridge stress", probes);
await walk("d", process.env.DAWN_TEST ? 23 : 42);
await walk("w", process.env.DAWN_TEST ? 125 : 196);
await snap("bridge");
await page.evaluate(() => play.look(-1.25, 0.04));
await snap("train");
await page.evaluate(() => play.look(0, 0.19));
await walk("w", 153);
await page.evaluate(() => play.look(1.56, 0.71));
await snap("river");
await page.evaluate(() => play.look(1.57, 0.527));
await snap("bank");
await page.evaluate(() => play.look(-0.62, -0.034));
await snap("local");
await page.evaluate(() => play.look(0, 0.19));
await walk("w", 167);
await page.evaluate(() => play.look(-0.866, -0.112));
await snap("arrival");
await page.evaluate(() => play.look(0, 0.19));
await walk("w", 77);
await snap("platform");
await check(19);
await page.evaluate(() => play.look(-1.21, -0.18));
await snap("cab");
const cabClearance = await page.evaluate(() =>
  Math.hypot(play.camera.position.x + 1.47, play.camera.position.z + 23),
);
console.log("bridge post clearance", cabClearance);
assert.ok(cabClearance > 0.37);
await page.evaluate(() => play.look(0, 0.19));
await walk("w", 122);
await page.evaluate(() => play.look(1.46, -0.05));
await snap("tickets");
await page.evaluate(() => play.look(0, 0.19));
await walk("w", 108);
await snap("station");
await key("q");
await tick(16);
await check(20);
await walk("a", 62);
await page.keyboard.down("w");
const follow = await page.evaluate(() => {
  const root = play.streetCats.cats[0].root;
  let steps = 0,
    reverse = 0,
    min = Infinity;
  for (let i = 0; i < 45; i++) {
    const old = root.position.clone();
    window.tick(4);
    const diff = old.sub(root.position);
    if (diff.length() > 0.001) {
      steps++;
      if (
        diff.x * Math.sin(root.rotation.y) +
          diff.z * Math.cos(root.rotation.y) <
        0
      )
        reverse++;
    }
    min = Math.min(min, root.position.distanceTo(play.sim.p));
  }
  return { steps, reverse, min };
});
console.log("scouting", follow);
assert.ok(follow.steps > 1 && follow.reverse === 0 && follow.min > 1.14);
await tick(161);
await page.keyboard.up("w");
await snap("sign");
await key("f");
await tick(42);
await check(21);
await walk("d", 40);
await walk("w", 260);
await snap("log");
await walk("w", 130, true);
await snap("forest");
await check(22);
await walk("w", 347);
await tick(70);
const guideCheck = await page.evaluate(() => {
  const root = play.streetCats.cats[0].root,
    a = play.sim.p,
    b = root.position;
  const dist = b.distanceTo(a);
  const facing =
    ((b.x - a.x) * Math.sin(root.rotation.y) +
      (b.z - a.z) * Math.cos(root.rotation.y)) /
    dist;
  return { dist, facing };
});
console.log("guide", guideCheck);
assert.ok(guideCheck.dist >= 1.149 && guideCheck.facing > 0.94);
await snap("hill");
await key("e");
await tick(226);
await page.waitForTimeout(1470);
await snap("end");
await check(23);
assert.ok(await page.locator("#finale").isVisible());
await page.evaluate(() => document.querySelector("#return").click());
await page.evaluate(() => document.querySelector("#demo").click());
await tick(18);
await check(0);
assert.deepEqual(errors, []);
await browser.close();
