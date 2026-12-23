import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader", "--enable-precise-memory-info", ...(process.env.COLD ? ["--disable-gpu-shader-disk-cache"] : [])],
});
try {
  for (const stage of (process.env.STAGES || "0,2,7").split(",")) {
    const page = await browser.newPage({
      ...(process.env.PHONE
        ? {viewport: {width: 844, height: 390}, isMobile: true, hasTouch: true, deviceScaleFactor: 3}
        : {viewport: {width: 1440, height: 900}, deviceScaleFactor: 2}),
      serviceWorkers: "block",
    });
    const session = await page.context().newCDPSession(page);
    const errors = [];
    page.on("console", (msg) => {
      if (msg.type() === "error" && errors.length < 4)
        errors.push(msg.text().slice(0, 400));
    });
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(({stage,trace}) => {
      localStorage.setItem("caitsith.night.v2", stage);
      const gl = WebGL2RenderingContext.prototype;
      window.misses = [];
      window.programs=0;
      const link=gl.linkProgram;
      gl.linkProgram=function(program){window.programs++;return link.call(this,program)};
      let calls = 0,
        tris = 0,
        prev = 0;
      window.stats = [];
      if (trace) for (const key of [
        "drawArrays",
        "drawElements",
        "drawArraysInstanced",
        "drawElementsInstanced",
      ]) {
        const draw = gl[key];
        gl[key] = function (...args) {
          calls++;
          if (args[0] === this.TRIANGLES)
            tris +=
              (args[key.startsWith("drawArrays") ? 2 : 1] *
                (key.endsWith("Instanced") ? args.at(-1) : 1)) /
              3;
          return draw.apply(this, args);
        };
      }
      function sample(now) {
        if (calls || !trace) stats.push([now - prev, calls, tris]);
        if (prev && now-prev > 24) misses.push([Math.round(prev), Math.round(now-prev), document.querySelector("canvas")?.width]);
        prev = now;
        calls = tris = 0;
        requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
    }, {stage, trace: !process.env.FPS_ONLY});
    await page.goto(process.env.GAME_URL || "http://127.0.0.1:4174/");
    await page.waitForSelector("#story:enabled",{timeout:90000});
    const boot = await page.evaluate(() => [
      Math.round(performance.now()),
      performance
        .getEntriesByType("resource")
        .filter((x) => x.name.includes(".glb"))
        .reduce((a, b) => a + b.decodedBodySize, 0),
    ]);
    console.log("boot",stage,boot,await page.evaluate(()=>[window.programs,performance.getEntriesByName("initial-views")[0]?.duration]));
    if (process.env.BOOT_ONLY) { await page.close(); continue; }
    await page.click("#story");
    await page.waitForTimeout(4800);
    await session.send("HeapProfiler.collectGarbage");
    const { usedSize, backingStorageSize } = await session.send(
      "Runtime.getHeapUsage",
    );
    await page.evaluate(() => (stats.length = 0));
    await page.waitForTimeout(2300);
    const read = () =>
      page.evaluate(() => {
        const c = document.querySelector("canvas");
        const frames = stats.splice(0);
        const at = (i, q) =>
          Math.round(
            frames.map((f) => f[i]).sort((a, b) => a - b)[
              Math.floor(frames.length * q)
            ] * 10,
          ) / 10;
        return [
          c.width,
          c.height,
          at(0, 0.5),
          at(0, 0.95),
          at(1, 0.5),
          at(2, 0.5),
          Math.round(10000*frames.length/frames.reduce((sum,f)=>sum+f[0],0))/10,
        ];
      });
    const idle = await read();
    await page.evaluate(() => { window.misses.length = 0; performance.clearResourceTimings(); });
    await page.keyboard.down("w");
    await page.waitForTimeout(Number(process.env.WALK_MS || 2200));
    await page.keyboard.up("w");
    const walk = await read();
    console.log("skips", JSON.stringify(await page.evaluate(() => ({
      total: misses.length,
      worst: misses.sort((a,b) => b[1]-a[1]).slice(0,5),
      models: performance.getEntriesByType("resource").filter(e => e.name.includes(".glb")).map(e => [new URL(e.name).pathname, Math.round(e.startTime), Math.round(e.responseEnd)])
    }))));
    // Real-time, same page. Alternate short walks with pauses to keep
    // stepping the scene and the audio while avoiding chapter shortcuts.
    const duration = Number(process.env.SOAK_S || 0);
    const start = Date.now();
    for (let i = 0; Date.now() - start < duration * 1000; i++) {
      const key = i % 2 ? "w" : "s";
      await page.keyboard.down(key);
      await page.waitForTimeout(1800);
      await page.keyboard.up(key);
      await page.waitForTimeout(3200);
      const frame = await read();
      const memory = await session.send("Runtime.getHeapUsage");
      const seconds = Math.round((Date.now() - start) / 1000);
      const mb = (memory.usedSize + memory.backingStorageSize) / 1e6;
      console.log("soak", stage, seconds, frame[6], frame[3], mb.toFixed(1));
      assert.ok(frame[6] > 0 && Number.isFinite(frame[3]));
    }
    console.log(
      JSON.stringify({
        stage,
        boot,
        heap: usedSize,
        buffers: backingStorageSize,
        idle,
        walk,
        errors,
      }),
    );
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
