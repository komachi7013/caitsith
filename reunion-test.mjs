import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";

const out = process.env.FRAMES || "/tmp/caitsith-reunion";
await mkdir(out,{recursive:true});
const browser = await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
try {
  for (const [stage,phone] of [[5,false],[9,false],[9,true]]) {
    const page = await browser.newPage({viewport:phone ? {width:844,height:390} : {width:1120,height:680},isMobile:phone,hasTouch:phone});
    const errors=[];
    page.on("pageerror", e=>errors.push(e.message));
    page.on("console", m=>{if(m.type()==="error")errors.push(m.text().slice(0,300))});
    await page.addInitScript(({stage,phone})=>{
      let frame, now;
      window.requestAnimationFrame = cb=>{frame=cb;return 1};
      window.tick = n=>{
        now ??= performance.now();
        for(let i=0;i<n;i+=6) frame(now+=1000/15);
      };
      const key="caitsith.night.v2";
      localStorage.setItem(key,String(stage));
      localStorage.setItem(key+".hour", JSON.stringify({
        stage, response:true, trust:phone, escape:phone?"roof":"window",
        life:{bonds:{"店主":60,"ハチ":45,"ムギ":80,"203号室の住人":phone?50:0},
          memories:{"店主/お届け":true,"ハチ/魚":true}}
      }));
    },{stage,phone});
    await page.route("**/main.js*",async route=>{
      const response=await route.fetch();
      await route.fulfill({response,body:(await response.text()).replace("sim = await setup();",
        "sim = await setup(); window.probe={sim,T,story,scene,animatePeople,life,greetings,others,turn:a=>yaw=a, get time(){return t}};")});
    });
    await page.goto(process.env.GAME_URL || "http://127.0.0.1:5173");
    await page.waitForFunction(()=>!document.querySelector("#story").disabled,null,{polling:100});
    await page.evaluate(()=>document.querySelector("#story").click());
    const tick=n=>page.evaluate(n=>window.tick(n),n);
    const notice=()=>page.textContent("#notice");
    if(stage===5){
      await page.keyboard.down("w"); await tick(36); await page.keyboard.up("w"); await tick(12);
      const cat=await page.evaluate(()=>[probe.greetings.get("ハチ")?.kind,probe.others[2].call]);
      console.log(cat,errors,await page.evaluate(()=>[probe.story.stage,probe.time,probe.sim.p.toArray(),probe.others[2].root.position.toArray(),probe.life.bonds]));
      assert.equal(cat[0],"chirp");
      assert.ok(cat[1]>=0);
      await page.evaluate(()=>{probe.sim.p.set(-1.58,.01,38.7);probe.turn(.79)});
    }
    await tick(402);
    console.log({phone,stage,line:await notice(),errors});
    assert.match(await notice(),stage===5?/届け/:phone?/ソファ/:/コップ/);
    await page.screenshot({path:out+"/"+stage+"-"+phone+".jpg"});
    await tick(278);
    assert.equal(await notice(),"");
    if(stage===9){
      const saved=await page.evaluate(()=>{
        probe.story.saveLife();
        return JSON.parse(localStorage.getItem("caitsith.night.v2.hour")).life;
      });
      assert.ok(saved.memories["203号室の住人/"+(phone?"ソファ":"コップ")]);
      assert.equal(saved.bonds["203号室の住人"],phone?50:0);
    }
    assert.deepEqual(errors,[]);
    await page.close();
  }
} finally { await browser.close(); }
