import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const url of [
    new URL("./Caitsith.html", import.meta.url).href,
    new URL("./dist/index.html", import.meta.url).href,
    process.env.GAME_URL || "http://127.0.0.1:5174",
  ]) {
    const page = await browser.newPage({
      viewport: { width: 980, height: 630 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() => {
      window.loops = [];
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.loop) window.loops.push(this.buffer.duration);
        return start.apply(this, args);
      };
      const orig = AudioContext.prototype.createMediaElementSource;
      AudioContext.prototype.createMediaElementSource = function (el) {
        const source = orig.call(this, el);
        const meter = this.createAnalyser();
        source.connect(meter);
        window.track = el;
        window.level = () => {
          let data = new Float32Array(meter.fftSize);
          meter.getFloatTimeDomainData(data);
          return Math.max(...data);
        };
        return source;
      };
    });
    await page.goto(url);
    await page.waitForFunction(
      () => !document.querySelector("#demo").disabled,
      undefined,
      { polling: 100 },
    );
    await page.evaluate(() => document.querySelector("#demo").click());
    await page.waitForFunction(
      () => !document.querySelector("#notice").textContent,
    );
    await page.keyboard.press("v");
    await page.waitForFunction(
      () => window.track?.currentTime > 0.35 && level() > 0.002,
    );
    console.log(
      url.slice(0, 16),
      await page.evaluate(() => [
        track.duration,
        track.loop,
        level(),
        track.currentSrc.slice(0, 26),
      ]),
    );
    assert.equal(
      await page.evaluate(
        () => track.loop && Math.abs(track.duration - 96) < 0.2,
      ),
      true,
    );
    await page.keyboard.press("q");
    await page.keyboard.press("n");
    assert.ok(
      await page.evaluate(
        () =>
          track.paused &&
          document.querySelector("#sound").getAttribute("aria-pressed") ===
            "true",
      ),
    );
    await page.keyboard.press("m");
    await page.keyboard.press("q");
    await page.click("#music");
    await page.waitForFunction(() => !track.paused && track.currentTime > 0.55);
    assert.ok(
      await page.evaluate(
        () =>
          document.querySelector("#sound").getAttribute("aria-pressed") ===
          "false",
      ),
    );
    await page.evaluate(() => {
      track.currentTime = 95.85;
    });
    await page.waitForFunction(() => track.currentTime < 2 && level() > 0.001);
    await page.evaluate(() => localStorage.setItem("caitsith.night.v2", "22"));
    await page.reload();
    await page.click("#story");
    await page.waitForFunction(
      () =>
        window.loops.includes(96) &&
        window.loops.some((n) => Math.round(n) === 19),
    );
    assert.equal(
      await page.locator("#sound").getAttribute("aria-pressed"),
      "true",
    );
    await page.evaluate(() => (track.currentTime = 95.72));
    await page.waitForFunction(
      () =>
        track.currentTime < 2 &&
        window.loops.filter((n) => n === 96).length > 1,
    );
    console.log("daybreak", await page.evaluate(() => window.loops));
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
