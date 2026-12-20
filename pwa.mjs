// Generate a versioned, complete cache list after Vite fingerprints the assets.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const assets = [
  "/index.html",
  "/manifest.webmanifest",
  "/cat.svg",
  "/cat-192.png",
  "/cat-512.png",
  ...readdirSync("dist/assets").map((f) => "/assets/" + f),
];
const source = readFileSync("offline-worker.js", "utf8");
const hash = createHash("sha256").update(source);
for (const path of assets)
  hash.update(path).update(readFileSync("dist" + path));
writeFileSync(
  "dist/sw.js",
  "const VERSION='caitsith-" +
    hash.digest("hex").slice(0, 16) +
    "',FILES=" +
    JSON.stringify(assets) +
    ";\n" +
    source,
);
