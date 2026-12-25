import { extension } from "./street/housing-layout.js";
import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const page = await browser.newPage(process.env.PHONE
  ? {viewport: {width: 844, height: 390}, isMobile: true, hasTouch: true, deviceScaleFactor: 3}
  : {viewport: {width: 1100, height: 700}});
const memory = process.env.HEAP ? await page.context().newCDPSession(page) : null;
const observed = new Set();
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
         if(sample.stage>=2&&sample.stage<=6){
           for(const lane of solids.filter(b=>b.shopper)){
             if(sample.y>lane.top) continue;
             const a=hero.root.rotation.y;
             for(const k of [-.25,0,.19,.39,...(sim.motion.carry?[.54]:[])]){
               const dx=Math.max(0,Math.abs(sample.x-k*Math.sin(a)-lane.x)-lane.w/2);
               const dz=Math.max(0,Math.abs(sample.z-k*Math.cos(a)-lane.z)-lane.d/2);
               const gap=Math.hypot(dx,dz);
               if(gap<.159)throw Error("shopper overlap "+JSON.stringify([sample,lane.index,k,gap]));
               window.closest=Math.min(window.closest??99,gap);
             }
           }
         }
         const cats=away?[hero,others[0]]:[hero,...others];
         for(let i=0;i<cats.length;i++)for(let j=0;j<i;j++){
           const a=cats[i].root, b=cats[j].root;
           const d=Math.hypot(a.position.x-b.position.x,a.position.z-b.position.z);
           if(Math.abs(a.position.y-b.position.y)<0.21 &&
              d<0.225*(a.scale.x+b.scale.x))
             throw Error("Cat overlap "+JSON.stringify([sample,i,j,d]));
         }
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
       for(const c of [hero,...others])if(c.feet.some(b=>!b.position.toArray().every(Number.isFinite)))throw Error("invalid paw pose");
       if(!camera.position.toArray().every(Number.isFinite))throw Error("invalid camera");
       if(${!!process.env.CAMERA} && story.story){
         camera.updateMatrixWorld(true);
         const center=hero.root.position.clone();
         center.y+=.34;
         const {x,y,z}=center.project(camera);
         const sequence=window.composition??=[];
         const turn=sequence.length?camera.quaternion.angleTo(sequence.at(-1).q):0;
         sequence.push({x,y,z,turn,q:camera.quaternion.clone(),visible:hero.root.visible});
       }
       window.paint = () => renderView(away ? outer.scene : scene, camera);
       if(!${!!process.env.FAST})window.paint();`,
      )
      .replace(
        "sim = await setup();",
        "sim = await setup(); window.play={T,airTime,get hideout(){return hideout},get dawn(){return outer.dawnRun},get search(){return outer.search},get crossing(){return outer.crossing},flat,errand,camera,hero,others,target,streetCats,story,get sim(){return sim},cup,scars,cook,resident,scene,solids,look:(w,h)=>{yaw=w;pitch=h}};",
      ),
  });
});
// Exercise the production geometry while retaining development test hooks.
const delivered = new Set();
if (process.env.PACKED) {
  const { readdirSync } = await import("node:fs");
  const models = readdirSync("dist/assets").filter(f=>f.endsWith(".glb"));
  await page.route("**/*.glb", route => {
    const name = new URL(route.request().url()).pathname.split("/").pop().slice(0,-4);
    const packed = models.find(f=>f.startsWith(name+"-"));
    assert.ok(packed, "missing packed model "+name);
    delivered.add(name);
    return route.fulfill({path:"dist/assets/"+packed,contentType:"model/gltf-binary"});
  });
}
if (process.env.MARKET_TEST)
  await page.addInitScript(
    () =>
      localStorage.getItem("caitsith.night.v2") ||
      localStorage.setItem("caitsith.night.v2", "2"),
  );
if (process.env.DAWN_TEST)
  await page.addInitScript(() =>
    localStorage.setItem("caitsith.night.v2", "18"),
  );
if (process.env.HOME_TEST)
  await page.addInitScript(
    () =>
      localStorage.getItem("caitsith.night.v2") ||
      localStorage.setItem("caitsith.night.v2", "7"),
  );
if (process.env.RAIN_TEST)
  await page.addInitScript(() =>
    localStorage.setItem("caitsith.night.v2", "15"),
  );
if (process.env.TRAIL)
  await page.addInitScript(() =>
    localStorage.setItem("caitsith.night.v2", "11"),
  );
await page.goto(process.env.GAME_URL || "http://127.0.0.1:5174");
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
  if (memory && !observed.has(want)) {
    observed.add(want);
    await memory.send("HeapProfiler.collectGarbage");
    const {usedSize, backingStorageSize} = await memory.send("Runtime.getHeapUsage");
    console.log("MEMORY", want, Math.round((usedSize + backingStorageSize) / 1e5) / 10);
  }
}
async function walk(k, n, j = false) {
  await page.keyboard.down(k);
  if (j) await key("Space");
  await tick(n);
  await page.keyboard.up(k);
}
if (!process.env.DAWN_TEST) {
  if (!process.env.RAIN_TEST) {
    if (!process.env.TRAIL) {
      if (!process.env.HOME_TEST) {
        if (!process.env.MARKET_TEST) {
          await tick(12);
          await check(0);
          await key("q");
          assert.equal(
            await page.locator("#sound").getAttribute("aria-pressed"),
            "true",
          );
          await snap("box");
          const stress = await page.evaluate(() => {
            const { sim } = play,
              start = sim.p.clone(),
              dir = start.clone();
            let count = 0;
            for (const [z, limit] of [
              [72.36, 0.6965],
              [67.7, 2.175],
              [38, 4.3],
              [17, 2.97],
            ]) {
              for (const side of [-1, 1])
                for (const slope of [-0.14, 0.14])
                  for (const hop of [false, true]) {
                    if (hop && z > 70) continue; // The cardboard rim is low enough to jump.
                    sim.reset();
                    sim.p.set(0, 0.015, z);
                    dir.set(side, 0, z > 70 ? slope * 0.22 : slope).normalize();
                    for (let i = 0; i < 155; i++) {
                      const angle =
                        (-side * Math.PI) / 2 + Math.sin(i * 0.09) * 0.66;
                      sim.move(dir, 4.25, hop && i === 30, 1 / 90, angle);
                      if (i > 115)
                        sim.separate(
                          dir
                            .clone()
                            .set(sim.p.x - side * 0.58, sim.p.y, sim.p.z),
                          0.86,
                          angle,
                        );
                      if (Math.abs(sim.p.x) > limit - 0.145)
                        throw Error(
                          "wall " +
                            JSON.stringify([z, side, slope, hop, i, sim.p]),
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
          if (process.env.TRIPS) {
            await walkTo(0, 65.15);
            await snap("wool");
          }
          await walkTo(0, 63.1);
          await snap("lane");
          if (process.env.RIGHT) {
            await walkTo(1.33, 59.98);
            await snap("crates");
            for (let i = 0; i < 2; i++) {
              await walk("w", 54, true);
              await tick(38);
              await snap("hop" + i);
            }
            await walkTo(1.08, 56.19);
            await tick(36);
          } else {
            await walkTo(-1.48, 59.52);
            await key("f");
            await snap("scent");
            await walkTo(-1.48, 58.34);
            await snap("paper");
            await key("e");
            await tick(80);
            await walkTo(-1.48, 55.86);
            await snap("pass");
          }
          assert.equal(await page.evaluate(() => play.story.errand), 3);
          await key("q");
          await tick(95);
          await snap("voice");
          assert.ok(
            await page.evaluate(() => play.others[2].root.position.z > 48),
          );
          await walkTo(2.09, 55.96);
          await snap("rack");
          for (let i = 0; i < 2; i++) {
            await walk("w", 54, true);
            await tick(40);
            await snap("ac" + i);
          }
          async function inspectCord(name) {
            const state = await page.evaluate((capture) => {
              const { scene, hero, camera } = play;
              const line = scene.getObjectByName("AlleyLine");
              const grip = scene.getObjectByName("AlleyGrip");
              const v = () => line.position.clone().set(0, 0, 0);
              const top = line.localToWorld(v().setY(0.5));
              const bottom = line.localToWorld(v().setY(-0.5));
              const rim = grip.localToWorld(
                v().setY(grip.geometry.parameters.radius),
              );
              const paw = hero.feet[1].getWorldPosition(v());
              const racks = scene
                .getObjectByName("DeliveryLane")
                .children.filter((o) => o.name.startsWith("Steel"));
              if (capture) {
                const old = camera.clone();
                camera.position.set(-0.24, 1.69, 53.98);
                camera.lookAt(2.2, 2.35, 52.56);
                window.paint();
                camera.copy(old);
              }
              return {
                shutterTop: scene
                  .getObjectByName("AlleyShutter")
                  .localToWorld(v().setY(4.08)).y,
                top: top.distanceTo(v().set(2.2, 3.3, 52.56)),
                bottom: bottom.distanceTo(rim),
                height: grip.position.y,
                contact: paw.distanceTo(grip.position),
                racks: racks.length,
              };
            }, !!process.env.FRAMES);
            console.log(name, state);
            assert.ok(Math.abs(state.shutterTop - 4.08) < 1e-5);
            assert.ok(
              state.top < 0.00001 && state.bottom < 0.00001 && state.racks > 0,
            );
            if (name === "pull") assert.ok(state.contact < 0.025);
            if (name === "released")
              assert.ok(Math.abs(state.height - 1.75) < 0.01);
            if (process.env.FRAMES)
              await page.screenshot({
                path: process.env.FRAMES + "/" + name + ".jpg",
                quality: 96,
              });
          }
          await inspectCord("hanging");
          await key("e");
          await tick(26);
          await inspectCord("pull");
          await tick(134);
          await inspectCord("released");
          assert.equal(await page.evaluate(() => play.story.errand), 5);
          await snap("open");
          await walkTo(0, extension + 34.7);
          await walkTo(0, extension + 34.7);
          await snap("gate");
          await page.evaluate(() => play.look(0, -0.134));
          await snap("neon");
          await page.evaluate(() => play.look(0, 0.045));
          await walkTo(0, extension + 31.4);
        }
        await tick(12);
        await check(2);
        await snap("avenue");
        const crowd = () =>
          page.evaluate(() =>
            play.solids.filter((o) => o.dynamic && o.speed).map((o) => o.z),
          );
        // Check the actual eye bones, not just the parent Euler angle.
        const headings = await page.evaluate(() => {
          return [0, 1, 2, 3].map((i) => {
            const root = play.scene.getObjectByName("MarketGuest" + i);
            const id = i === 0 || i === 3 ? "Home" : "Walk";
            const point = (name) =>
              root
                .getObjectByName(id + name)
                .getWorldPosition(root.position.clone());
            const face = point("Eye1")
              .add(point("Eye-1"))
              .multiplyScalar(0.5)
              .sub(point("Head"));
            return face.z * Math.cos(root.rotation.y);
          });
        });
        assert.ok(headings.every((value) => value > 0));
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
        if (process.env.PLATE) {
          await walkTo(-1.35, 36.96);
          await snap("saucer");
          await key("e");
          await tick(93);
        } else {
          for (
            let i = 0;
            i < 22 && (await page.evaluate(() => play.errand.working));
            i++
          )
            await tick(12);
          await key("q");
        }
        await tick(70);
        await snap("offer");
        await tick(65);
        await walkTo(-1.68, 37.8);
        await snap("fish");
        await key("e");
        await tick(82);
        await snap("carry");
        await check(4);
        await key("q");
        await tick(3);
        assert.ok(
          await page.evaluate(
            () => play.errand.carrying && play.errand.fish.visible,
          ),
        );
        await key("e");
        await tick(82);
        await key("f");
        await tick(9);
        await snap("dropped");
        assert.equal(await page.evaluate(() => play.errand.state), "ground");
        await key("e");
        await tick(82);
        assert.equal(await page.evaluate(() => play.errand.state), "carry");
        await page.evaluate(() => play.look(-1.23, -0.025));
        await snap("muzzle");
        await page.evaluate(() => play.look(0, 0.045));
        if (process.env.PLATE) {
          await walkTo(-1.68, 38.57);
          await walkTo(-2.62, 38.57);
          await snap("stairsToAwning");
          for (let i = 0; i < 3; i++) {
            await walk("s", 50, true);
            await tick(49);
            await snap("awning" + i);
            assert.ok(
              (await page.evaluate(() => play.sim.p.y)) > 0.5 * (i + 1),
            );
          }
          await walk("d", 114);
          await tick(48);
          await snap("awningLand");
        } else {
          await walkTo(-0.05, 37.84);
          await walk("s", 87);
          await snap("crowd");
          await walkTo(0.26, 42.19);
        }
        await snap("return");
        console.log(
          "crowd clearance",
          await page.evaluate(() => window.closest),
        );
        assert.ok(
          await page.evaluate(
            () => play.errand.fish.visible && play.sim.p.z > 40.7,
          ),
        );
        const savedHour = await page.evaluate(() => play.story.hour);
        if (!process.env.PLATE) {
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
        }
        await walkTo(0.75, extension + 28.04);
        await tick(100);
        await check(4);
        await key("e");
        await tick(250);
        await check(5);
        for (
          let i = 0;
          i < 21 && (await page.evaluate(() => play.errand.state === "relay"));
          i++
        )
          await tick(41);
        await snap("relay");
        console.log(
          "kitten arrival",
          await page.evaluate(() =>
            play.others.map((c) => c.root.position.toArray()),
          ),
        );
        assert.equal(await page.evaluate(() => play.errand.state), "done");
        await walkTo(-0.08, extension + 19.1);
        await snap("soba");
        await check(5);
        await key("e");
        await tick(245);
        await check(6);
        if (process.env.CARE) {
          await key("c");
          assert.ok(await page.locator("#slowBlink").isVisible());
          await page.evaluate(() =>
            document.querySelector("#slowBlink").click(),
          );
          await tick(188);
          await key("z");
          await tick(210);
          await key("c");
          console.log("social", await page.innerText("#lifePanel"));
          const social = await page.evaluate(
            () =>
              JSON.parse(localStorage.getItem("caitsith.night.v2.hour")).life,
          );
          assert.ok(
            Object.keys(social.memories).some((k) => k.endsWith("/まばたき")),
          );
          assert.ok(
            Object.keys(social.memories).some((k) => k.endsWith("/昼寝")),
          );
          await key("c");
          await key("z");
        }
        await walkTo(0.1, extension + 14.34);
        await walkTo(1.78, extension + 14.34);
        await snap("exit");
        await check(6);
        await key("e");
        await tick(260);
        await check(7);
        await snap("blind");
        await walkTo(0.08, extension + 10.85);
        await snap("through");
        assert.ok(
          await page.evaluate(() => {
            let found = 0;
            play.scene.traverse((o) => {
              if (o.name.startsWith("Back_lane_") && !o.visible) found++;
            });
            return (
              found >= 3 && !play.scene.getObjectByName("DemoCafe").visible
            );
          }),
        );
      }
      await tick(18);
      // On the uninterrupted long route, use the normal nap control to
      // restore the same walking speed as the checkpoint run.
      if (process.env.PLATE) {
        await key("z");
        await tick(420);
        await key("z");
      }
      await walkTo(0, 19.48);
      await snap("homes");
      await walkTo(0, 13.13);
      await snap("stairFront");
      await page.evaluate(() => play.look(-0.68, -0.245));
      await snap("facade");
      await page.evaluate(() => play.look(0, 0.11));
      // Demo cardboard must not create an action in the residential street.
      assert.equal(
        await page.evaluate(() => {
          const start = play.sim.p.clone();
          try {
            play.sim.p.set(1.12, 0.007, 2.86);
            return play.target().includes("爪");
          } finally {
            play.sim.p.copy(start);
          }
        }),
        false,
      );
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
      const attachments = await page.evaluate(() => {
        const towel = play.scene.getObjectByName("BalconyTowel");
        const geometry = towel.children[0].geometry;
        const pos = geometry.attributes.position;
        const row = geometry.parameters.widthSegments + 1;
        const pin = Array.from({ length: row }, (_, i) =>
          Math.hypot(pos.getY(i) - 0.715, pos.getZ(i)),
        );
        return { pin: Math.max(...pin), mug: play.cup.position.toArray() };
      });
      assert.ok(attachments.pin < 0.007);
      assert.ok(
        Math.hypot(
          ...attachments.mug.map((n, i) => n - [5.12, 2.9313, -4.578][i]),
        ) < 0.0001,
      );
      await page.evaluate(() => play.look(0, 0.16));
      if (process.env.CUP_TEST) {
        await walk("a", 24, true);
        await tick(73);
        await snap("rail");
      }
      assert.match(
        await page.evaluate(() => play.target()),
        process.env.CUP_TEST ? /手すり/ : /植木鉢/,
      );
      await key("e");
      await tick(155);
      await snap("inside");
      await tick(8);
      await check(8);
      if (process.env.CUP_TEST) {
        await walkTo(5.06, -5.27);
      } else {
        await walkTo(5.92, -5.05);
        await walkTo(5.92, -5.05);
      }
      await tick(12);
      await check(8);
      await key("e");
      await tick(205);
      await check(9);
      assert.equal(
        await page.evaluate(() => play.story.escape),
        process.env.CUP_TEST ? "window" : "roof",
      );
      await snap("reaction");
      await key("e");
      await tick(70);
      await snap("decision");
      await tick(442);
      await snap("exitReady");
      assert.equal(
        await page.evaluate(() => play.story.trust),
        !process.env.CUP_TEST,
      );
      await check(9);
      assert.equal(await page.evaluate(() => play.story.response), true);
      if (process.env.RESUME_ROOM) {
        await page.reload();
        await page.waitForFunction(
          () => !document.querySelector("#story").disabled,
          undefined,
          { polling: 100 },
        );
        await page.evaluate(() => document.querySelector("#story").click());
        await tick(15);
        await check(9);
        assert.equal(await page.evaluate(() => play.story.response), true);
        assert.equal(
          await page.evaluate(() => play.story.escape),
          process.env.CUP_TEST ? "window" : "roof",
        );
        await page.evaluate(() => play.look(0, 0.16));
      }
      if (process.env.CUP_TEST) {
        await walkTo(2.29, -5.26);
        await snap("freshAir");
        await check(10);
        for (let i = 0; i < 3; i++) {
          await walk("w", 60, true);
          await tick(35);
        }
        await walk("w", 37);
      } else {
        await walkTo(5.13, -5.18);
        await walk("w", 46, true);
        await tick(52);
        await snap("stool");
        await key("e");
        await tick(134);
        await snap("latch");
        assert.ok(await page.evaluate(() => play.story.unlatched));
        await walk("w", 47, true);
        await tick(51);
        await snap("middle");
        await walk("d", 48, true);
        await tick(49);
        await snap("top");
        await key("e");
        await tick(145);
        await snap("sky");
        await check(10);
        await walkTo(2.19, -6.36);
        await snap("roofCross");
        await walkTo(2.19, -10.12);
        await tick(40);
        await snap("roofDrop");
      }
      await check(10);
      if (process.env.CUP_TEST) {
        await key("z");
        await tick(360);
        await key("z");
      }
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
    // Check both seams at a crawl and a sprint. A single tested walking
    // speed previously missed sticking at the top and airborne descents.
    await page.evaluate(async () => {
      const { fireEscape, treadHeight } = await import("/street/roof-run.js");
      const { sim } = play;
      const saved = sim.p.clone();
      for (const speed of [1, 2.35, 3.55, 4.25]) {
        for (const sign of [-1, 1]) {
          const from = sign === 1 ? fireEscape.start - .55 : fireEscape.end + .7;
          const to = sign === 1 ? fireEscape.end + .5 : fireEscape.start - .55;
          sim.reset();
          sim.p.set(0, fireEscape.height(from) + .009, from);
          sim.checkpoint();
          const dir = sim.p.clone().set(0, 0, sign);
          for (let j = 0; j < 1500 && sign * (to - sim.p.z) > 0; j++) {
            sim.move(dir, speed, false, 1 / 90);
            if (sim.motion.air > .05 ||
                Math.abs(sim.p.y - fireEscape.height(sim.p.z)) > .07)
              throw Error("stair contact " + JSON.stringify([speed, sign, sim.p]));
          }
          if (sign * (to - sim.p.z) > 0 || Math.abs(sim.p.y - treadHeight(to)) > .04)
            throw Error("stair seam " + JSON.stringify([speed, sign, sim.p]));
        }
      }
      sim.reset();
      sim.p.copy(saved);
      sim.checkpoint();
    });
    await walkTo(-5.68, 52);
    await page.evaluate(() => play.look(1.57, 1.06));
    await snap("roads");
    await page.evaluate(() => play.look(0, 0.19));
    await walkTo(0, 52);
    for (let i = 0; i < 6; i++) {
      if (i === 2 && process.env.SHELTER) await walkTo(1.38, 40.67);
      if (i === 3 && process.env.SHELTER) await walkTo(0, 33.65);
      await walk("w", i === 0 ? 106 : 240);
      await snap("lip" + i);
      if (i === 2) {
        const waitWind = async (high) =>
          page.evaluate((high) => {
            for (let n = 0; n < 110; n++) {
              if (high ? play.crossing.wind > 0.86 : play.crossing.wind < 0.17)
                return;
              window.tick(6);
            }
            throw Error("no wind change");
          }, high);
        await waitWind(true);
        await snap("gust");
        if (!process.env.SHELTER) {
          await walk("w", 25, true);
          assert.ok(
            await page.evaluate(
              () => !play.sim.motion.air && play.sim.p.z > 35.8,
            ),
          );
          await waitWind(false);
          await snap("lull");
        }
      }
      if (i === 5) {
        await walk("w", 88, true);
        await tick(25);
        assert.ok(
          await page.evaluate(
            () => play.sim.p.z > 17.2 && play.others[0].root.position.z > 17.2,
          ),
        );
        await walkTo(1.05, 18.55);
        await snap("reel");
        await key("e");
        await tick(78);
        await snap("release");
        assert.ok(
          await page.evaluate(
            () => !play.crossing.open && play.others[0].root.position.z > 17,
          ),
        );
        await tick(80);
        assert.ok(await page.evaluate(() => play.crossing.open));
        assert.ok(
          await page.evaluate(
            () =>
              JSON.parse(localStorage.getItem("caitsith.night.v2.hour"))
                .lowered,
          ),
        );
        if (process.env.SHELTER) {
          await key("r");
          await tick(18);
          assert.ok(
            await page.evaluate(() => play.crossing.open && play.sim.p.z < 19),
          );
        } else await walkTo(0.32, 18.55);
        await walk("w", 79);
        await snap("deck");
        assert.ok(
          await page.evaluate(
            () =>
              Math.abs(play.sim.p.x) < 1 &&
              !play.sim.motion.air &&
              Math.abs(
                play.hero.root.position.y -
                  (5.156 - (0.64 * (16.85 - play.sim.p.z)) / 0.9),
              ) < 0.045 &&
              play.sim.p.y > 4.48 &&
              play.sim.p.y < 5.19 &&
              play.sim.p.z < 16.86 &&
              play.sim.p.z > 15.9,
          ),
        );
        await walk("w", 39);
        await tick(27);
        await snap("landing");
        await check(14);
        const sides = await page.evaluate(() => {
          const { sim } = play,
            start = sim.p.clone(),
            dir = start.clone();
          let count = 0;
          for (const side of [-1, 1])
            for (const jump of [false, true])
              for (const z of [16.08, 16.45, 16.73]) {
                sim.reset();
                sim.p.set(0, 5.19 - (0.64 * (16.85 - z)) / 0.9, z);
                sim.checkpoint();
                dir.set(side, 0, 0);
                for (let k = 0; k < 92; k++) {
                  sim.move(dir, 4.25, jump && k === 9, 1 / 90);
                  if (
                    Math.abs(sim.p.x) > 1 ||
                    sim.p.y < 4.48 ||
                    sim.p.z > 17.3 ||
                    sim.p.z < 15.5
                  )
                    throw Error(
                      "inspection panel edge " + JSON.stringify(sim.p),
                    );
                }
                count++;
              }
          sim.reset();
          sim.p.copy(start);
          sim.checkpoint();
          return count;
        });
        console.log("panel stress", sides);
        continue;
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
  } else {
    await tick(16);
    await walkTo(0, 2.2);
  }
  await snap("rain");
  await check(15);
  const phase = async (expected) =>
    assert.equal(await page.evaluate(() => play.search.phase), expected);
  await key("e");
  await tick(29);
  await snap("shake");
  await phase("drying");
  await tick(89);
  await check(16);
  if (process.env.PIPE)
    await page.evaluate(() => document.querySelector("#sound").click());
  await key("q");
  await tick(75);
  await phase("passing");
  await snap("rumble");
  await tick(135);
  await phase("pools");
  await snap("echo");
  await walk("w", 96, true);
  await tick(21);
  assert.ok(await page.evaluate(() => play.sim.p.z >= -0.21));
  await phase("pools");
  const side = await page.evaluate(() => play.search.side);
  await walkTo(-side * 0.68, 0.46);
  await key("e");
  await tick(55);
  await phase("pools");
  await walkTo(side * 0.68, 0.46);
  await snap("ripples");
  await key("e");
  await tick(60);
  await phase("choice");
  if (process.env.PIPE) {
    await walkTo(0.7, -1.48);
    await snap("pipe");
    await walk("w", 54, true);
    await tick(40);
    await snap("balance");
    await walk("w", 132);
    await tick(44);
    await snap("dry");
    assert.equal(await page.evaluate(() => play.search.route), "pipe");
    await key("r");
    await tick(25);
    await phase("found");
    assert.ok(
      await page.evaluate(
        () => play.search.route === "pipe" && play.sim.p.z < -6.1,
      ),
    );
    await walkTo(0.29, -7.42);
  } else {
    // Approach within paw reach even when crossing from the far puddle.
    await walkTo(-0.68, -1.72);
    await snap("grate");
    assert.match(
      await page.evaluate(() => play.search.action(play.sim.p) ?? ""),
      /排水口/,
    );
    await key("e");
    await tick(44);
    await snap("paper");
    await tick(115);
    await snap("tracks");
    assert.equal(await page.evaluate(() => play.search.route), "drain");
    assert.ok(await page.evaluate(() => play.story.rainRoute === "drain"));
    await walkTo(-0.46, -6.47);
    await walkTo(0.29, -7.55);
  }
  await snap("pair");
  await phase("found");
  if (process.env.PIPE)
    await page.evaluate(() => document.querySelector("#sound").click());
  await key("e");
  await tick(94);
  await snap("rest");
  await tick(160);
  await check(17);
  await walkTo(0.19, -6.42);
  if (process.env.TRIPS) await snap("cans");
  await walkTo(-1.02, -6.49);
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
  if (process.env.LOD && ["market", "inside"].includes(name)) {
    const stats = await page.evaluate(() => {
      let reduced = 0;
      play.cook.parent.traverse(o => {
        const g = o.geometry;
        if (g?.userData.distanceIndices?.some(level => level.index === g.index)) reduced++;
      });
      return { reduced, interior: play.cup.parent?.visible };
    });
    if (name === "market") {
      assert.ok(stats.reduced > 0, "No distant crowd indices in use. Check Vite configuration and restart the dev server.");
      // A deferred room may still be loading.
      assert.notEqual(stats.interior, true);
    } else assert.equal(stats.interior, true);
    console.log("street LOD", name, stats);
  }
  if (process.env.LOD && ["hill","seated"].includes(name)) {
    const grass = await page.evaluate(() => {
      const counts = {near:0, far:0};
      play.hero.root.parent.traverse(o => {
        if(o.name === "Meadow blades")
          counts[o.geometry.index.count === 12 ? "far" : "near"] += o.count;
      });
      return counts;
    });
    console.log("meadow LOD",name,grass);
    assert.equal(grass.near + grass.far,46000);
    assert.ok(grass.near && grass.far);
  }
  if (process.env.CAMERA) {
    // Limit checks to continuous shots without manual cuts or crawl mode.
    const frames = await page.evaluate(() => {
      const samples = window.composition || [];
      window.composition = [];
      return samples.map(({ x, y, z, turn, visible }) => ({ x, y, z, turn, visible }));
    });
    if (["relay", "sky", "lip2", "deck", "pier", "noses", "seated"].includes(name)) {
      assert.ok(frames.length, name + " camera samples missing");
      for (const { x, y, z, turn, visible } of frames) {
        assert.ok(
          visible && Math.abs(x) < 1 && Math.abs(y) < 1 && Math.abs(z) < 1,
          name + " lost player " + JSON.stringify({ x, y, z, visible }),
        );
        assert.ok(turn < Math.PI / 3, name + " sudden camera turn " + turn);
      }
    }
  }
  if (process.env.MOTION) {
    const { checkMotion } = await import("./motion-test.mjs");
    await checkMotion(page, name);
  }
  if (process.env.CONTACT) {
    const { checkContacts } = await import("./contact-test.mjs");
    await checkContacts(page, name);
  }
  if (process.env.TRIPS) {
    const spot = name === "landing" && point[0] === 7 ? "floor" : name;
    if (
      [
        "wool",
        "gate",
        "avenue",
        "soba",
        "stairFront",
        "floor",
        "plants",
        "roads",
        "lip4",
        "pier",
        "cans",
        "tickets",
        "sign",
      ].includes(spot)
    ) {
      const btn = page.locator("#side");
      console.log("side", spot, await btn.innerText());
      assert.ok(await btn.isVisible(), spot);
      await key("p");
      await tick(12);
      if (["gate", "lip4", "sign"].includes(spot)) {
        console.log(await page.innerText("#tag"));
        await page.screenshot({ path: "/tmp/tr-secret-" + spot + ".jpg" });
        await walk("w", 51);
        await tick(24);
        for (let j = 0; j < 2; j++) {
          await walk("w", 42, true);
          await tick(54);
          console.log(
            "shelf",
            await page.evaluate(() => play.hideout.sim.p.toArray()),
          );
        }
        assert.ok(
          await page.locator("#action.ready").count(),
          "treasure " + spot,
        );
        await key("e");
        await tick(15);
        await key("p");
        await tick(4);
        assert.ok(
          Math.abs(point[3] - (await page.evaluate(() => play.sim.p.z))) < 0.1,
        );
      }
      if (["soba", "cans"].includes(spot)) {
        await tick(250);
        await key("2");
        await tick(250);
        for (const k of spot === "soba" ? "132" : "3121") await key(k);
        assert.ok(await page.locator("#melody").isHidden());
      }
    }
  }
  if (
    process.env.BOOK &&
    [
      "lane",
      "gate",
      "avenue",
      "market",
      "homes",
      "gallery",
      "roads",
      "reel",
      "girders", // The wheel bell is at ground level after the last stair.
      "boxes",
      "platform",
      "forest",
    ].includes(name)
  ) {
    assert.ok(await page.locator("#pickBell").isVisible(), name + " bell");
    if (name === "lane")
      await page.evaluate(() => document.querySelector("#pickBell").click());
    else await key("x");
    assert.ok(await page.locator("#pickBell").isHidden());
    await key("x");
    console.log(
      "bells",
      await page.evaluate(
        () => JSON.parse(localStorage.getItem("caitsith.notebook.v1")).found,
      ),
    );
  }
  if (
    process.env.FRAMES &&
    [
      "box",
      "gate",
      "market",
      "midstep",
      "entry",
      "lip2",
      "pier",
      "river",
      "station",
      "sign",
      "lane",
      "avenue",
      "inside",
      "roads",
      "rain",
      "forest",
      "seated",
      "grill",
      "platform",
      "stairFront",
      "ripples",
      "deck",
      "rack",
      "carry",
      "fish",
      "offer",
      "facade",
      "window",
      "balcony",
      "reaction",
      "latch",
      "reel",
      "release",
      "girders",
      "pipe",
      "bridge",
      "train",
      "tickets",
      "hill",
      "noses",
    ].includes(name)
  ) {
    const maskView = {
      market: "MarketGuest0",
      offer: "Cook",
      reaction: "Home",
    }[name];
    if (maskView) {
      await page.evaluate((id) => {
        const camera = play.camera,
          old = camera.clone();
        const root = play.scene.getObjectByName(id);
        const head = root.getObjectByName(
          id === "Cook" ? "CookHead" : "HomeHead",
        );
        const local = (...xyz) =>
          head.localToWorld(camera.position.clone().set(...xyz));
        camera.position.copy(local(id === "Cook" ? -0.14 : 0.16, -0.03, 0.61));
        camera.fov = 38;
        camera.updateProjectionMatrix();
        camera.lookAt(local(0, 0.061, 0.064));
        window.paint();
        camera.copy(old);
      }, maskView);
      await page.screenshot({
        path: process.env.FRAMES + "/" + name + "-mask.jpg",
        quality: 96,
      });
    }
    const close = {
      lane: [-0.48, 1.04, 59.91, -2.15, 0.87, 58.93],
      rack: [1.35, 0.73, 56.03, 2.05, 0.34, 54.65],
      reaction: [3.01, 3.42, -5.52, 4.41, 2.87, -6.31],
      reel: [1.31, 5.92, 19.1, 1.89, 5.67, 18.55],
      bridge: [0.98, 0.75, -15.57, 0.67, 0.68, -16.76],
      ripples: [-0.49, 0.83, -2.04, 0.55, 0.36, -2.52],
      fish: [-2.32, 0.26, 38.03, -2.32, 0.039, 37.83],
      window: [1.94, 3.07, -3.68, 2.58, 2.88, -4.01],
      inside: [5.49, 3.15, -4.53, 4.78, 3.07, -3.81],
      sign: [0, 0.46, -37.88, 1.49, 0.19, -39.51],
      hill: [0.49, 0.28, -53.62, 1.16, 0.105, -54.14],
    }[name];
    if (close) {
      await page.evaluate((coords) => {
        const camera = play.camera,
          old = camera.clone();
        camera.position.set(...coords.slice(0, 3));
        camera.lookAt(...coords.slice(3));
        window.paint();
        camera.copy(old);
      }, close);
      await page.screenshot({
        path:
          process.env.FRAMES +
          "/" +
          name +
          (["window", "inside", "sign", "hill"].includes(name)
            ? "-leaves.jpg"
            : "-prop.jpg"),
        quality: 96,
      });
    }
    await page.evaluate(() => window.paint());
    await page.screenshot({
      path: process.env.FRAMES + "/" + name + ".jpg",
      quality: 96,
    });
  }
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
await walk("w", 145, true);
await tick(60);
await snap("hatch");
assert.ok(
  await page.evaluate(() => play.sim.p.z > -16.75 && !play.dawn.called),
);
await key("q");
await tick(170);
await snap("answer");
await walk("w", 77);
await page.evaluate(() => play.look(1.56, 0.71));
await snap("river");
await page.evaluate(() => play.look(1.57, 0.527));
await snap("bank");
await page.evaluate(() => play.look(-0.62, -0.034));
await snap("local");
await page.evaluate(() => play.look(0, 0.19));
await walk("w", 106);
await tick(86);
await snap("pedal");
assert.ok(await page.evaluate(() => play.dawn.ready));
await walk("w", 88);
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
await walkTo(0.71, -27.25);
await page.evaluate(() => play.look(1.46, -0.05));
await snap("tickets");
await page.evaluate(() => play.look(0, 0.19));
await walkTo(0.83, -30.32);
await tick(80);
await snap("station");
await key("f");
await tick(58);
if (process.env.MOTION) {
  const { checkMotion } = await import("./motion-test.mjs");
  await checkMotion(page, "dwell");
}
await check(20);
await walkTo(-0.28, -30.32);
await walkTo(-0.28, -32.92);
await walkTo(process.env.FENCE ? 1.55 : -1.34, -32.92);
await page.keyboard.down("w");
const follow = await page.evaluate(() => {
  const root = play.streetCats.cats[0].root;
  let steps = 0,
    reverse = 0,
    min = Infinity;
  for (let i = 0; i < 34; i++) {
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
await page.keyboard.up("w");
await tick(22);
await snap("fork");
assert.equal(await page.evaluate(() => play.dawn.path), null);
await key("f");
await tick(62);
await walk("w", 62);
await tick(22);
assert.equal(
  await page.evaluate(() => play.dawn.path),
  process.env.FENCE ? "fence" : "hall",
);
await walkTo(-1.03, -38.74);
await snap("sign");
await key("f");
await tick(42);
await check(21);
await walkTo(-1.02, -42.26);
await tick(320);
const landing = await page.evaluate(() =>
  play.others[0].root.position.toArray(),
);
console.log("Stopped at log", landing);
assert.ok(landing[1] < 0.02 && landing[2] < -46.55);
if (!process.env.FENCE) {
  await key("q");
  await tick(65);
  assert.ok(await page.evaluate(() => play.dawn.guided));
}
await walk("w", 115);
await snap("log");
await walk("w", 130, true);
await snap("forest");
await check(22);
await walkTo(-0.22, -55.66);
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
await tick(126);
await snap("noses");
await tick(360);
await snap("seated");
await check(22);
assert.ok(
  await page.evaluate(
    () => play.dawn.settled && document.querySelector("#finale").hidden,
  ),
);
await key("z");
await tick(246);
await page.waitForTimeout(1470);
await snap("end");
await check(23);
const snapshot = await page.evaluate(
  () => JSON.parse(localStorage.getItem("caitsith.night.v2.hour")).life,
);
console.log("life at dawn", snapshot);
assert.ok(snapshot.bonds["スミ"] >= 40);
if (
  !process.env.DAWN_TEST &&
  !process.env.RAIN_TEST &&
  !process.env.TRAIL &&
  !process.env.HOME_TEST
) {
  assert.ok(
    snapshot.bonds["ハチ"] >= 40 &&
      snapshot.bonds["ムギ"] >= 40 &&
      snapshot.bonds["店主"] > 0,
  );
  if (process.env.PLATE) assert.ok(snapshot.bonds["店主"] >= 40);
}
assert.ok(await page.locator("#finale").isVisible());
if (process.env.BOOK) {
  await page.evaluate(() => document.querySelector("#endBook").click());
  const counts = await page.locator("#bookTabs em").allTextContents();
  console.log(counts);
  assert.deepEqual(counts.slice(0, 3), ["3/3", "12/12", "12/12"]);
  if (process.env.PLATE && process.env.CARE && !process.env.CUP_TEST)
    assert.equal(counts[3], "10/10");
  for (const tab of [0, 1, 2, 3]) {
    await page.evaluate(
      (i) => document.querySelector("#bookTabs").children[i].click(),
      tab,
    );
    if (!tab)
      await page.evaluate(() =>
        Promise.all(
          [...document.querySelectorAll("#bookBody img")].map((image) =>
            image.decode(),
          ),
        ),
      );
    await page.screenshot({ path: "/tmp/tr-book" + tab + ".jpg" });
  }
  await page.evaluate(() => document.querySelector("#resume").click());
}
await page.evaluate(() => document.querySelector("#roam").click());
await walk("a", 54);
assert.ok(await page.evaluate(() => !play.dawn.ending && play.sim.p.x < -0.45));
await page.evaluate(() => document.querySelector("#backTitle").click());
if (process.env.TRIPS) {
  const save = () =>
    page.evaluate(() => localStorage.getItem("caitsith.night.v2.hour"));
  const before = await save();
  await page.evaluate(() => document.querySelector("#wander").click());
  assert.equal(await page.locator("#bookTabs em").nth(4).innerText(), "6/6");
  await page.screenshot({ path: "/tmp/tr-detours.jpg" });
  for (let i = 0; i < 10; i++) {
    if (i) await key("l");
    // Only intentional map jumps reset the continuous-clock baseline.
    await page.evaluate(() => {
      window.lastSample = null;
    });
    await page.evaluate(
      (i) => document.querySelector('[data-stop="' + i + '"]').click(),
      i,
    );
    await tick(28);
    await check([7, 7, 7, 8, 14, 14, 23, 23, 23, 23][i]);
    assert.ok(await page.evaluate(() => play.story.exploring));
    await walk("w", 15);
    assert.ok(
      await page.evaluate(
        () => Number.isFinite(play.sim.p.y) && play.sim.p.y >= 0,
      ),
    );
    assert.equal(await save(), before);
  }
  await page.evaluate(() => {
    window.lastSample = null;
    document.querySelector("#backTitle").click();
  });
}
await page.evaluate(() => document.querySelector("#demo").click());
await tick(18);
await check(0);
if (process.env.PACKED) {
  console.log("packed models",delivered.size);
  for(const name of ["hero","Sumi","Hachi","Mugi","Dawn","Underpass","Railcar"])
    assert.ok(delivered.has(name),name+" was not loaded from dist");
}
assert.deepEqual(errors, []);
await browser.close();
