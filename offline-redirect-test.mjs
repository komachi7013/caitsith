import { chromium, webkit } from "playwright";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import assert from "node:assert/strict";

// Minimal reproduction of the old cache behavior, including Cloudflare's redirect.
const old = `
const cacheName="caitsith@/|legacy";
self.addEventListener("install",e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(["/index.html"]))));
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("fetch",e=>{
 if(new URL(e.request.url).pathname==="/")
 e.respondWith(caches.open(cacheName).then(c=>c.match("/index.html")));
});
`;
const fixed = readFileSync("offline-worker.js", "utf8");
let upgrade = false,
  quotaFailure = false;
const server = createServer((req, res) => {
  const path = new URL(req.url, "http://localhost").pathname;
  if (path === "/index.html") {
    res.writeHead(307, { Location: "/" });
    res.end();
    return;
  }
  if (path === "/sw.js") {
    res.setHeader("Content-Type", "application/javascript");
    res.setHeader("Cache-Control", "no-store");
    res.end(
      "const VERSION='" +
        (upgrade ? "fixed-" + quotaFailure : "legacy") +
        "',FILES=['/index.html'];\n" +
        (upgrade
          ? (quotaFailure
              ? 'Cache.prototype.put=async()=>{throw new DOMException("Storage full","QuotaExceededError")};\n'
              : "") + fixed
          : old),
    );
    return;
  }
  res.setHeader("Content-Type", "text/html");
  if (path === "/recover") {
    res.end(readFileSync("public/recover.html", "utf8"));
    return;
  }
  res.end(
    "<!doctype html><title>Offline redirect test</title><main>ready</main>",
  );
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const url = "http://127.0.0.1:" + server.address().port;
try {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch(
      engine === chromium ? { channel: "chrome" } : {},
    );
    try {
      upgrade = false;
      const ctx = await browser.newContext();
      let page = await ctx.newPage();
      await page.goto(url);
      await page.evaluate(async () => {
        localStorage.setItem("caitsith.night.v2", "7");
        await navigator.serviceWorker.register("/sw.js");
        await navigator.serviceWorker.ready;
        if (!navigator.serviceWorker.controller)
          await new Promise((resolve) =>
            navigator.serviceWorker.addEventListener(
              "controllerchange",
              resolve,
              { once: true },
            ),
          );
      });
      const failed = await page.reload().then(
        () => false,
        () => true,
      );
      assert.ok(failed, "Legacy redirected cache must reproduce failed reload");
      console.log(engine.name(), "reproduced redirected navigation failure");
      await page.close();
      page = await ctx.newPage();
      upgrade = true;
      quotaFailure = true;
      await page.goto(url + "/recover");
      await page.waitForURL(url + "/");
      await page.waitForSelector("main");
      await page.reload();
      assert.equal(await page.locator("main").textContent(), "ready");
      assert.equal(
        await page.evaluate(() => localStorage.getItem("caitsith.night.v2")),
        "7",
      );
      const save = () =>
        page.evaluate(
          () =>
            new Promise((resolve) => {
              const channel = new MessageChannel();
              channel.port1.onmessage = (e) => resolve(e.data);
              navigator.serviceWorker.controller.postMessage("CACHE_OFFLINE", [
                channel.port2,
              ]);
            }),
        );
      assert.equal((await save()).ready, false);
      await page.reload();
      assert.equal(await page.locator("main").textContent(), "ready");
      console.log(
        engine.name(),
        "quota failure did not prevent recovery or online reload",
      );
      quotaFailure = false;
      await page.goto(url + "/recover");
      await page.waitForURL(url + "/");
      await page.waitForSelector("main");
      assert.equal((await save()).ready, true);
      await ctx.setOffline(true);
      await page.reload();
      assert.equal(await page.locator("main").textContent(), "ready");
      console.log(
        engine.name(),
        "existing installation upgraded, online and offline reload passed",
      );
    } finally {
      await browser.close();
    }
  }
} finally {
  server.close();
}
