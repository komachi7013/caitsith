import {webkit} from "playwright";
import assert from "node:assert/strict";
const browser=await webkit.launch();
try{
 for(const failBoth of [false,true]){
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:"block"});
  let tries=0;
  await page.route("**/assets/index-*.js*",async route=>{
   tries++;
   const direct=new URL(route.request().url()).searchParams.get("_network")==="1";
   if(!direct||failBoth)return route.fulfill({status:503,contentType:"text/plain",body:"temporarily unavailable"});
   return route.fulfill({contentType:"text/javascript",body:"window.started=(window.started||0)+1;document.querySelector('#loading').textContent='';"});
  });
  await page.goto("http://127.0.0.1:4174/");
  if(failBoth){
   await page.waitForFunction(()=>document.querySelector("#loading").textContent.includes("HTTP 503"));
   const bounds=await page.locator("#loading small").boundingBox();
   console.log("bounds",bounds);
   assert.ok(bounds.x>=0&&bounds.x+bounds.width<=390&&bounds.y+bounds.height<844);
   console.log("failure detail visible on phone",await page.locator("#loading").textContent());
  }else{
   await page.waitForFunction(()=>window.started===1);
   assert.equal(tries,2);
   console.log("failed script retried once without cache, initialized once");
  }
  await page.close();
 }
}finally{await browser.close()}
