// Keep the offline copy specific to this installation directory.
const root = new URL(self.registration.scope);
const namespace = "caitsith@" + root.pathname + "|";
const current = namespace + VERSION;
const absolute = (path) => new URL(path.slice(1), root).href;
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(current)
      .then((cache) =>
        cache.addAll(
          FILES.map((path) => new Request(absolute(path), { cache: "reload" })),
        ),
      ),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(namespace) && key !== current)
          await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const req = event.request,
    url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  if (!url.pathname.startsWith(root.pathname)) return;
  const path = "/" + (url.pathname.slice(root.pathname.length) || "index.html");
  if (!FILES.includes(path)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(current);
      const hit = await cache.match(absolute(path));
      if (!hit) return fetch(req);
      // Safari streams audio with byte ranges, even on the first play.
      const range = req.headers.get("range");
      if (!range) return hit;
      const m = /^bytes=(\d*)-(\d*)$/.exec(range);
      const blob = await hit.blob(),
        size = blob.size;
      const from = m?.[1] ? Number(m[1]) : Math.max(0, size - Number(m?.[2]));
      const to = m?.[1] && m[2] ? Math.min(size - 1, Number(m[2])) : size - 1;
      if (!m || from > to)
        return new Response(null, {
          status: 416,
          headers: { "Content-Range": "bytes */" + size },
        });
      return new Response(blob.slice(from, to + 1, blob.type), {
        status: 206,
        headers: {
          "Content-Type": blob.type,
          "Content-Length": String(to - from + 1),
          "Content-Range": "bytes " + from + "-" + to + "/" + size,
          "Accept-Ranges": "bytes",
        },
      });
    })(),
  );
});
