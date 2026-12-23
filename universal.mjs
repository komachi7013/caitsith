// One shared page and runtime. Local files cannot fetch GLBs or ES modules
// in Chrome, so only file: loads the additional data via a classic script.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
const read = (name) => readFileSync("dist/" + name, "utf8");
let html = read("index.html");
const js = html.match(
  /<script type="module" crossorigin src="\/(assets\/[^"]+)"><\/script>/,
);
const css = html.match(
  /<link rel="stylesheet" crossorigin href="\/(assets\/[^"]+)"/,
);
if (!js || !css) throw Error("Vite entry not found");
const binary = {};
for (const file of readdirSync("dist/assets")) {
  const ext = file.split(".").pop();
  const type =
    (file.includes("Face-") || file.startsWith("radiance-")) && ext === "png"
      ? "image/png"
      : ext === "jpg" && !file.startsWith("title-")
        ? "image/jpeg"
        : { glb: "model/gltf-binary", mp3: "audio/mpeg" }[ext];
  if (type)
    binary[file] =
      "data:" +
      type +
      ";base64," +
      readFileSync("dist/assets/" + file).toString("base64");
}
let code = read(js[1]);
if (/\bimport\.meta\b|\bexport\s*\{/.test(code))
  throw Error("Expected a self-contained Vite bundle");
for (const file of Object.keys(binary)) {
  const ref = JSON.stringify("/assets/" + file);
  if (!code.includes(ref)) throw Error("Asset reference missing: " + file);
  code = code.replaceAll(ref, "assetURL(" + JSON.stringify(file) + ")");
}
const local = "window.caitsithFiles=" + JSON.stringify(binary) + ";";
const name =
  "local-" +
  createHash("sha256").update(local).digest("hex").slice(0, 12) +
  ".js";
writeFileSync("dist/" + name, local);
const runtime = `(async function(){
"use strict";
// Read online assets directly. Retain the worker cache as an offline fallback.
const directFetch=window.fetch.bind(window);
window.fetch=async (input,options)=>{
 const request=new Request(input,options);
 const url=new URL(request.url);
 const asset=request.method==="GET" && url.origin===location.origin &&
   url.pathname.includes("/assets/") && !url.searchParams.has("_network");
 if(!asset)return directFetch(input,options);
 const direct=new URL(url);
 direct.searchParams.set("_network","1");
 // Immutable GLBs already stored by this installation can be reused.
 // Retain the bypass URL as a fallback for a missing or stale worker.
 const cachedModel=url.pathname.endsWith(".glb") && navigator.serviceWorker?.controller;
 const online=navigator.onLine!==false && !cachedModel;
 const first=online?new Request(direct,request):request;
 const fallback=online?request:new Request(direct,request);
 try {
   const response=await directFetch(first);
   if(response.ok && !response.headers.get("content-type")?.includes("text/html"))return response;
   if(!response.ok && response.status<500 && response.status!==404)return response;
 } catch(error) {
   if(request.signal.aborted)throw error;
 }
 return directFetch(fallback);
};
const embedded=window.caitsithFiles;
delete window.caitsithFiles;
const assetURL=file=>embedded?embedded[file]:new URL("./assets/"+file,document.baseURI).href;
${code}
})().catch(error=>{
 const status=document.querySelector("#loading");
 status.textContent="ゲームの初期化に失敗しました。";
 const detail=document.createElement("small");
 detail.style.display="block";
 detail.style.overflowWrap="anywhere";
 detail.textContent=(error?.name || "Error")+": "+(error?.message || String(error));
 status.append(detail);
 console.error(error);
});`;
writeFileSync("dist/" + js[1], runtime);
writeFileSync("dist/" + css[1], read(css[1]).replaceAll("/assets/", "./"));
html = html
  .replace(js[0], "")
  .replace(css[0], '<link rel="stylesheet" href="./' + css[1] + '"')
  .replace(/<link rel="manifest"[^>]*>/, "")
  .replaceAll('href="/cat-', 'href="./cat-')
  .replace('href="/cat.svg"', 'href="./cat.svg"')
  .replace(
    "</body>",
    `<script>
(() => {
  const load = (src, next, retried = false) => {
    const tag = document.createElement("script");
    tag.src = src;
    tag.onload = next;
    tag.onerror = async () => {
      if(location.protocol!=="file:" && !retried){
        tag.remove();
        const direct=new URL(src,document.baseURI);
        if(direct.searchParams.has("_network"))direct.searchParams.delete("_network");
        else direct.searchParams.set("_network","1");
        document.querySelector("#loading").textContent="ゲーム本体の読み込みを再試行しています…";
        load(direct.href,next,true);
        return;
      }
      const status = document.querySelector("#loading");
      if (location.protocol === "file:") {
        status.textContent = "読み込みに失敗しました。配布フォルダをすべて展開してから開いてください。";
        return;
      }
      const url = new URL(src, document.baseURI);
      status.textContent = "ゲーム本体を読み込めませんでした。通信状態を確認して再読み込みしてください。";
      const detail = document.createElement("small");
      detail.style.display = "block";
      detail.style.overflowWrap = "anywhere";
      detail.textContent = url.pathname;
      status.append(detail);
      console.error("Game script failed to load", url.href);
      try {
        url.searchParams.set("_network","1");
        const result = await fetch(url, {method:"HEAD", cache:"no-store"});
        detail.textContent += " · HTTP " + result.status;
        if (result.ok) detail.textContent += " · " + (result.headers.get("content-type") || "形式不明");
      } catch (error) {
        detail.textContent += " · 通信エラー";
        console.error(error);
      }
    };
    document.body.append(tag);
  };
  const run = () => load("./${js[1]}" + (location.protocol!=="file:" && navigator.onLine!==false?"?_network=1":""));
  if (location.protocol === "file:") load("./${name}", run);
  else {
    const app = document.createElement("link");
    app.rel = "manifest";
    app.href = "./manifest.webmanifest";
    document.head.append(app);
    run();
  }
})();
</script>
</body>`,
  );
writeFileSync("dist/index.html", html);
