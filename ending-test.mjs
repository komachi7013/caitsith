import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import { lastMorning, recollections, endingIndex, endings, letters } from "./endings.js";
const out = process.env.FRAMES || "/tmp/cait9";
await mkdir(out, { recursive: true });
const stage = "caitsith.night.v2",
  book = "caitsith.notebook.v1";
const cat = { "ムギ/昼寝": true },
  human = { "店主/小皿": true, "203号室の住人/返事": true };
assert.equal(endingIndex({ "スミ/まばたき": true }), 1);
assert.equal(endingIndex({ "店主/小皿": true }), 0);
assert.equal(endingIndex({ "203号室の住人/返事": true }), 0);
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const phone = !!process.env.PHONE;
  const page = await browser.newPage(phone ? {
    viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true,
  } : {
    viewport: { width: 1100, height: 700 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    let next, now;
    window.requestAnimationFrame = (f) => {
      next = f;
      return 1;
    };
    window.tick = (frames) => {
      now ??= performance.now();
      while (frames > 0) {
        const n = Math.min(frames, 9);
        next((now += (n * 1000) / 90));
        frames -= n;
      }
    };
  });
  await page.goto(process.env.GAME_URL || "http://127.0.0.1:5173");
  const click = async (s) =>
    page.evaluate((selector) => {
      const b = document.querySelector(selector);
      if (!b || b.hidden || b.disabled) throw Error("missing " + selector);
      b.click();
    }, s);
  const tick = (n) => page.evaluate((n) => tick(n), n);
  const get = (key) => page.evaluate((k) => localStorage.getItem(k), key);
  const reload = async () => {
    await page.reload();
    await page.waitForSelector("#story:enabled", { timeout: 45000 });
  };
  const shot = async (name) =>
    page.screenshot({ path: out + "/" + name + ".jpg", quality: 92 });
  const forward = async (selector) => {
    await page.keyboard.down("w");
    for (let i = 0; i < 58; i++) {
      await tick(9);
      if (await page.locator(selector).count()) break;
    }
    await page.keyboard.up("w");
    assert.equal(await page.locator(selector).count(), 1, selector);
  };
  const history = [];
  const journeys = {};
  for (const i of [3, 1, 2, 0, 0]) {
    const repeat = history.includes(i);
    const memories = {
      ...[{}, cat, human, { "ハチ/まばたき": true, ...human }][i],
      [i % 2 ? "高架下/配管" : "高架下/排水口"]: true,
      "スミ/川": true,
      ...(repeat ? { "駅/穂": true } : { "駅/切符": true }),
    };
    const morning = lastMorning(memories);
    await page.evaluate(
      ({ stage, memories }) => {
        localStorage.setItem(stage, "22");
        localStorage.setItem(
          stage + ".hour",
          JSON.stringify({ stage: 22, hour: 29.25, life: { memories } }),
        );
      },
      { stage, memories },
    );
    await reload();
    await click("#story");
    await tick(60);
    await forward("#action.ready");
    if (phone) await page.tap("#action");
    else await page.keyboard.press("e");
    await tick(145);
    const cue = page.locator("#recollection");
    assert.equal(await cue.innerText(), morning.arrival);
    assert.ok(await cue.isVisible());
    await shot("greeting" + i);
    await tick(315);
    if (phone) await page.tap("#nap");
    else await page.keyboard.press("z");
    await tick(90);
    assert.equal(await cue.innerText(), morning.rest);
    await shot("rest" + i);
    await tick(170);
    await page.waitForTimeout(1480);
    assert.equal(
      await page.locator("#endingPaper h2").innerText(),
      endings[i].title,
    );
    assert.equal(await get(stage), "23");
    journeys[i] = morning.keys;
    assert.deepEqual(JSON.parse(await get(book)).journeys, journeys);
    if (!repeat) history.push(i);
    assert.deepEqual(JSON.parse(await get(book)).endings, history);
    await shot("ending" + i);
    console.log("ending", i, history);
    await click("#return");
  }
  await reload();
  const before = await get(stage + ".hour");
  await click("#titleBook");
  await click("#bookTabs button:nth-child(6)");
  assert.equal(await page.locator(".journey").count(), 4);
  await click(".journey summary");
  assert.ok((await page.locator(".journey").first().innerText()).includes(recollections.get("高架下/排水口")));
  const latest = await page.locator(".journey").first().innerText();
  assert.ok(latest.includes(recollections.get("駅/穂")));
  assert.ok(!latest.includes(recollections.get("駅/切符")));
  await shot("album");
  for (const [i, l] of letters.entries()) {
    await click('[data-stop="' + l.stop + '"]');
    await tick(32);
    await forward('#pickBell:not([hidden]):has-text("便り")');
    assert.match(await page.locator("#pickBell").innerText(), /便り/);
    await shot("boat" + i);
    await click("#pickBell");
    assert.ok(
      (await page.locator("#bookBody article").first().innerText()).includes(
        l.title,
      ),
    );
    assert.equal(JSON.parse(await get(book)).mail.length, i + 1);
    assert.equal(await get(stage + ".hour"), before);
    console.log(l.title);
  }
  assert.match(await page.locator("#bookBody").innerText(), /夜明けの渡し舟/);
  await shot("after");
  await reload();
  await click("#titleBook");
  await click("#bookTabs button:nth-child(6)");
  assert.match(await page.locator("#bookBody").innerText(), /夜明けの渡し舟/);
  await page.evaluate(
    (k) =>
      localStorage.setItem(k, JSON.stringify({ stage: 23, earned: ["end"] })),
    book,
  );
  await reload();
  await click("#titleBook");
  await click("#bookTabs button:nth-child(6)");
  assert.equal(await page.locator(".journey").count(), 0);
  assert.equal(await page.locator(".memory").count(), 1);
  assert.equal(await page.locator(".memory h3").innerText(), endings[0].title);
  assert.deepEqual(errors, []);
  console.log("legacy and postgame ok");
} finally {
  await browser.close();
}
