import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";

const out = process.env.FRAMES || "/tmp/caitsith-routes";
await mkdir(out,{recursive:true});
const browser = await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
try {
  for (const phone of [false,true]) {
    const page = await browser.newPage({viewport:phone ? {width:844,height:390} : {width:1120,height:680},isMobile:phone,hasTouch:phone});
    const errors=[];
    page.on("pageerror", e=>errors.push(e.message));
    page.on("console", m=>{if(m.type()==="error")errors.push(m.text().slice(0,300))});
    await page.addInitScript(()=>{
      let frame, now;
      window.requestAnimationFrame = cb=>{frame=cb;return 1};
      window.tick = n=>{
        now ??= performance.now();
        for(let i=0;i<n;i+=6) frame(now+=1000/15);
      };
      localStorage.setItem("caitsith.night.v2","7");
    });
    await page.route("**/main.js*",async route=>{
      const response=await route.fetch();
      await route.fulfill({response,body:(await response.text()).replace("sim = await setup();",
        "sim = await setup(); window.probe={sim,story,get loc(){return (inside?hideout.sim:sim).p.toArray()},get office(){return !!inside}};")});
    });
    await page.goto(process.env.GAME_URL || "http://127.0.0.1:5173");
    await page.waitForFunction(()=>!document.querySelector("#story").disabled,null,{polling:100});
    await page.evaluate(()=>document.querySelector("#story").click());
    const tick=n=>page.evaluate(n=>window.tick(n),n);
    const press=(key,id)=>phone?page.tap("#"+id):page.keyboard.press(key);
    const shot=name=>page.screenshot({path:out+"/"+(phone?"touch-":"pc-")+name+".jpg"});
    async function pos(){
      const p=await page.evaluate(()=>probe.loc);
      console.log(phone,p.map(x=>x.toFixed(2)),await page.textContent("#hint"),errors);
      return p;
    }
    async function go(key,n,hop=false){
      if (phone) {
        const b = await page.locator("#stick").boundingBox();
        const dx = key==="d" ? .25 : 0, dy = key==="w" ? -.25 : 0;
        await page.mouse.move(b.x+b.width*(.5+dx),b.y+b.height*(.5+dy));
        await page.mouse.down();
      } else await page.keyboard.down(key);
      if(hop) await press("Space","jump");
      await tick(n);
      if (phone) await page.mouse.up(); else await page.keyboard.up(key);
      await tick(hop?60:18);
      return pos();
    }
    await tick(120);
    await page.evaluate(()=>probe.sim.p.set(0,.01,23.15));
    await tick(24);
    await go("d",78);
    await go("w",42);
    await shot("approach");
    for(const [i,y] of [.53,1.06,1.61].entries()){
      const p=await go("w",36,true);
      await shot("step"+i);
      assert.ok(Math.abs(p[1]-y)<.04);
    }
    await go("w",180);
    await shot("roof");
    await press("e","action"); await tick(24);
    assert.ok(await page.evaluate(()=>probe.office));
    await press("p","side"); await tick(18);
    assert.ok(!await page.evaluate(()=>probe.office));
    assert.ok(Math.abs((await pos())[1]-1.61)<.04);
    await press("e","action"); await tick(24);
    await go("w",78);
    await shot("office");
    for(const y of [.53,1.1]){
      const p=await go("w",36,true);
      assert.ok(Math.abs(p[1]-y)<.04);
    }
    await press("e","action"); await tick(42);
    const [x,y,z]=await pos();
    assert.ok(Math.abs(y-2.51)<.04 && z>4 && z<5 && x>1.5);
    assert.equal(await page.evaluate(()=>probe.story.stage),7);
    await shot("exit");
    await go("w",288);
    const balcony=await go("w",54,true);
    assert.ok(balcony[2]<-3.18);
    await go("w",Math.round(Math.abs(balcony[2]+5.06)*90/2.35));
    await press("e","action"); await tick(162);
    assert.equal(await page.evaluate(()=>probe.story.stage),8);
    assert.deepEqual(errors,[]);
    await page.close();
  }
}finally{await browser.close()}
