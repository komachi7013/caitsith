import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
const worker = readFileSync("offline-worker.js", "utf8");
const shared = "/assets/hero-aZ89_B-c.glb",
  changed = "/assets/music-b789ab12.mp3";
let hits = [];
const server = createServer((req, res) => {
  if (req.url === "/sw.js") {
    res.setHeader("Content-Type", "text/javascript");
    return res.end(
      'const VERSION="new", FILES=' +
        JSON.stringify(["/index.html", shared, changed]) +
        ";\n" +
        worker,
    );
  }
  hits.push(req.url);
  res.end("new");
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
try {
  for (const engine of [chromium, webkit]) {
    const b = await engine.launch(
      engine === chromium ? { channel: "chrome" } : {},
    );
    try {
      const page = await b.newPage();
      await page.goto("http://127.0.0.1:" + server.address().port + "/");
      hits = [];
      const saved = await page.evaluate(
        async ({ shared, changed }) => {
          const old = await caches.open("caitsith@/|old");
          await old.put("/.offline-ready", new Response("ready"));
          await old.put("/index.html", new Response("old"));
          await old.put(shared, new Response("original"));
          const partial = await caches.open("caitsith@/|partial");
          await partial.put(changed, new Response("partial"));
          await navigator.serviceWorker.register("/sw.js");
          const reg = await navigator.serviceWorker.ready;
          const ready = await new Promise((resolve) => {
            const pipe = new MessageChannel();
            pipe.port1.onmessage = (e) => resolve(e.data.ready);
            reg.active.postMessage("CACHE_OFFLINE", [pipe.port2]);
          });
          const cache = await caches.open("caitsith@/|new");
          return [
            ready,
            ...(await Promise.all(
              ["/index.html", shared, changed].map(async (key) =>
                (await cache.match(key)).text(),
              ),
            )),
            await caches.keys(),
          ];
        },
        { shared, changed },
      );
      assert.deepEqual(saved, [
        true,
        "new",
        "original",
        "new",
        ["caitsith@/|new"],
      ]);
      assert.ok(!hits.includes(shared));
      console.log(engine.name(), "reused only the unchanged asset", hits);
    } finally {
      await b.close();
    }
  }
} finally {
  server.close();
}
