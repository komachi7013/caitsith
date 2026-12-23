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
await page.goto(new URL("./Caitsith.html", import.meta.url).href);
await page.waitForFunction(
  () => !document.querySelector("#demo").disabled,
  undefined,
  { polling: 100 },
);
await page.evaluate(() => document.querySelector("#demo").click());
await page.waitForFunction(
  () => !document.querySelector("#notice").textContent,
  undefined,
  { polling: 100, timeout: 20000 },
);
await page.evaluate(() => window.tick(9));
await page.screenshot({ path: "/tmp/standalone.jpg" });
console.log("Standalone loaded");
const pose = async (name, frames) => {
  await page.evaluate((n) => window.tick(n), frames);
  await page.screenshot({ path: "/tmp/" + name + ".jpg" });
};
await page.mouse.move(495, 280);
await page.mouse.wheel(0, -360);
await page.keyboard.down("ArrowLeft");
await pose("side", 60);
await pose("front", 60);
await page.keyboard.up("ArrowLeft");
await page.keyboard.down("ArrowRight");
await page.evaluate(() => window.tick(60));
await page.keyboard.up("ArrowRight");
await page.keyboard.down("d");
await pose("walk", 22);
await page.keyboard.press("Space");
await pose("launch", 8);
await pose("flight", 22);
await pose("landing", 44);
await page.keyboard.up("d");

if (process.env.CAPTURE) {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.reload();
  await page.waitForFunction(
    () => !document.querySelector("#demo").disabled,
    undefined,
    { polling: 100 },
  );
  await page.evaluate(() => document.querySelector("#demo").click());
  await page.waitForFunction(
    () => !document.querySelector("#notice").textContent,
    undefined,
    { polling: 100 },
  );
  await page.addStyleTag({
    content: "header,nav,footer,#hint,#notice{display:none!important}",
  });
  await page.evaluate(() => {
    window.tick(12);
    document
      .querySelector("canvas")
      .dispatchEvent(new WheelEvent("wheel", { deltaY: -420 }));
  });
  await page.keyboard.down("ArrowLeft");
  await page.evaluate(() => window.tick(120));
  await page.keyboard.up("ArrowLeft");
  for (let i = 0; i < 226; i++) {
    if (i === 156) {
      await page.keyboard.press("r");
      await page.evaluate(() =>
        document
          .querySelector("canvas")
          .dispatchEvent(new WheelEvent("wheel", { deltaY: 420 })),
      );
      await page.keyboard.down("w");
      await page.evaluate(() => window.tick(225));
      await page.keyboard.up("w");
      await page.keyboard.down("d");
      await page.evaluate(() => window.tick(80));
      await page.keyboard.up("d");
      await page.evaluate(() => window.tick(20));
    }
    if (i === 159 || i === 191) {
      await page.keyboard.down("w");
      await page.keyboard.press("Space");
    }
    if (i === 179 || i === 211) await page.keyboard.up("w");
    if (i === 18)
      await page.evaluate(() =>
        document
          .querySelector("canvas")
          .dispatchEvent(new WheelEvent("wheel", { deltaY: 160 })),
      );
    if (i === 19) await page.keyboard.down("ArrowRight");
    if (i === 39) {
      await page.keyboard.up("ArrowRight");
      await page.keyboard.down("d");
      await page.keyboard.down("ControlLeft");
    }
    if (i === 73) await page.keyboard.up("ControlLeft");
    if (i === 90) await page.keyboard.press("Space");
    if (i === 141) await page.keyboard.up("d");
    await page.evaluate((n) => window.tick(n), i >= 90 && i < 131 ? 2 : 3);
    await page.screenshot({
      path: "/tmp/caitsith-hero-" + i + ".jpg",
      quality: 95,
    });
  }
}
if (process.env.STREET) {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.reload();
  await page.waitForFunction(
    () => !document.querySelector("#demo").disabled,
    undefined,
    { polling: 100 },
  );
  await page.evaluate(() => document.querySelector("#demo").click());
  await page.waitForFunction(
    () => !document.querySelector("#notice").textContent,
    undefined,
    { polling: 100 },
  );
  await page.addStyleTag({
    content: "header,nav,footer,#notice,#hint{display:none!important}",
  });
  const hold = async (key, n) => {
    await page.keyboard.down(key);
    await page.evaluate((n) => window.tick(n), n);
    await page.keyboard.up(key);
  };
  const pan = async (x, y) => {
    await page.evaluate(
      ([x, y]) => {
        window.onpointermove({ movementX: x, movementY: y });
      },
      [x, y],
    );
  };
  const key = page.keyboard;
  const tick = async (n) => page.evaluate((n) => window.tick(n), n);
  const mouse = page.mouse;
  await tick(9);
  await mouse.move(400, 240);
  await mouse.down();
  await pan(0, -36);
  for (let i = 0; i < 303; i++) {
    if (i === 14) await key.down("w");
    if (i === 55) await key.up("w");
    if (i === 57) {
      await key.press("v");
      await pan(-214, -55);
    }
    if (i >= 57 && i < 119) await pan(-2.33, 1.56);
    if (i === 119) {
      await key.press("r");
      await tick(14);
      await hold("w", 98);
      await pan(0, 8);
    }
    if (i === 124) await key.down("w");
    if (i === 158) await key.up("w");
    if (i === 161) {
      await key.press("r");
      await tick(13);
      await hold("w", 194);
      await hold("d", 33);
      await pan(123, -23);
    }
    if (i > 161 && i < 220) await pan(-1.06, -1.26);
    if (i === 220) {
      await key.press("r");
      await key.press("v");
      await tick(12);
      await hold("w", 225);
      await hold("d", 80);
      await tick(20);
    }
    if (i === 222 || i === 250) {
      await key.down("w");
      await key.press("Space");
    }
    if (i === 242 || i === 270) await key.up("w");
    if (i > 275) await pan(-1.76, -1.94);
    await tick(3);
    await page.screenshot({ path: "/tmp/tsukimi-" + i + ".jpg", quality: 94 });
  }
  await mouse.up();
  await page.setViewportSize({ width: 1100, height: 700 });
}

await page.goto(process.env.GAME_URL || "http://127.0.0.1:5174");
await page.waitForFunction(
  () => !document.querySelector("#demo").disabled,
  undefined,
  { polling: 100 },
);
await page.evaluate(() => document.querySelector("#demo").click());
await page.waitForFunction(
  () => !document.querySelector("#notice").textContent,
  undefined,
  { polling: 100 },
);
const tick = (n) => page.evaluate((n) => window.tick(n), n);
await tick(9);
await page.screenshot({ path: "/tmp/alley.jpg" });
await page.keyboard.press("v");
await tick(9);
await page.screenshot({ path: "/tmp/eyes.jpg" });
await page.keyboard.press("h");
await page.getByText("サバトラ").click();
await page.click("#resume");
await page.keyboard.press("v");
await tick(9);
async function walk(key, n, jump = false) {
  await page.keyboard.down(key);
  if (jump) await page.keyboard.press("Space");
  await tick(n);
  await page.keyboard.up(key);
}
await walk("w", 311);
await page.keyboard.press("v");
await walk("ArrowLeft", 32);
await walk("ArrowUp", 32);
await page.screenshot({ path: "/tmp/cook.jpg" });
await page.keyboard.press("v");
await page.keyboard.press("r");
await tick(14);
await walk("w", 225);
await walk("d", 80);
await tick(20);
for (let i = 0; i < 7; i++) {
  await walk("w", 60, true);
  await tick(22);
  if (i === 3) await page.screenshot({ path: "/tmp/window.jpg" });
}
await page.screenshot({ path: "/tmp/roof.jpg" });
console.log(await page.locator("footer").innerText());
assert.match(await page.locator("footer").innerText(), /探索完了/);
const checks = await page.evaluate(async () => {
  const { scene, fans, V, solids } = await import("/world.js");
  const { setup } = await import("/physics.js");
  let clearance = Infinity;
  const original = fans.find(fan=>fan.name==="Impeller00").parent;
  const demoFans = fans.filter((fan) => fan.parent===original);
  const deliveryFans = fans.filter(fan => fan.parent.name === "DeliveryLane");
  const porchFans = fans.filter(fan => fan.parent !== original && !deliveryFans.includes(fan));
  if (demoFans.length !== 6 || deliveryFans.length !== 3 || porchFans.length !== 2)
    throw new Error(`Unexpected fan counts: alley ${demoFans.length}, delivery ${deliveryFans.length}, porch ${porchFans.length}`);
  for (const fan of porchFans) {
    const match = demoFans.find((o) => o.name === fan.name);
    if (!match || !match.position.equals(fan.position))
      throw new Error("Balcony rotor has moved away from its housing");
  }
  for (const rotor of fans) {
    const rotation = rotor.rotation.z;
    for (let step = 0; step < 36; step++) {
      rotor.rotation.z = (step * Math.PI) / 18;
      rotor.updateWorldMatrix(true, true);
      const origin = rotor.getWorldPosition(new V()),
        vertices = rotor.geometry.attributes.position;
      for (let i = 0; i < vertices.count; i++) {
        const pt = new V()
          .fromBufferAttribute(vertices, i)
          .applyMatrix4(rotor.matrixWorld)
          .sub(origin);
        clearance = Math.min(
          clearance,
          0.029 - pt.z,
          pt.z + 0.049,
          0.258 - Math.hypot(pt.x, pt.y),
        );
      }
    }
    rotor.rotation.z = rotation;
  }
  const { p, move } = await setup();
  const box = solids.find((s) => s.x === -1.68 && s.w === 0.89);
  const distances = [];
  for (let i = 0; i < 8; i++) {
    const dx = Math.sin((i * Math.PI) / 4),
      dz = Math.cos((i * Math.PI) / 4);
    p.set(box.x + 1.16 * dx, 0.015, box.z + 1.16 * dz);
    for (let j = 0; j < 85; j++) move(new V(-dx, 0, -dz), 2.35, false, 1 / 90);
    const gap = Math.hypot(
      Math.max(0, Math.abs(p.x - dx * 0.39 - box.x) - box.w / 2),
      Math.max(0, Math.abs(p.z - dz * 0.39 - box.z) - box.d / 2),
    );
    distances.push(+gap.toFixed(3));
  }
  const landing = await setup();
  landing.p.set(-1.68, 0.01, 8.26);
  for (let i = 0; i < 12; i++) landing.move(new V(), 0, false, 1 / 90);
  for (let i = 0; i < 96; i++)
    landing.move(new V(0, 0, -1), 0, i === 0, 1 / 90);
  return { clearance, distances, boxTop: landing.p.y };
});
console.log(checks);
assert.ok(Math.abs(checks.boxTop - 0.594) < 0.01);
assert.ok(checks.clearance > 0.005);
assert.ok(checks.distances.every((d) => d >= 0.185));

const route = await page.evaluate(async () => {
  const { setup } = await import("/physics.js"),
    { V } = await import("/world.js");
  const { p, move } = await setup(),
    log = [];
  function run(x, z, n, jump = false) {
    for (let i = 0; i < n; i++) move(new V(x, 0, z), 2.35, jump && !i, 1 / 90);
    log.push(p.toArray().map((a) => +a.toFixed(2)));
  }
  run(0, 0, 10);
  run(0, -1, 225);
  run(1, 0, 80);
  run(0, 0, 20);
  for (let i = 0; i < 7; i++) {
    run(0, -1, 60, true);
    run(0, 0, 22);
  }
  return log;
});
assert.equal(route.at(-1)[1], 4.41);
assert.deepEqual(errors, []);
await browser.close();
