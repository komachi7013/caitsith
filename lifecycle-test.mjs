import assert from "node:assert/strict";
import { chromium } from "playwright";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const context = await b.newContext({
    viewport: { width: 844, height: 390 },
    deviceScaleFactor: 3,
    hasTouch: true,
    isMobile: true,
  });
  const p = await context.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(process.env.GAME_URL || "http://127.0.0.1:4174/");
  await p.waitForSelector("#story:enabled");
  await p.evaluate(() => localStorage.setItem("caitsith.night.v2", "7"));
  await p.reload();
  await p.tap("#story");
  await p.waitForSelector("#stick:visible");
  const input = await p.context().newCDPSession(p);
  const r = await p.locator("#stick").boundingBox();
  await input.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: r.x + r.width / 2, y: r.y + 4 }],
  });
  await p.waitForFunction(
    () => document.querySelector("#stick i").style.transform,
  );
  // Playwright keeps the page visible even behind another tab. Exercise
  // the event handlers directly, then rotate and lose the actual GL context.
  await p.evaluate(() => {
    document.dispatchEvent(new Event("freeze"));
    document.dispatchEvent(new Event("resume"));
  });
  assert.equal(
    await p.locator("#stick i").evaluate((e) => e.style.transform),
    "",
  );
  await input.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  for (const [width, height] of [
    [390, 844],
    [844, 390],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForFunction(
      ({ width, height }) => {
        const c = document.querySelector("canvas");
        return (
          c.clientWidth === width &&
          c.clientHeight === height &&
          Math.abs(c.width / c.height - width / height) < 0.01
        );
      },
      { width, height },
    );
  }
  console.log("resume and rotation ok");
  await p.evaluate(() => {
    const surface = document.querySelector("canvas");
    const ext = surface.getContext("webgl2").getExtension("WEBGL_lose_context");
    surface.addEventListener(
      "webglcontextlost",
      () => setTimeout(() => ext.restoreContext(), 250),
      { once: true },
    );
    ext.loseContext();
  });
  await p.waitForSelector("body.lobby #story:enabled", { timeout: 45000 });
  assert.equal(
    await p.evaluate(
      () => JSON.parse(localStorage.getItem("caitsith.night.v2.hour")).stage,
    ),
    7,
  );
  await p.tap("#story");
  await p.waitForSelector("#stick:visible");
  assert.deepEqual(errors, []);
  console.log("WebGL recovery and resume at stage 7 ok");
} finally {
  await b.close();
}
