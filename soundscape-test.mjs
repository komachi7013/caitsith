import { chromium } from "playwright";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--autoplay-policy=no-user-gesture-required"],
});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (msg) => {
    if (["error", "warning"].includes(msg.type())) errors.push(msg.text());
  });
  await page.route("**/listen-test", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<button><i class="off"></i></button>',
    }),
  );
  await page.goto(
    (process.env.GAME_URL || "http://127.0.0.1:5174") + "/listen-test",
  );
  const result = await page.evaluate(async () => {
    const { busker } = await import("/music/busker.js");
    const { region, landscape } = await import("/music/landscape.js");
    const ctx = new AudioContext();
    const mixer = ctx.createGain(),
      meter = ctx.createAnalyser(),
      stream = ctx.createMediaStreamDestination();
    mixer.connect(meter).connect(stream);
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (dest, ...rest) {
      return connect.call(
        this,
        dest === ctx.destination ? mixer : dest,
        ...rest,
      );
    };
    const buffers = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      buffers.push(this.buffer.duration);
      return start.apply(this, args);
    };
    const music = busker(document.querySelector("button")),
      ambient = landscape(ctx, mixer);
    music.start(ctx);
    await ctx.resume();
    const tape = new MediaRecorder(stream.stream),
      chunks = [];
    tape.ondataavailable = (e) => chunks.push(e.data);
    const done = new Promise((resolve) => (tape.onstop = resolve));
    const path = [
      [0, 0, 0, 54],
      [3, 0, 0, 47],
      [6, -2, 0, 38],
      [10, 1, 0, 30],
      [13, 1, 0, 18],
      [16, 2, 2.5, -5],
      [18, 5, 2.5, -5],
      [21, 5, 2.5, -5],
      [23, 2, 2.5, -5],
      [24, 2, 4.4, -9],
      [24, 2, 4.4, 54, 1],
      [29, 0, 5, 20, 1],
      [32, 0, 0, 5, 1],
      [34, 0, 0, 3, 1],
      [36, 0, 0, -6, 1],
      [39, 0, 0, -14, 1],
      [43, 0, 0, -20, 1],
      [46, 0, 0, -29, 1],
      [50, 0, 0, -39, 1],
      [55, 0, 0, -53, 1],
      [59, 0, 0, -56, 1],
    ];
    const levels = [],
      data = new Float32Array(meter.fftSize);
    let peak = 0,
      last = 0;
    const time = ctx.currentTime;
    tape.start();
    while (ctx.currentTime - time < 59) {
      const t = ctx.currentTime - time;
      const i = path.findLastIndex((q) => q[0] <= t),
        a = path[i],
        b = path[i + 1];
      const pos = (k) => a[k] + ((b[k] - a[k]) * (t - a[0])) / (b[0] - a[0]);
      const p = { x: pos(1), y: pos(2), z: pos(3) },
        r = region(p, !!a[4]);
      ambient(
        r,
        p,
        0.24 * Math.sin(t),
        {
          search: { pass: t > 32 && t < 34 ? (t - 32) / 2 : 0 },
          trainSpeed: t > 40 && t < 44 ? 4 : 0,
          trainZ: -40 + 4 * (t - 40),
        },
        true,
        false,
      );
      music.listen(r, false, true, false);
      meter.getFloatTimeDomainData(data);
      const rms = Math.sqrt(data.reduce((s, x) => s + x * x, 0) / data.length);
      peak = Math.max(peak, ...data.map(Math.abs));
      if (t >= last) {
        levels.push(+rms.toFixed(5));
        last += 0.25;
      }
      await new Promise((resolve) => setTimeout(resolve, 28));
    }
    tape.stop();
    await done;
    const url = await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.readAsDataURL(new Blob(chunks));
    });
    await ctx.close();
    return { peak, levels, buffers, tape: url.split(",")[1] };
  });
  writeFileSync("/tmp/night-sound.webm", Buffer.from(result.tape, "base64"));
  console.log(
    "levels",
    result.levels.filter((v, i) => i % 4 === 0),
    "peak",
    result.peak,
    "loops",
    result.buffers,
    errors,
  );
  assert.deepEqual(errors, []);
  assert.ok(
    result.peak < 0.95 && result.levels.slice(6).every((r) => r > 0.001),
  );
  for (const seconds of [17, 19, 21, 23, 27, 29, 31, 96, 96]) {
    const i = result.buffers.findIndex((n) => Math.abs(n - seconds) < 0.1);
    assert.notEqual(i, -1);
    result.buffers.splice(i, 1);
  }
} finally {
  await browser.close();
}
