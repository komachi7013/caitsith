import {webkit} from "playwright";
import assert from "node:assert/strict";
const b=await webkit.launch();
try{
const p=await b.newPage({serviceWorkers:"block"});
let retries=0;
p.on("pageerror",e=>console.log("ERROR",e.message));
await p.route("**/assets/*.glb*",route=>{
 if(!new URL(route.request().url()).searchParams.has("_network")){
  retries++;return route.continue();
 }
 return route.abort("failed");
});
await p.goto("http://127.0.0.1:4174/");
await p.waitForFunction(()=>document.querySelector("#story")?.disabled===false,null,{timeout:90000});
assert.ok(retries>=10);
await p.click("#story");
await p.waitForFunction(()=>document.querySelector("#goal").textContent.includes("段ボール"));
console.log("models retried",retries,"scenario",await p.locator("#goal").textContent());
}finally{await b.close()}
