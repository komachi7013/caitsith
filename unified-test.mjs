import { chromium } from "playwright";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const entry of [
    pathToFileURL(resolve(process.argv[2] || "dist/index.html")).href,
    "http://127.0.0.1:4174/",
  ]) {
    const file = entry.startsWith("file:");
    const c = await browser.newContext({
      viewport: { width: 1280, height: 720 },
    });
    const p = await c.newPage(),
      errors = [],
      requests = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    p.on("request", (r) => {
      if (!r.url().startsWith("data:")) requests.push(r.url());
    });
    p.on("console", (m) => {
      if (m.type() === "error") console.log(m.text().slice(0, 140));
    });
    p.setDefaultTimeout(18000);
    if (file) await c.setOffline(true);
    await p.goto(entry);
    await p.waitForSelector("#story:enabled");
    await p.screenshot({
      path: file ? "/tmp/localmenu.jpg" : "/tmp/webmenu.jpg",
    });
    assert.equal(await p.locator("#stick").isVisible(), false);
    assert.equal(
      requests.some((url) => /\/local-.*\.js$/.test(url)),
      file,
    );
    if (file) {
      assert.ok(!requests.some((url) => url.startsWith("http")));
      assert.ok(!requests.some((url) => url.startsWith("file:///assets/")));
    } else {
      await p.waitForFunction(() =>
        document.querySelector("#offline").textContent.includes("できます"),
      );
      await c.setOffline(true);
      await p.reload();
      await p.waitForSelector("#story:enabled");
      assert.equal(await p.locator("link[rel=manifest]").count(), 1);
    }
    await p.click("#story");
    await p.waitForFunction(() =>
      document.querySelector("#goal").textContent.includes("段ボール"),
    );
    await p.keyboard.down("w");
    await p.waitForTimeout(480);
    await p.keyboard.up("w");
    await p.keyboard.press("q");
    await p.keyboard.press("h");
    await p.click("#backTitle");
    await p.click("#demo");
    await p.waitForFunction(() =>
      document.querySelector("#goal").textContent.includes("屋上"),
    );
    await p.keyboard.press("b");
    await p.waitForFunction(() =>
      document.querySelector("#notice").textContent.includes("203"),
    );
    assert.deepEqual(errors, []);
    console.log(file ? "local" : "web", "both modes playable offline");
    await c.close();
  }
} finally {
  await browser.close();
}
