import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";

const out = process.env.FRAMES || "/tmp/caitsith-contact";
await mkdir(out,{recursive:true});
const browser = await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
try {
  for (const [phone,rain] of [[false,false],[true,false],[false,true]]) {
    const page = await browser.newPage({viewport:phone ? {width:844,height:390} : {width:1120,height:680},isMobile:phone,hasTouch:phone});
    const errors=[];
    page.on("pageerror", e=>errors.push(e.message));
    page.on("console", m=>{if(m.type()==="error")errors.push(m.text().slice(0,300))});
    await page.addInitScript((rain)=>{
      let frame, now;
      window.requestAnimationFrame = cb=>{frame=cb;return 1};
      window.tick = n=>{
        now ??= performance.now();
        for(let i=0;i<n;i+=6) frame(now+=1000/15);
      };
      localStorage.setItem("caitsith.night.v2",rain?"15":"7");
    },rain);
    await page.route("**/main.js*",async route=>{
      const response=await route.fetch();
      await route.fulfill({response,body:(await response.text()).replace("sim = await setup();",
        "sim = await setup(); window.probe={get sim(){return sim},get scene(){return away ? outer.scene : scene},story,hero,look:(a,b,r=2.14)=>{yaw=a;pitch=b;zoom=r}};")});
    });
    await page.goto(process.env.GAME_URL || "http://127.0.0.1:5173");
    await page.waitForFunction(()=>!document.querySelector("#story").disabled,null,{polling:100});
    await page.evaluate(()=>document.querySelector("#story").click());
    const tick=n=>page.evaluate(n=>window.tick(n),n);
    const press=(key,id)=>phone?page.tap("#"+id):page.keyboard.press(key);
    const shot=name=>page.screenshot({path:out+"/"+(phone?"touch-":"pc-")+name+".jpg"});
    await tick(100);
    if (rain) {
      await page.keyboard.down("w");
      await tick(96);
      await page.keyboard.up("w");
      await tick(36);
      const wet=()=>page.evaluate(()=>{
        const mesh=probe.scene.getObjectByName("WetPawprints");
        const waves=probe.scene.getObjectByName("AsphaltReflection").material.uniforms.paw.value;
        return {count:mesh.count,visible:mesh.visible,ripple:waves.some(v=>v.z>=0)};
      });
      const initial=await wet();
      console.log({rain,initial,errors});
      assert.ok(initial.visible && initial.ripple);
      await shot("rain");
      await tick(840);
      assert.equal((await wet()).visible,false);
      assert.deepEqual(errors,[]);
      await page.close();
      continue;
    }
    await page.evaluate(()=>{
      const {sim,scene,hero}=probe;
      sim.p.set(0,.01,23);
      probe.look(0,.65);
      const contact=scene.userData.footfall;
      window.landed=[];
      scene.userData.footfall=(root,index,x,y,z,landing)=>{
        contact(root,index,x,y,z,landing);
        if(root===hero.root) landed.push({index,x,y,z,landing});
      };
    });
    await tick(24);
    await page.keyboard.down("w");
    await tick(90);
    await page.keyboard.up("w");
    await tick(30);
    await page.evaluate(()=>probe.look(-1.99,1.08,1.28));
    await tick(42);
    await shot("prints");
    const stats=await page.evaluate(()=>{
      const mesh=probe.scene.getObjectByName("WetPawprints");
      return [mesh.count,new Set(landed.map(p=>p.index)).size,landed.length,mesh.visible,Array.from({length:mesh.count},(_,i)=>mesh.instanceMatrix.array[16*i+14].toFixed(2))];
    });
    console.log({phone,stats,errors});
    assert.ok(stats[0]>0 && stats[1]===4 && stats[3]);
    await tick(60);
    assert.equal(await page.evaluate(()=>landed.length),stats[2]);
    await page.evaluate(()=>{probe.sim.p.set(2.12,2.51,-5.03);probe.look(-Math.PI/2,.12)});
    await tick(30);
    const edge=()=>page.evaluate(()=>{
      const geo=probe.scene.getObjectByName("Curtain203Left").geometry;
      const p=geo.attributes.position;
      return [p.getZ(0),p.getZ(geo.parameters.heightSegments*(geo.parameters.widthSegments+1))];
    });
    const start=await edge();
    await press("e","action");
    await tick(78);
    await shot("cross");
    const pass=await edge();
    await tick(240);
    const rest=await edge();
    await shot("room");
    console.log({start,pass,rest,errors});
    assert.equal(await page.evaluate(()=>probe.story.stage),8);
    assert.equal(start[0],pass[0]);
    assert.ok(Math.abs(start[1]-pass[1])>.1 && Math.abs(start[1]-rest[1])<.02);
    assert.deepEqual(errors,[]);
    await page.close();
  }
}finally{await browser.close()}
