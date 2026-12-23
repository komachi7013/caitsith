import assert from "node:assert/strict";
import { chromium } from "playwright";
import { life, newLife, stepLife, bond } from "./life.js";
stepLife(5, 4, false, true, false, false);
assert.equal(life.stamina, 52);
life.wet = 90;
stepLife(1, 0, false, false, false, true);
assert.equal(life.wet, 58);
assert.ok(life.warmth < 84);
assert.ok(bond("スミ", "昼寝", 30));
assert.ok(!bond("スミ", "昼寝", 30));
assert.deepEqual(newLife(JSON.parse(JSON.stringify(life))), life);
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1100, height: 700 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e);
    console.error(e);
  });
  await page.addInitScript(() => {
    let frame, time;
    window.requestAnimationFrame = (cb) => (frame = cb);
    window.step = (n) => {
      time ??= performance.now();
      while (n > 0) {
        const count = Math.min(9, n);
        frame((time += (count * 1000) / 90));
        n -= count;
      }
    };
  });
  const run = (n) => page.evaluate((n) => step(n), n);
  const click = (id) =>
    page.evaluate((id) => document.querySelector("#" + id).click(), id);
  const state = () =>
    page.evaluate(
      () => JSON.parse(localStorage.getItem("caitsith.night.v2.hour")).life,
    );
  const start = async () => {
    await page.waitForSelector("#story:enabled");
    await click("story");
    await run(12);
  };
  const snap = (name) =>
    page.screenshot({ path: "/tmp/cait-life-" + name + ".jpg" });
  await page.goto(process.env.GAME_URL || "http://127.0.0.1:5173");
  await start();
  await page.keyboard.down("w");
  await run(162);
  await page.keyboard.up("w");
  await run(20);
  await page.keyboard.press("c");
  console.log(await page.innerText("#lifePanel"));
  await snap("desk");
  assert.equal(await page.innerText("#careAction"), "焼き魚を食べる");
  await click("careAction");
  await run(90);
  await snap("bite");
  await run(102);
  assert.ok((await state()).full > 95);
  await page.keyboard.press("g");
  await run(80);
  await snap("wash");
  await run(110);
  await page.keyboard.press("z");
  await run(170);
  await page.setViewportSize({ width: 844, height: 390 });
  const paw = await page.locator("#paw").boundingBox();
  await page.touchscreen.tap(paw.x + paw.width / 2, paw.y + paw.height / 2);
  assert.ok(await page.locator("#lifePanel").isVisible());
  assert.equal((await state()).tired, 0);
  await snap("touch");
  await page.setViewportSize({ width: 390, height: 844 });
  await snap("phone");
  const saved = await state();
  await page.reload();
  await start();
  await click("paw");
  assert.ok(Math.abs((await state()).full - saved.full) < 1);
  assert.ok((await state()).meals.lane > 0);
  await click("resume");
  await page.keyboard.press("h");
  await click("backTitle");
  await click("demo");
  await run(30);
  await click("paw");
  assert.ok((await page.innerText("#vitals")).includes("65%"));
  assert.ok((await state()).meals.lane > 0);
  await click("resume");
  await page.keyboard.press("h");
  await click("backTitle");
  await start();
  await page.keyboard.down("w");
  await run(60);
  await page.keyboard.up("w");
  await run(20);
  console.log("bell", await page.locator("#pickBell").isVisible());
  await snap("bell");
  const button = await page.locator("#pickBell").boundingBox();
  assert.ok(button);
  await page.touchscreen.tap(
    button.x + button.width / 2,
    button.y + button.height / 2,
  );
  await run(12);
  await page.keyboard.press("j");
  assert.equal(await page.locator("#bookTabs em").nth(2).innerText(), "1/12");
  await page.keyboard.press("j");
  await page.reload();
  await page.waitForSelector("#story:enabled");
  await click("titleBook");
  assert.equal(await page.locator("#bookTabs em").nth(2).innerText(), "1/12");
  await click("resume");
  page.once("dialog", (d) => d.accept());
  await click("fresh");
  await run(20);
  await page.keyboard.press("j");
  assert.equal(await page.locator("#bookTabs em").nth(2).innerText(), "1/12");
  assert.equal(errors.length, 0);
  console.log("life OK");
} finally {
  await browser.close();
}
