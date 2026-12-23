import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";

const out = process.env.FRAMES || "/tmp/caitsith-senses";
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
      localStorage.setItem("caitsith.night.v2","1");
    });
    await page.route("**/main.js*",async route=>{
      const response=await route.fetch();
      await route.fulfill({response,body:(await response.text()).replace("sim = await setup();",
        "sim = await setup(); window.probe={sim,hero,senses,T,turn:a=>yaw=a,catSound};")});
    });
    await page.goto(process.env.GAME_URL || "http://127.0.0.1:5173");
    await page.waitForFunction(()=>!document.querySelector("#story").disabled,null,{polling:100});
    await page.evaluate(()=>document.querySelector("#story").click());
    const tick=n=>page.evaluate(n=>window.tick(n),n);
    const press=(key,id)=>phone?page.tap("#"+id):page.keyboard.press(key);
    const shot=name=>page.screenshot({path:out+"/"+(phone?"touch-":"pc-")+name+".jpg"});
    await tick(140);
    await page.keyboard.down("w");
    await tick(160);
    await page.keyboard.up("w");
    await tick(96);
    const skull=()=>page.evaluate(()=>probe.hero.root.getObjectByName("Skull").getWorldPosition(new probe.T.Vector3()).y);
    const initial=await skull();
    await shot("standing");
    await press("f","sniff");
    await tick(48);
    const low=await skull();
    console.log({phone,initial,low,trace:await page.textContent("#trace")});
    await shot("scent");
    assert.ok(low<initial-.13);
    await tick(135);
    assert.ok(Math.abs((await skull())-initial)<.03);
    await page.keyboard.press("m");
    await press("t","listen");
    await tick(24);
    await shot("sound");
    assert.match(await page.textContent("#trace"),/鈴の音/);
    const arrow=()=>page.locator("#trace i").evaluate(e=>e.style.transform);
    const before=await arrow();
    await page.evaluate(()=>probe.turn(1.2));
    await tick(12);
    assert.notEqual(await arrow(),before);
    await page.evaluate(()=>probe.catSound(466,.54,probe.sim.p.clone().add(new probe.T.Vector3(1,0,-2))));
    await tick(6);
    assert.match(await page.textContent("#trace"),/スミの声/);
    await shot("normal");
    await press("y","dark");
    await tick(72);
    await shot("night");
    assert.ok(await page.evaluate(()=>probe.senses.vision>.95));
    await press("y","dark");
    await tick(90);
    assert.ok(await page.evaluate(()=>probe.senses.vision<.01));
    await tick(340);
    assert.ok(await page.isHidden("#trace"));
    await press("y","dark");
    await page.keyboard.press("r");
    await tick(10);
    assert.equal(await page.getAttribute("#dark","aria-pressed"),"false");
    assert.deepEqual(errors,[]);
    await page.close();
  }
} finally {await browser.close()}
