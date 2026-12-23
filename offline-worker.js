// Keep the offline copy specific to this installation directory.
const root = new URL(self.registration.scope);
const namespace = "caitsith@" + root.pathname + "|";
const current = namespace + VERSION;
const absolute = (path) => new URL(path.slice(1), root).href;
function cleanResponse(response) {
  if (!response.redirected) return response;
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
}
// Installing the worker must not depend on enough space for all six chapters.
self.addEventListener("install", (event) =>
  event.waitUntil(self.skipWaiting()),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
);
let saving;
async function saveOffline() {
  const cache = await caches.open(current);
  const marker = absolute("/.offline-ready");
  if (await cache.match(marker)) return;
  // Only reuse immutable Vite assets from a completed installation in
  // this scope. HTML, manifest and icons may change at the same URL.
  let previous;
  for (const name of (await caches.keys()).reverse()) {
    if (name === current || !name.startsWith(namespace)) continue;
    const old = await caches.open(name);
    if (await old.match(marker)) {
      previous = old;
      break;
    }
  }
  // Limit simultaneous downloads and image/model copies on phones.
  for (const path of FILES) {
    const key = absolute(path);
    if (await cache.match(key)) continue;
    let response;
    if (previous && /^\/assets\/.+-[\w-]{8}\.[a-z0-9]+$/i.test(path))
      response = await previous.match(key);
    if (!response) {
      // First visit uses the bypass URL. Reuse the browser HTTP cache for
      // fingerprinted models instead of downloading them again for the PWA.
      if (/^\/assets\/.+-[\w-]{8}\.glb$/.test(path)) {
        const model = await fetch(
          new Request(key + "?_network=1", { cache: "force-cache" }),
        ).catch(() => null);
        if (
          model?.status === 200 &&
          !model.headers.get("content-type")?.includes("text/html")
        )
          response = model;
      }
      if (!response)
        response = await fetch(new Request(key, { cache: "reload" }));
    }
    if (
      response.status !== 200 ||
      (path.startsWith("/assets/") &&
        response.headers.get("content-type")?.includes("text/html"))
    )
      throw Error("Offline cache: " + response.status + " " + path);
    await cache.put(key, cleanResponse(response));
  }
  await cache.put(marker, new Response("ready"));
  for (const key of await caches.keys())
    if (key.startsWith(namespace) && key !== current) await caches.delete(key);
}
self.addEventListener("message", (event) => {
  if (event.data !== "CACHE_OFFLINE") return;
  const port = event.ports[0];
  saving ??= saveOffline().finally(() => (saving = null));
  event.waitUntil(
    saving.then(
      () => port?.postMessage({ ready: true }),
      (error) => port?.postMessage({ ready: false, error: error.message }),
    ),
  );
});
self.addEventListener("fetch", (event) => {
  const req = event.request,
    url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  if (url.searchParams.has("_network")) return;
  if (!url.pathname.startsWith(root.pathname)) return;
  const path = "/" + (url.pathname.slice(root.pathname.length) || "index.html");
  if (!FILES.includes(path)) return;
  event.respondWith(
    (async () => {
      let hit;
      try {
        const cache = await caches.open(current);
        hit = await cache.match(absolute(path));
      } catch {
        // Cache storage can be unavailable or full. Online play still works.
      }
      if (!hit) return fetch(req);
      // Safari streams audio with byte ranges, even on the first play.
      const range = req.headers.get("range");
      if (!range) return cleanResponse(hit);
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
