import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";

const out = process.env.FRAMES || "/tmp/caitsith-social";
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
      localStorage.setItem("caitsith.night.v2","5");
    });
    await page.route("**/main.js*",async route=>{
      const response=await route.fetch();
      await route.fulfill({response,body:(await response.text()).replace("sim = await setup();",
        "sim = await setup(); window.probe={sim,T,story,scene,animatePeople,life,get food(){return food},solids,turn:a=>yaw=a, get time(){return t}};")});
    });
    await page.goto(process.env.GAME_URL || "http://127.0.0.1:5173");
    await page.waitForFunction(()=>!document.querySelector("#story").disabled,null,{polling:100});
    await page.evaluate(()=>document.querySelector("#story").click());
    const tick=n=>page.evaluate(n=>window.tick(n),n);
    const press=(key,id)=>phone?page.tap("#"+id):page.keyboard.press(key);
    const shot=name=>page.screenshot({path:out+"/"+(phone?"touch-":"pc-")+name+".jpg"});
    const result=await page.evaluate(()=>{
      const {T,solids,animatePeople,scene}=probe;
      const lane=solids.find(o=>o.shopper&&o.index===0);
      const actor=scene.getObjectByName("MarketGuest0");
      const cat=new T.Vector3();
      let early=false, peak=0, last;
      for(let i=0;i<255;i++){
        const dz=3.7-i*.045;
        cat.set(lane.center,0,lane.z+dz);
        animatePeople(cat,probe.time+i/90,1/90,true);
        if(dz>2.4 && lane.x<lane.center-.025) early=true;
        last=actor.getObjectByName("HomeSpine").rotation.y+
          actor.getObjectByName("HomeHead").rotation.y;
        if(dz<-.7) peak=Math.max(peak,last);
      }
      return {early,peak,last};
    });
    console.log(result,errors);
    assert.ok(result.early && result.peak>1.15 && Math.abs(result.last)<.35);
    await tick(150);
    await page.evaluate(()=>{
      const {sim,life,story,food}=probe;
      if(story.stage!==5) throw Error("checkpoint");
      sim.p.copy(food.serving);
      sim.p.y=.01;
      sim.p.x+=.69;
      life.bonds["店主"]=45;
      life.full=15;
      life.meals.shop=48;
      probe.turn(.51);
    });
    await tick(36);
    const sample=()=>page.evaluate(()=>{
      const {scene,life,food,sim,story}=probe;
      const fish=scene.getObjectByName("OfferedFish");
      return {flight:fish.visible, distance:fish.position.distanceTo(food.serving),
        meal:food(sim.p,false,story).near?.id, wait:life.meals.shop,
        full:life.full, notice:document.querySelector("#notice").textContent};
    });
    await press("q","meow");
    await tick(72);
    await press("q","meow");
    await tick(30);
    const arc=await sample();
    console.log({phone,arc});
    assert.ok(arc.flight && !arc.meal && arc.distance<1.5);
    await shot("offer");
    await tick(30);
    const landed=await sample();
    assert.ok(!landed.flight && landed.meal==="shop");
    await press("e","action");
    await tick(192);
    const eaten=await sample();
    console.log({eaten});
    assert.ok(eaten.wait>60 && eaten.full>80);
    await press("q","meow");
    await tick(60);
    assert.ok(!(await sample()).flight);
    assert.deepEqual(errors,[]);
    await page.close();
  }
} finally { await browser.close(); }
