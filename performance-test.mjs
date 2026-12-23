import { chromium, webkit, devices } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
const out = process.env.FRAMES || "/tmp/cait10";
await mkdir(out, { recursive: true });
for (const name of (process.env.TARGETS || "desktop,touch,webkit").split(",")) {
  const phone = name !== "desktop";
  const browser = await (name === "webkit"
    ? webkit.launch()
    : chromium.launch({
        channel: "chrome",
        args: ["--enable-unsafe-swiftshader"],
      }));
  try {
    const page = await browser.newPage(
      phone
        ? { ...devices["iPhone 13"], viewport: { width: 844, height: 390 } }
        : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 },
    );
    const errors = [];
    page.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    page.on("console", (m) => {
      if (m.type() === "error") {
        if (/Shader Error|INVALID_OPERATION/.test(m.text()))
          errors.push(m.text().slice(0, 400));
        console.log(m.text().slice(0, 160));
      }
    });
    await page.addInitScript(() => {
      window.framesMs = [];
      let last;
      function measure(now) {
        if (last) window.framesMs.push(now - last);
        last = now;
        requestAnimationFrame(measure);
      }
      requestAnimationFrame(measure);
    });
    if (process.env.MARKET)
      await page.addInitScript(() =>
        localStorage.setItem("caitsith.night.v2", "2"),
      );
    await page.goto(process.env.GAME_URL || "http://127.0.0.1:4174/");
    await page.waitForSelector("#story:enabled", { timeout: 60000 });
    console.log(
      name,
      "boot ms",
      await page.evaluate(() => Math.round(performance.now())),
    );
    const models = await page.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .filter((r) => {
          const url = new URL(r.name);
          return url.pathname.endsWith(".glb") && !url.searchParams.has("url");
        })
        .map((r) => [new URL(r.name).pathname, r.decodedBodySize]),
    );
    console.log(
      name,
      "boot models",
      models.length,
      "bytes",
      models.reduce((sum, [, size]) => sum + size, 0),
    );
    if (process.env.LAZY) {
      assert.ok(models.length > 0);
      if (!process.env.MARKET)
        assert.ok(
          !models.some(([path]) =>
            /\/(Asanagi|Skyline|Apartment)[.-]/.test(path),
          ),
        );
      assert.ok(
        !models.some(([path]) => /\/(Dawn|Underpass|Railcar)[.-]/.test(path)),
      );
    }
    await page[phone ? "tap" : "click"]("#story");
    await page.waitForFunction(
      (goal) => document.querySelector("#goal").textContent.includes(goal),
      process.env.MARKET ? "ハチ" : "段ボール",
    );
    await page.waitForTimeout(1600);
    await page.evaluate(() => (window.framesMs = []));
    await page.waitForTimeout(5200);
    console.log(
      name,
      await page.evaluate(() => {
        const a = window.framesMs.sort((x, y) => x - y),
          c = document.querySelector("canvas");
        return {
          size: [c.width, c.height],
          frames: a.length,
          median: a[Math.floor(a.length * 0.5)],
          p95: a[Math.floor(a.length * 0.95)],
          heapMB: performance.memory?.usedJSHeapSize / 1e6,
        };
      }),
    );
    await page.screenshot({ path: out + "/" + name + ".jpg", quality: 85 });
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
