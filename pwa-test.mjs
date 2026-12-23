import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const ctx = await browser.newContext({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 844, height: 390 },
  });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => console.log("error", e.message));
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 180));
  });
  p.setDefaultTimeout(25000);
  await p.addInitScript(() => {
    window.playingLoops = [];
    const play = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.loop) window.playingLoops.push(Math.round(this.buffer.duration));
      return play.apply(this, args);
    };
  });
  const hear = (...lengths) =>
    p.waitForFunction(
      (list) => list.every((n) => window.playingLoops.includes(n)),
      lengths,
    );
  await p.goto("http://127.0.0.1:4174");
  await p.waitForSelector("#story:enabled");
  await p.waitForFunction(() =>
    document.querySelector("#offline").textContent.includes("できます"),
  );
  await p.screenshot({ path: "/tmp/pwa-title.jpg" });
  await p.setViewportSize({ width: 390, height: 844 });
  await p.screenshot({ path: "/tmp/pwa-portrait.jpg" });
  await p.setViewportSize({ width: 844, height: 390 });
  await ctx.setOffline(true);
  await p.reload();
  await p.tap("#story");
  await p.waitForFunction(() =>
    document.querySelector("#goal").textContent.includes("段ボール"),
  );
  await p.screenshot({ path: "/tmp/pwa-game.jpg" });
  console.log(
    "offline",
    await p.evaluate(async () => {
      const path = Array.from(
        await (await caches.open((await caches.keys())[0])).keys(),
      ).find((r) => r.url.endsWith(".mp3")).url;
      let r = await fetch(path, { headers: { Range: "bytes=5-14" } });
      return [r.status, (await r.blob()).size];
    }),
  );
  await p.tap("#meow");
  const input = await ctx.newCDPSession(p);
  const area = await p.locator("#stick").boundingBox();
  const jump = await p.locator("#jump").boundingBox();
  const stick = {
    id: 1,
    x: area.x + area.width / 2,
    y: area.y + area.height * 0.16,
  };
  const hop = { id: 2, x: jump.x + 30, y: jump.y + 30 };
  const send = (type, touchPoints) =>
    input.send("Input.dispatchTouchEvent", { type, touchPoints });
  await send("touchStart", [stick]);
  await p.waitForFunction(() =>
    document.querySelector("#stick i").style.transform.includes("-"),
  );
  await send("touchStart", [stick, hop]);
  await p.waitForTimeout(330);
  await send("touchEnd", []);
  await p.waitForFunction(
    () => !document.querySelector("#stick i").style.transform,
  );
  await p.tap("#help");
  await p.tap("#backTitle");
  await p.tap("#demo");
  await p.waitForFunction(() =>
    document.querySelector("#goal").textContent.includes("屋上"),
  );
  assert.ok(await p.locator("#stick").isVisible());
  console.log("demo ok");
  await p.evaluate(() => localStorage.setItem("caitsith.night.v2", "2"));
  await p.reload();
  await p.tap("#story");
  await p.waitForFunction(() =>
    document.querySelector("#goal").textContent.includes("ハチ"),
  );
  await p.waitForTimeout(950);
  await p.screenshot({ path: "/tmp/pwa-market.jpg", quality: 93 });
  await hear(23, 27, 29);
  console.log("offline market ok");
  await p.evaluate(() => localStorage.setItem("caitsith.night.v2", "7"));
  await p.reload();
  await p.tap("#story");
  await p.waitForFunction(() =>
    document.querySelector("#goal").textContent.includes("朝凪荘"),
  );
  await p.waitForTimeout(1300);
  await p.screenshot({ path: "/tmp/pwa-homes.jpg", quality: 93 });
  console.log("offline Asanagi ok");
  await p.tap("#paw");
  await p.tap("#bookLink");
  await p.locator("#bookTabs button").first().tap();
  await p.waitForFunction(
    () =>
      document.querySelectorAll("#bookBody img").length === 3 &&
      [...document.querySelectorAll("#bookBody img")].every(
        (img) => img.naturalWidth,
      ),
  );
  await p.screenshot({ path: "/tmp/book-mobile.jpg" });
  await p.setViewportSize({ width: 390, height: 844 });
  await p.locator("#bookTabs button").nth(2).tap();
  assert.ok(
    await p.evaluate(() =>
      [...document.querySelectorAll("#bookBody article")].every(
        (a) => a.scrollHeight <= a.clientHeight + 1,
      ),
    ),
  );
  await p.screenshot({ path: "/tmp/book-phone.jpg" });
  await p.tap("#close");
  await p.setViewportSize({ width: 844, height: 390 });
  console.log("offline journal ok");
  await p.evaluate(() => localStorage.setItem("caitsith.night.v2", "11"));
  await p.reload();
  await p.tap("#story");
  await p.waitForFunction(() =>
    document.querySelector("#goal").textContent.includes("空調室"),
  );
  await p.waitForTimeout(1000);
  await p.screenshot({ path: "/tmp/pwa-roofs.jpg", quality: 94 });
  await send("touchStart", [stick]);
  await p.evaluate(async () => {
    let t = performance.now(),
      elapsed = 0;
    while (elapsed < 1800) {
      const now = await new Promise(requestAnimationFrame);
      elapsed += Math.min(100, now - t);
      t = now;
    }
  });
  await send("touchStart", [stick, hop]);
  await p.waitForFunction(() =>
    document.querySelector("#goal").textContent.includes("給水塔"),
  );
  await send("touchEnd", []);
  await hear(31, 96);
  console.log("offline Skyline touch jump ok");
  await p.evaluate(() => localStorage.setItem("caitsith.night.v2", "15"));
  await p.reload();
  await p.tap("#story");
  await p.waitForFunction(() =>
    document.querySelector("#goal").textContent.includes("雨宿り"),
  );
  await p.screenshot({ path: "/tmp/pwa-viaduct.jpg", quality: 95 });
  await send("touchStart", [stick]);
  await p.waitForFunction(() =>
    document.querySelector("#action").classList.contains("ready"),
  );
  await send("touchEnd", []);
  await p.tap("#action");
  await p.waitForFunction(() =>
    document.querySelector("#goal").textContent.includes("青い灯り"),
  );
  await p.screenshot({ path: "/tmp/pwa-shelter.jpg", quality: 95 });
  await hear(17);
  console.log("offline viaduct and shelter ok");
  for (const [stage, goal, name] of [
    [18, "月見川", "river"],
    [19, "ベンチ", "platform"],
    [22, "草原", "dawn"],
  ]) {
    await p.evaluate(
      (n) => localStorage.setItem("caitsith.night.v2", String(n)),
      stage,
    );
    await p.reload();
    await p.tap("#story");
    await p.waitForFunction(
      (goal) => document.querySelector("#goal").textContent.includes(goal),
      goal,
    );
    if (stage === 18) {
      await send("touchStart", [stick]);
      await p.waitForFunction(() =>
        document.querySelector("#hint").textContent.includes("月見川"),
      );
      await send("touchEnd", []);
    }
    await p.waitForTimeout(880);
    await p.screenshot({ path: "/tmp/pwa-" + name + ".jpg", quality: 93 });
    if (stage === 18) await hear(21);
    if (stage === 22) {
      await hear(19, 96);
      await send("touchStart", [stick]);
      await p.waitForFunction(() =>
        document.querySelector("#action").classList.contains("ready"),
      );
      await send("touchEnd", []);
      await p.tap("#action");
      await p.waitForFunction(() =>
        document.querySelector("#nap").textContent.includes("一緒"),
      );
      await p.tap("#nap");
      await p.waitForSelector("#finale:visible");
      await p.screenshot({ path: "/tmp/pwa-ending.jpg", quality: 94 });
      assert.equal(
        await p.evaluate(() => localStorage.getItem("caitsith.night.v2")),
        "23",
      );
      console.log("offline ending saved");
      await p.tap("#endBook");
      assert.equal(await p.locator("#bookBody .memory").count(), 1);
      assert.equal(await p.locator("#bookBody.sheet5 [data-stop]").count(), 3);
      await p.screenshot({ path: "/tmp/caitsith-ending-book.jpg" });
      await p.setViewportSize({ width: 390, height: 844 });
      await p.screenshot({ path: "/tmp/caitsith-ending-portrait.jpg" });
      assert.ok(
        await p.evaluate(() => {
          const tabs = document.querySelector("#bookTabs");
          return tabs.scrollWidth <= tabs.clientWidth + 1;
        }),
      );
      await p.setViewportSize({ width: 844, height: 390 });
      await p.locator("#bookTabs button").nth(4).tap();
      assert.equal(await p.locator("[data-stop]").count(), 10);
      await p.screenshot({ path: "/tmp/tr-wander-mobile.jpg" });
      await p.tap('[data-stop="1"]');
      await p.waitForFunction(() =>
        document.querySelector("#tag").textContent.includes("自由探索"),
      );
      await p.tap("#side");
      await p.waitForFunction(
        () =>
          JSON.parse(localStorage.getItem("caitsith.detours.v1"))?.[1] === 1,
      );
      await p.reload();
      await p.waitForSelector("#wander:visible");
      assert.equal(
        await p.evaluate(() => localStorage.getItem("caitsith.night.v2")),
        "23",
      );
      assert.equal(
        await p.evaluate(
          () => JSON.parse(localStorage.getItem("caitsith.detours.v1"))[1],
        ),
        1,
      );
      console.log("offline travel ok");
    }
    console.log("offline " + name + " ok");
  }
  const desktop = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  await desktop.goto("http://127.0.0.1:4174");
  await desktop.waitForSelector("#demo:enabled");
  await desktop.waitForTimeout(1100);
  await desktop.screenshot({ path: "/tmp/pwa-pc.jpg", quality: 95 });
} finally {
  await browser.close();
}
