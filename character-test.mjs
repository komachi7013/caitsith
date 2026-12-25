// Deterministic rig review in a neutral studio, using the game's loaded models.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
const out = process.env.FRAMES || "/tmp/caitsith-actors";
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 960, height: 600 },
    isMobile: Boolean(process.env.TOUCH_COATS),
    hasTouch: Boolean(process.env.TOUCH_COATS),
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 500));
  });
  await page.route("**/main.js*", async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      body: (await response.text()).replace(
        "sim = await setup();",
        "sim = await setup(); window.rigs={T,catSound,sim,hero,others,scene,canvas,animatePeople,react};",
      ),
    });
  });
  await page.goto(process.env.GAME_URL || "http://127.0.0.1:5173");
  await page.waitForSelector("#demo:enabled", { timeout: 60000 });
  await page.evaluate(
    (flag) => (window.portraits = flag),
    Boolean(process.env.PORTRAITS || process.env.HANDS),
  );
  await page.evaluate(() => {
    const { T, hero, others, scene, canvas, animatePeople } = rigs;
    const studio = new T.Scene(),
      camera = new T.PerspectiveCamera(34, 1.6, 0.01, 20);
    studio.background = new T.Color(0x344358);
    const floor = new T.Mesh(
      new T.PlaneGeometry(15, 15),
      new T.MeshStandardMaterial({ color: 0x344358 }),
    );
    window.studioFloor = floor;
    floor.rotation.x = -Math.PI / 2;
    studio.add(floor);
    const key = new T.DirectionalLight(0xffe7cc, 2.1),
      fill = new T.DirectionalLight(0xffead0, 1.4);
    key.position.set(2, 3, -3);
    fill.position.set(-2, 2, 3);
    studio.add(key, fill, new T.HemisphereLight(0xfffaff, 0xb7aab0, 1.42));
    const cats = [hero, ...others],
      humans = ["Walk", "Home", "Cook"].map((name) =>
        scene.getObjectByName(name),
      );
    window.humans = humans;
    if (window.portraits)
      for (
        let j = 0;
        j < (matchMedia("(pointer:coarse), (hover:none)").matches ? 4 : 6);
        j++
      )
        humans.push(scene.getObjectByName("MarketGuest" + j));
    for (const root of [...cats.map((c) => c.root), ...humans])
      studio.add(root);
    function pose(i, speed, m, k) {
      const cat = cats[i];
      cat.animate(
        k / 90,
        speed,
        false,
        m.water ?? 0,
        false,
        false,
        false,
        { air: 0, sneak: false, tailLift: false, gaze: 0, ...m },
        1 / 90,
      );
      cat.root.updateMatrixWorld(true);
      return cat.feet.map((b) => b.getWorldPosition(new T.Vector3()).toArray());
    }
    window.pose = pose;
    window.profileFrame = (id, step, speed, detail, water) => {
      const actor = cats[id].root;
      for (const root of [...cats.map((c) => c.root), ...humans])
        root.visible = root === actor;
      const scale = [1, 1.04, 1.04, 0.66][id];
      const view = new T.OrthographicCamera(-0.91, 0.91, 0.56875, -0.56875, 0.01, 20);
      view.zoom = (detail === "rear" ? 1.13 : detail === 'shoulder' ? 2.04 : detail ? 2.65 : 1) / scale;
      view.updateProjectionMatrix();
      const local = (x,y,z) => new T.Vector3(x,y,z).multiplyScalar(scale)
        .applyAxisAngle(new T.Vector3(0,1,0), actor.rotation.y).add(actor.position);
      const y = detail === "rear" ? .41 : detail === "shoulder" ? .49 : detail ? .31 : .46;
      const z = detail === "shoulder" ? -.25 : detail ? .205 : .145;
      if (detail === "rear") view.position.copy(local(0,.74,3));
      else view.position.copy(local(3,y,z));
      view.lookAt(local(0,y,z));
      floor.visible = false;
      studio.background.set(0xfffcf5);
      const pace = [1.05,1.05,0.92,0.83][id];
      for (let k = step === 0 ? -90 : 0; k < 3; k++)
        pose(id, speed || pace, {water}, 90 + 3 * step + k);
      canvas.render(studio, view);
      return canvas.domElement.toDataURL("image/jpeg", 0.97).split(",")[1];
    };
    window.frame = (id, x, y, z, h) => {
      const actor = id < 4 ? cats[id].root : humans[id - 4];
      for (const root of [...cats.map((c) => c.root), ...humans])
        root.visible = root === actor;
      const facing = actor.rotation.y;
      camera.position
        .set(x, y, z)
        .applyAxisAngle(new T.Vector3(0, 1, 0), facing)
        .add(actor.position);
      camera.lookAt(actor.position.clone().add(new T.Vector3(0, h, 0)));
      if (window.originalLight && !window.hairLight) {
        floor.visible = true;
        studio.background.set(0x344358);
        key.position.set(2, 3, -3);
        key.intensity = 2.1;
        fill.intensity = 1.4;
        window.originalLight = false;
      }
      if (window.hairLight) {
        floor.visible = false;
        studio.background.set(window.hairLight === "day" ? 0xffedda : 0x101825);
        key.position.set(-x + 0.12, 0.18, -z)
          .applyAxisAngle(new T.Vector3(0, 1, 0), facing);
        key.intensity = window.hairLight === "off" ? 0 : 3.4;
        fill.intensity = 0.55;
      }
      if (id === 5 && window.followHead) {
        const head = actor.getObjectByName("HomeHead");
        camera.position.copy(
          head.localToWorld(new T.Vector3(0.065, 0.082, 0.7)),
        );
        camera.lookAt(head.localToWorld(new T.Vector3(0, 0.082, 0.043)));
      }
      canvas.render(studio, camera);
      return canvas.domElement.toDataURL("image/jpeg", 0.96).split(",")[1];
    };
    window.person = (t, p) => animatePeople(new T.Vector3(...p), t, 1 / 90);
  });
  async function capture(name, ...args) {
    const data = await page.evaluate((a) => frame(...a), args);
    await writeFile(out + "/" + name + ".jpg", Buffer.from(data, "base64"));
  }
  if (process.env.POSTURE_REVIEW) {
    for (let id=0;id<(process.env.QUICK ? 1 : 4);id++) {
      const shots = await page.evaluate(id => {
        const { hero, T, canvas } = rigs;
        const root = [hero,...rigs.others][id].root;
        const scale = root.scale.y;
        root.rotation.set(0,0,0);
        root.position.set(0,0,0);
        frame(id,1,.5,-1,.32);
        studioFloor.visible = false;
        root.parent.background.set(0xe9e6df);
        const view = new T.OrthographicCamera(-.89,.89,.55625,-.55625,.01,10);
        const images = {};
        function capture(label, all = true) {
          view.zoom = /^(jump|land)/.test(label) ? .8/scale : 1/scale;
          view.updateProjectionMatrix();
          for (const angle of all ? [0,40,90,180] : [90]) {
            const a = angle*Math.PI/180;
            view.position.set(3*Math.sin(a),.58*scale,-3*Math.cos(a));
            view.lookAt(0,.415*scale,0);
            canvas.render(root.parent,view);
            images[label+'-'+angle] = canvas.domElement.toDataURL('image/jpeg',.94).split(',')[1];
          }
        }
        let tick=0;
        for(const label of ['stand','sit','loaf','rise','walk']) {
          root.userData.curlUp = label==='loaf';
          for(let k=0;k<180;k++){
            pose(id,label==='walk'?1.05:0,{sit:+(label==='sit')},tick++);
            if (label==='loaf' && k<60) {
              const y = root.getObjectByName("Pelvis").getWorldPosition(new T.Vector3()).y;
              if (!(y < .21*scale)) throw Error("Haunches rising during sit to loaf: "+y);
            }
            if(label==='walk' && k>=120 && k%8===0) capture('step'+k,k===144);
          }
          if(label!=='rise') capture(label);
        }
        for(let k=0;k<16;k++)pose(id,0,{load:k/16},tick++);
        capture('load');
        const ascent = [];
        for(let k=1;k<=73;k++){
          const feet = pose(id,2,{air:k/90,vy:4.94-12*k/90},tick++);
          if (k>=25 && k<=36) ascent.push(feet[0][2]);
          if (!feet.flat().every(Number.isFinite)) throw Error("Invalid jump coordinates");
          if([9,18,27,37,48,60,72].includes(k)) capture('jump'+k);
        }
        // The previous phase clamp froze the hind paw ahead of the apex.
        if (ascent[0]-ascent.at(-1)<.035*root.scale.z) throw Error("Held pose during ascent");
        for(let k=0;k<32;k++){
          const age = (k+1)/90;
          pose(id,1,{
            impact: Math.sin(Math.PI*Math.min(1,age/.205))**1.5,
            followThrough: Math.max(0,1-age/.095)**2,
          },tick++);
          if([3,12,31].includes(k))capture('land'+k);
        }
        return images;
      },id);
      for(const [name,data] of Object.entries(shots)){
        assert.ok(data.length>3000);
        await writeFile(out+'/'+(id?id+'-':'')+name+'.jpg',Buffer.from(data,'base64'));
      }
      console.log("Posture views",id,Object.keys(shots).length);
    }
    assert.deepEqual(errors,[]);
  } else if (process.env.CAT_PORTRAITS) {
    // Use the playable materials and the same 1600 x 940 crop as the notebook.
    const names = ["Hero", "Sumi", "Mugi", "Hachi"];
    for (const [id, name] of names.entries()) {
      const png = await page.evaluate(id => {
        const { T, hero, others, canvas } = rigs;
        const actor = [hero, ...others][id].root;
        const scale = [1,1.04,1.04,.66][id];
        frame(id, 0, .5, -1, .5);
        window.studioFloor.visible = false;
        for (let k=0;k<110;k++) pose(id, 0, {sit:1}, k);
        canvas.setPixelRatio(1);
        canvas.setSize(1600, 940, false);
        const camera = new T.OrthographicCamera(-.42,.42,.24675,-.24675,.01,8);
        camera.zoom = 1/scale;
        camera.updateProjectionMatrix();
        const center = actor.getObjectByName("Skull").getWorldPosition(new T.Vector3());
        center.y += .042*scale;
        camera.position.set(-.68,.18,-3)
          .applyAxisAngle(new T.Vector3(0,1,0),actor.rotation.y).add(center);
        camera.lookAt(center);
        canvas.render(actor.parent,camera);
        return canvas.domElement.toDataURL("image/png").split(",")[1];
      },id);
      await writeFile(out+"/"+name+"Face.png",Buffer.from(png,"base64"));
    }
    assert.deepEqual(errors,[]);
  } else if (process.env.HANDS) {
    const { reviewPeople } = await import("./hands-test.mjs");
    await reviewPeople(page, out);
    assert.deepEqual(errors, []);
  } else if (process.env.ATTENTION || process.env.ATTENTION_CLIP) {
    const { reviewAttention } = await import("./attention-test.mjs");
    await reviewAttention(page, out);
    assert.deepEqual(errors, []);
  } else if (process.env.FUR_REVIEW) {
    for (let id = 0; id < 4; id++) {
      const { shots, levels } = await page.evaluate((id) => {
        const { hero, others } = rigs,
          cat = [hero, ...others][id],
          r = cat.root;
        r.rotation.set(0, 0, 0);
        r.position.set(0, 0.007, 0);
        r.userData.curlUp = false;
        const [key, fill, sky] = r.parent.children.filter((o) => o.isLight);
        const size = [1, 1.04, 1.04, 0.655][id];
        const shots = {},
          levels = {};
        const fur = r
          .getObjectsByProperty("isMesh", true)
          .find((o) => o.geometry.attributes.fibre);
        const shader = { uniforms: {}, vertexShader: "", fragmentShader: "" };
        fur.material.onBeforeCompile(shader);
        const map = shader.uniforms.coatMap?.value;
        {
          if (!map?.generateMipmaps || !map.image.data.some(v => v !== map.image.data[0]))
            throw Error("Missing filtered coat grain");
          const { fibre, position } = fur.geometry.attributes;
          const counts = [0, 0], lengths = [0, 0];
          for (let i = 2; i < fibre.count; i += 3) {
            const length = Math.hypot(fibre.getX(i), fibre.getY(i), fibre.getZ(i));
            if (!Number.isFinite(length) || length > .09*(cat.profile?.length ?? 1)) throw Error("Invalid fibre");
            const y = position.getY(i) - fibre.getY(i);
            const z = position.getZ(i) - fibre.getZ(i);
            const region = y < .05 ? 0 : y > .26 && y < .35 && z < -.25 ? 1 : -1;
            if (region >= 0) {
              counts[region]++;
              lengths[region] += length;
            }
          }
          if (!(lengths[1]/counts[1] > 2*lengths[0]/counts[0]))
            throw Error("Breast should have longer fur than paws");
          levels.fibres = fibre.count / 3;
        }
        const moisture = shader.uniforms.moisture.value;
        for (const state of [
          "dry",
          "rim",
          "off",
          "puddle",
          "wet",
          "wetRim",
          "dried",
        ]) {
          const wet = state === "wet" || state === "wetRim";
          const back = ["rim", "off", "wetRim"].includes(state);
          const water = state === "puddle" ? 0.62 : wet ? 1 : 0;
          for (let k = 0; k < 130; k++)
            pose(id, 0, { water, splash: state === "puddle" }, k);
          levels[state] = moisture.toArray();
          key.position.set(...(back ? [-3, 1.1, 0.28] : [2, 3, -3]));
          key.color.set(back ? 0xffce86 : 0xffe7cc);
          key.intensity = back ? (state === "off" ? 0 : 3) : 2.1;
          fill.intensity = back ? 0.28 : 1.4;
          sky.intensity = back ? 0.46 : 1.42;
          studioFloor.visible = false;
          r.parent.background.set(back ? 0x172236 : 0x435365);
          shots[state] = frame(
            id,
            1.47 * size,
            0.57 * size,
            -0.66 * size,
            0.395 * size,
          );
          if (state === "dry" || state === "wet" || state === "rim")
            shots[state + "Face"] = frame(
              id,
              0.37 * size,
              0.545 * size,
              -1.018 * size,
              0.449 * size,
            );
        }
        pose(id, 0, { water: 0.6, shake: 1 }, 131);
        levels.shake = moisture.toArray();
        return { shots, levels };
      }, id);
      for (const [name, data] of Object.entries(shots)) {
        assert.ok(data.length > 3000);
        await writeFile(
          out + "/" + id + name + ".jpg",
          Buffer.from(data, "base64"),
        );
      }
      assert.equal(levels.fibres,Math.round([93000,33000,54000,31000][id]*(process.env.TOUCH_COATS ? .29 : 1)));
      assert.ok(levels.puddle[0] < 0.1 && levels.puddle[1] > 0.95);
      assert.ok(levels.wet[0] > 0.99 && levels.wet[1] > 0.99);
      assert.ok(levels.dried[0] < 0.06 && levels.dried[1] < 0.06);
      assert.ok(levels.shake[2] < -0.1);
      assert.notEqual(shots.rim, shots.off);
      assert.notEqual(shots.dry, shots.wet);
      console.log("coat", id, Object.keys(shots).length);
    }
    assert.deepEqual(errors, []);
  } else if (process.env.FOOTING) {
    const { checkFooting } = await import("./footing-test.mjs");
    await checkFooting(page, out);
    assert.deepEqual(errors, []);
  } else if (process.env.VOICE) {
    const results = await page.evaluate(() => {
      const {hero, others, catSound} = rigs;
      const cats = [hero,...others];
      const jaws = cats.map(c => {
        const fur = c.root.getObjectsByProperty("isMesh",true)
          .find(o => o.geometry.attributes.fibre);
        const shader = {uniforms:{},vertexShader:"",fragmentShader:""};
        fur.material.onBeforeCompile(shader);
        return shader.uniforms.lip.value;
      });
      const clips = [];
      for (const [id,c] of cats.entries()) {
        const source = id ? c.root.position : undefined;
        const length = [.61,.32,.56,.32][id];
        const oral = c.root.getObjectByName("OralCavity");
        const readings = [];
        catSound(c.profile?.voice ?? 510,length,source);
        for(let k=0;k<70;k++){
          cats.forEach((_,i)=>pose(i,0,{},k));
          if(jaws.some((v,i)=>i!==id && v.z!==0)) throw Error("Wrong speaker");
          readings.push(jaws[id].z);
        }
        if(oral.visible) throw Error("Mouth remained open");
        catSound(54,1.4,source);
        pose(id,0,{},71);
        if(jaws[id].z!==0) throw Error("Mouth opened during purr");
        c.speak(.61);
        pose(id,0,{carry:true},72);
        pose(id,0,{},73);
        if(jaws[id].z!==0) throw Error("Mouth opened while carrying");
        clips.push({length,readings});
      }
      return clips;
    });
    for(const {length,readings} of results){
      const peak = Math.max(...readings);
      assert.ok(peak>.023 && peak<.036);
      assert.ok(readings[0]<peak*.1);
      assert.ok(readings[Math.floor(length*90*.8)]<peak*.4);
      assert.equal(readings[Math.ceil(length*90)],0);
    }
    assert.deepEqual(errors,[]);
    console.log("Verified independent jaw envelopes, purring and carrying",results.length);
    for(let id=0;id<4;id++){
      const captures = await page.evaluate(id => {
        const {hero, T, canvas} = rigs;
        const cat = [hero,...rigs.others][id], root = cat.root;
        frame(id, 0, .5, -1, .5);
        window.studioFloor.visible = false;
        root.parent.background.set(0xfffcf5);
        const skull = root.getObjectByName("Skull");
        const body = root.getObjectsByProperty("isSkinnedMesh",true).find(o=>o.name.startsWith("Body"));
        const idx = body.skeleton.bones.findIndex(b=>b.name==="Mandible");
        const {position, skinIndex, skinWeight} = body.geometry.attributes;
        let chin = -1;
        for (let i=0;i<position.count;i++) {
          if (Math.abs(position.getX(i))>.01 || position.getZ(i)>-.492) continue;
          for (let j=0;j<4;j++) {
            if (skinIndex.getComponent(i,j)===idx && skinWeight.getComponent(i,j)>.85 &&
                (chin<0 || position.getZ(i)<position.getZ(chin))) chin=i;
          }
        }
        if (chin<0) throw Error("Unbound chin");
        const height = () => skull.worldToLocal(body.localToWorld(
          body.getVertexPosition(chin,new T.Vector3())));
        const lids = ["UpperLidL","UpperLidR","LowerLidL","LowerLidR"].map(n=>root.getObjectByName(n));
        const camera = new T.OrthographicCamera(-.225,.225,.141,-.141,.01,8);
        const shots = {};
        function snap(name, angle = -.35) {
          const center = skull.getWorldPosition(new T.Vector3());
          center.y += .031;
          camera.position.set(3*Math.sin(angle),.07,-3*Math.cos(angle))
            .applyAxisAngle(new T.Vector3(0,1,0),root.rotation.y).add(center);
          camera.lookAt(center);
          canvas.render(root.parent,camera);
          shots[name]=canvas.domElement.toDataURL("image/jpeg",.97).split(",")[1];
        }
        for (let i=0;i<90;i++) pose(id,0,{},i);
        const closed = height();
        snap("relaxed");
        const teeth = root.getObjectByName("LowerTeeth");
        cat.speak(.61);
        for (let i=0;i<60;i++) {
          pose(id,0,{},90+i);
          if (i===12) {
            if (!teeth.visible || !teeth.parent.visible || teeth.scale.y < .95)
              throw Error("Missing lower teeth at peak gape");
            snap("meow-front",0);
            snap("meow-side",-Math.PI/2);
            snap("meow-angle",-.84);
          }
          if (i===36) {
            if (teeth.scale.y>.35 && teeth.parent.visible)
              throw Error("Teeth still exposed on closure");
            snap("meow-closing");
          }
          if (i===19) {
            const travel = height().distanceTo(closed);
            if (!(travel>.018 && travel<.036)) throw Error("Chin displacement "+travel);
            snap("meow");
          }
        }
        if(height().distanceTo(closed)>.0001) throw Error("Jaw did not return");
        pose(id,0,{blink:1},150);
        const shut = lids.map(b=>b.quaternion.clone());
        snap("blink");
        pose(id,0,{blink:.42},151);
        lids.forEach((b,i)=>{
          if (b.quaternion.angleTo(shut[i])<.008) throw Error("Stationary "+b.name);
        });
        return shots;
      },id);
      for (const [name,jpg] of Object.entries(captures))
        await writeFile(out+"/"+(id?id+"-":"")+name+".jpg",Buffer.from(jpg,"base64"));
    }
    assert.deepEqual(errors,[]);
  } else if (process.env.POSTURE) {
    for (let id=0;id<(process.env.QUICK ? 1 : 4);id++) {
      if(process.env.BAKE_SIT) {
        if(process.env.STRAYS_ONLY && !id)continue;
        const samples=await page.evaluate(id=>{
          const body=[rigs.hero,...rigs.others][id].root.getObjectsByProperty("isMesh",true).find(o=>o.name.startsWith("Body"));
          for(let k=0;k<180;k++) pose(id,0,{sit:1},k);
          const v=new rigs.T.Vector3(),a=new Float32Array(body.geometry.attributes.position.count*3);
          for(let i=0;i<a.length/3;i++) body.getVertexPosition(i,v).toArray(a,i*3);
          const sit=Array.from(a);
          [rigs.hero,...rigs.others][id].root.userData.curlUp=true;
          for(let k=0;k<180;k++)pose(id,0,{},180+k);
          for(let i=0;i<a.length/3;i++) body.getVertexPosition(i,v).toArray(a,i*3);
          return {sit,loaf:Array.from(a),stanceWidth:[rigs.hero,...rigs.others][id].profile?.stanceWidth ?? .059};
        },id);
        await writeFile(out+'/'+id+'.json',JSON.stringify({stanceWidth:samples.stanceWidth}));
        await writeFile(out+'/'+id+'.bin',Buffer.from(new Float32Array(samples.sit).buffer));
        await writeFile(out+'/'+id+'-loaf.bin',Buffer.from(new Float32Array(samples.loaf).buffer));
        continue;
      }
      const result=await page.evaluate(id=>{
        const {T,hero,others,canvas}=rigs;
        const actor=[hero,...others][id].root;
        const scale=[1,1.04,1.06,.67][id];
        frame(id,0,.5,-1,.5);
        actor.parent.background.set(0xfffcf5);
        const local=(x,y,z)=>new T.Vector3(x,y,z).multiplyScalar(scale)
          .applyAxisAngle(new T.Vector3(0,1,0),actor.rotation.y).add(actor.position);
        const body=actor.getObjectsByProperty('isMesh',true).find(o=>o.name.startsWith('Body'));
        const p=body.geometry.attributes.position;
        {
          if (body.skeleton.bones.length!==44) throw Error("Incomplete rig "+id);
          // Each body has no UV seams. Every edge must have two
          // oppositely wound faces, including across the mirrored midline.
          const index = body.geometry.index.array;
          const edges = new Map();
          for (let i = 0; i < index.length; i += 3) {
            for (let j = 0; j < 3; j++) {
              const a = index[i + j], b = index[i + (j + 1) % 3];
              const key = Math.min(a,b) * p.count + Math.max(a,b);
              const sign = a < b ? 1 : -1;
              if (a === b || (edges.has(key) && edges.get(key) !== -sign))
                throw Error("Invalid body edge " + key);
              edges.set(key, edges.has(key) ? 0 : sign);
            }
          }
          if (edges.size * 2 !== index.length || p.count - edges.size + index.length / 3 !== 2)
            throw Error("Open or disconnected body surface");
        }
        studioFloor.visible=false;
        const dorsal=[];
        for(let j=0;j<p.count;j++)
          if(p.getY(j)>.46 && Math.abs(p.getX(j))<.055 && Math.abs(p.getZ(j))<.26) dorsal.push(j);
        const v=new T.Vector3(),frames={};
        let worst=0;
        for(let k=-90;k<135;k++){
          pose(id,k<0?0:1.05,{},k+90);
          if(k<0||k%3)continue;
          const top=Array(17).fill(0);
          for(const j of dorsal){
            body.getVertexPosition(j,v);
            const bin=Math.floor((v.z+.155)/.02);
            if(bin>=0&&bin<top.length)top[bin]=Math.max(top[bin],v.y);
          }
          for(let j=1;j<top.length-1;j++)
            if(top[j-1]*top[j]*top[j+1])worst=Math.max(worst,Math.abs(2*top[j]-top[j-1]-top[j+1]));
        }
        const clearance={},sitOffset=new T.Vector3();
        const profile={},projection={};
        for(const state of ['stand','sit','loaf']){
          actor.userData.curlUp=state==='loaf';
          for(let k=0;k<162;k++)pose(id,0,{sit:state==='sit'?Math.min(1,k/45):0},k+270);
          const floor={belly:1,tail:1,fore:1,hind:1,foreL:1,foreR:1,hindL:1,hindR:1};
          const offsets=body.geometry.attributes["_"+state+"offset"];
          // Sample the seated throat from brisket to chin in pose space.
          // A projecting collar reverses the front contour in this band.
          const throat = new Array(6).fill(-Infinity);
          for(let j=0;j<p.count;j++){
            body.getVertexPosition(j,v);
            if(offsets)v.addScaledVector(sitOffset.fromBufferAttribute(offsets,j),.1);
            if(state==="sit" && Math.abs(v.x)<.014 && p.getY(j)>.23){
              const band=Math.floor((v.y-.375)/.015);
              if(band>=0 && band<throat.length) throat[band]=Math.max(throat[band],-v.z);
            }
            if(p.getY(j)<.055 && Math.abs(p.getX(j))>.03){
              const paw=(p.getZ(j)<0?"fore":"hind")+(p.getX(j)>0?"L":"R");
              floor[paw]=Math.min(floor[paw],v.y);
            }
            const part=p.getZ(j)>.37?'tail':p.getY(j)>.2?'belly':p.getZ(j)<0?'fore':'hind';
            floor[part]=Math.min(floor[part],v.y);
          }
          clearance[state]=floor;
          const skull=actor.getObjectByName("Skull");
          const centerHead=actor.worldToLocal(skull.getWorldPosition(new T.Vector3()));
          if(state==='sit'){
            if(throat.some((z,i)=>!Number.isFinite(z) || (i && z<throat[i-1]-.002)))
              throw Error("Seated throat contour: "+id+" "+throat.join(","));
            const at=name=>actor.worldToLocal(actor.getObjectByName(name).getWorldPosition(new T.Vector3()));
            for(const side of ['L','R']){
              const [arm,elbow,wrist]=['Humerus','Radius','Carpus'].map(n=>at(n+side));
              if(arm.z-centerHead.z<.09 || elbow.z-wrist.z<.025)
                throw Error("Seated arm/head and elbow/wrist offsets: "+[id,arm.z-centerHead.z,elbow.z-wrist.z]);
              if(Math.abs(arm.distanceTo(elbow)-.1232)>.002 || Math.abs(elbow.distanceTo(wrist)-.1482)>.002)
                throw Error("Seated forelimb stretched: "+id);
            }
          }
          {
            // Orthographic underside and joint overlay use the live skeleton.
            const at=name=>actor.worldToLocal(actor.getObjectByName(name).getWorldPosition(new T.Vector3()));
            const chains=[];
            for(const side of ['L','R']){
              for(const names of [['Humerus','Radius','Carpus','Forepaw'],['Femur','Tibia','Hock','Hindpaw']]){
                const points=names.map(n=>at(n+side));
                const lengths=points.slice(1).map((v,i)=>v.distanceTo(points[i]));
                const expected=names[0]==='Femur'?[.166,.1814,.13]:[.1232,.1482,.058];
                if(lengths.some((l,i)=>Math.abs(l-expected[i])>.003))
                  throw Error(state+' '+names[0]+side+' lengths '+lengths);
                chains.push(points);
              }
            }
            for(const bottom of [true,false]){
              const view=new T.OrthographicCamera(-.614*scale,.614*scale,.384*scale,-.384*scale,.01,8);
              const target=local(0,bottom?.18:state==='sit'?.337:.26,0);
              view.position.copy(local(bottom?0:-3,bottom?-3:target.y+.35,bottom?0:-1.5));
              if(bottom)view.up.set(0,0,-1).applyAxisAngle(new T.Vector3(0,1,0),actor.rotation.y);
              view.lookAt(target);
              canvas.render(actor.parent,view);
              const sheet=document.createElement('canvas');
              const {width,height}=canvas.domElement;
              Object.assign(sheet,{width,height});
              const ctx=sheet.getContext('2d');
              ctx.drawImage(canvas.domElement,0,0);
              if(bottom)frames[state+"Bottom"]=sheet.toDataURL("image/jpeg",.97).split(",")[1];
              chains.forEach((chain,j)=>{
                const color=['#065f60','#ac461e','#05999c','#e67612'][j];
                const xy=chain.map(p=>{
                  const v=actor.localToWorld(p.clone()).project(view);
                  return [(1+v.x)*width/2,(1-v.y)*height/2];
                });
                for(const border of [true,false]){
                  ctx.strokeStyle=border?'white':color;
                  ctx.lineWidth=border?7:4;
                  ctx.beginPath();
                  xy.forEach(([x,y])=>ctx.lineTo(x,y));
                  ctx.stroke();
                }
                for(const [x,y] of xy){
                  ctx.beginPath();ctx.arc(x,y,6,0,Math.PI*2);
                  ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=2;ctx.stroke();
                }
              });
              frames[state+(bottom?'Pads':'Bones')]=sheet.toDataURL("image/jpeg",.97).split(",")[1];
            }
          }
          const faceCam=new T.OrthographicCamera(-.355,.355,.222,-.222,.01,8);
          faceCam.zoom=1/scale;
          faceCam.updateProjectionMatrix();
          const centerFace=actor.localToWorld(centerHead.clone().add(new T.Vector3(0,-.026,-.046)));
          faceCam.position.set(3,0,0).applyAxisAngle(new T.Vector3(0,1,0),actor.rotation.y).add(centerFace);
          faceCam.lookAt(centerFace);
          canvas.render(actor.parent,faceCam);
          frames[state+"Face"]=canvas.domElement.toDataURL("image/jpeg",.98).split(",")[1];
          const nose=actor.getObjectsByProperty("isMesh",true).find(o=>o.name.startsWith("Nasal"));
          const eye=actor.getObjectsByProperty("isMesh",true).find(o=>o.name.startsWith("EyeL"));
          // A rotated asymmetric mesh changes the center of its axis-aligned
          // bounds. Use the same skinned vertices for the rigid distance,
          // retaining the silhouette bounds for the forward projection.
          const landmark = mesh => {
            const box=new T.Box3(), center=new T.Vector3();
            for(let i=0;i<mesh.geometry.attributes.position.count;i++){
              mesh.getVertexPosition(i,v);
              box.expandByPoint(actor.worldToLocal(mesh.localToWorld(v)));
              center.add(v);
            }
            return {center:center.divideScalar(mesh.geometry.attributes.position.count),
              bounds:box.getCenter(new T.Vector3())};
          };
          const nasal=landmark(nose),orbital=landmark(eye);
          const offset=nasal.bounds.sub(orbital.bounds);
          profile[state]=nasal.center.distanceTo(orbital.center);
          // Side-view projection excludes the lateral separation of the eyes.
          projection[state]=-offset.z;
          if(state==='stand'){
            for(const [key,a] of [['opposite',-Math.PI/2],['turned',.84],['front',0]]){
              pose(id,0,{ears:.32},432);
              faceCam.position.set(0,0,-3).applyAxisAngle(new T.Vector3(0,1,0),actor.rotation.y-a).add(centerFace);
              faceCam.lookAt(centerFace);
              canvas.render(actor.parent,faceCam);
              frames[key]=canvas.domElement.toDataURL('image/jpeg',.98).split(',')[1];
            }
            pose(id,0,{},431);
          }
          for(const [i,angle] of [Math.PI/2,.69,0,-Math.PI/2,Math.PI,-1.04,1.04].entries()){
            const cam=new T.OrthographicCamera(-.72,.72,.45,-.45,.01,8);
            cam.zoom=(state==="stand"?.74:1)/scale;
            cam.updateProjectionMatrix();
            const center=local(0,state==='sit'?.407:state==='stand'?.485:.285,state==='stand'?.055:-.026);
            cam.position.set(0,i===0||i===3?0:i>4?.87:.62,-3).applyAxisAngle(new T.Vector3(0,1,0),actor.rotation.y-angle).add(center);
            cam.lookAt(center);
            canvas.render(actor.parent,cam);
            frames[state+i]=canvas.domElement.toDataURL('image/jpeg',.96).split(',')[1];
            if(i===6&&state==='sit'){
              for(let k=0;k<150;k++)pose(id,0,{sit:1,tailSide:-1},470+k);
              const target=local(0,.341,-.007);
              cam.zoom=1.048/scale;
              cam.updateProjectionMatrix();
              cam.position.set(0,.89,-3).applyAxisAngle(new T.Vector3(0,1,0),actor.rotation.y+1.06).add(target);
              cam.lookAt(target);
              canvas.render(actor.parent,cam);
              frames.bench=canvas.domElement.toDataURL('image/jpeg',.98).split(',')[1];
            }
          }
        }
        return {frames,worst,clearance,profile,projection};
      },id);
      console.log('nose to eye',id,result.profile,'forward',result.projection);
      // Bound the silhouette itself, even when all poses drift together.
      for (const [pose,depth] of Object.entries(result.projection))
        assert.ok(depth > .024 && depth < .051, "Nose projection: "+id+" "+pose);
      for (const state of ["sit","loaf"]) {
        assert.ok(Math.abs(result.profile[state]/result.profile.stand-1)<.0001,
          "Muzzle drift from standing pose: "+id+" "+state);
      }
      console.log('dorsal curvature',id,result.worst,result.clearance);
      for(const [key,jpg] of Object.entries(result.frames))
        await writeFile(out+'/'+id+'-'+key+'.jpg',Buffer.from(jpg,'base64'));
      assert.ok(result.worst < .009, 'Abrupt change in spinal contour');
      assert.ok(result.clearance.sit.tail < .012, "Tail hovering above ground");
      for(const floor of Object.values(result.clearance)) {
        assert.ok(Math.min(...Object.values(floor)) >= -.001, 'Body below floor');
        for (const paw of ['foreL','foreR','hindL','hindR'])
          assert.ok(floor[paw]<.01, 'Missing floor contact '+paw);
        assert.ok(floor.fore < .01 && floor.hind < .01, 'Floating paws');
      }
    }
    assert.deepEqual(errors,[]);
  } else if (process.env.TAIL_REVIEW) {
    for (let id=0;id<4;id++) {
      const samples = await page.evaluate(async id => {
        const {T,hero,others,canvas} = rigs;
        const actor=[hero,...others][id].root;
        frame(id,0,.5,-1,.5);
        actor.parent.background.set(0xfffcf5);
        const scale=[1,1.04,1.06,.67][id];
        const local=(x,y,z)=>new T.Vector3(x,y,z).multiplyScalar(scale)
          .applyAxisAngle(new T.Vector3(0,1,0),actor.rotation.y).add(actor.position);
        const cameras=[false,true].map(rear=>{
          const cam=new T.OrthographicCamera(-.95*scale,.95*scale,.594*scale,-.594*scale,.01,12);
          cam.position.copy(rear?local(0,.72,3):local(3,.525,.20));
          cam.lookAt(local(0,.525,.20));
          return cam;
        });
        const chain=Array.from({length:14},(_,i)=>actor.getObjectByName('Tail'+String(i).padStart(2,'0')));
        const stats={min:1,maxStep:0,frames:[]};
        let prev=null;
        for(let k=-90;k<270;k++) {
          const speed=k<0?0:k<153?1.05:k<213?1.05*(213-k)/60:0;
          pose(id,speed,{turn:.47*Math.sin(Math.PI*Math.max(0,Math.min(1,(k-61)/75)))},k+90);
          const points=chain.map(b=>actor.worldToLocal(b.getWorldPosition(new T.Vector3())));
          if(k<0) continue;
          for(let i=1;i<points.length;i++) {
            if(Math.abs(points[i].distanceTo(points[i-1])-.049)>.0001) throw Error('Tail length changed');
            stats.min=Math.min(stats.min,points[i].y);
            if(prev) stats.maxStep=Math.max(stats.maxStep,points[i].distanceTo(prev[i]));
          }
          prev=points;
          if(k%3===0) {
            const rear=k>=135;
            canvas.render(actor.parent,cameras[+rear]);
            stats.frames.push(canvas.domElement.toDataURL('image/jpeg',.94).split(',')[1]);
          }
        }
        for (const [label,m] of Object.entries({wall:{tailLift:true},sit:{sit:1},rest:{},run:{}})) {
          actor.userData.curlUp = label === "rest";
          for (let k=0;k<135;k++) pose(id,label==="run"?4:0,m,360+k);
          const joints = chain.map(b=>actor.worldToLocal(b.getWorldPosition(new T.Vector3())));
          if (label==="sit") {
            const at=name=>actor.worldToLocal(actor.getObjectByName(name).getWorldPosition(new T.Vector3()));
            for(const side of ["L","R"]) {
              const [hip,knee,hock,paw]=["Femur","Tibia","Hock","Hindpaw"].map(name=>at(name+side));
              if(Math.abs(hip.distanceTo(knee)-.166)>.003 || Math.abs(knee.distanceTo(hock)-.1814)>.003 ||
                 Math.abs(hock.distanceTo(paw)-.13)>.001 || hock.z<paw.z || hock.z<knee.z)
                throw Error("Invalid seated leg chain");
              if(joints.slice(7).some(p=>p.distanceTo(paw)<.077)) throw Error("Tail inside hind paw");
            }
          }
          const lowest = Math.min(...joints.map(p=>p.y));
          const extent = Math.max(...joints.map(p=>p.z));
          stats[label]=[lowest,extent];
          canvas.render(actor.parent,cameras[0]);
          stats.frames.push(canvas.domElement.toDataURL("image/jpeg",.94).split(",")[1]);
        }
        actor.userData.curlUp = false;
        return stats;
      },id);
      console.log('tail',id,samples.min,samples.maxStep,samples.wall,samples.sit,samples.rest,samples.run);
      assert.ok(samples.min>.24 && samples.maxStep<.025, "Walk continuity");
      assert.ok(samples.wall[1]<.46 && samples.wall[0]>.3, "Folded tail clearance");
      // The tapered tip rests lower than the shaft. POSTURE checks the
      // actual skinned surface for both penetration and floating.
      assert.ok(samples.sit[0]>.023 && samples.sit[0]<.04, "Seated tail tip");
      // Sumi's tail shaft is 89.5% of the reference diameter. Check
      // centreline clearance here and the actual surface in POSTURE.
      assert.ok(samples.rest[0]>.04*(id===1 ? .895 : 1), "rest");
      assert.ok(samples.run[0]>.04, "run");
      for(const [i,jpg] of samples.frames.entries())
        await writeFile(out+'/tail'+id+'-'+String(i).padStart(2,'0')+'.jpg',Buffer.from(jpg,'base64'));
    }
    assert.deepEqual(errors,[]);
  } else if (process.env.TURNAROUND) {
    for (let id = 0; id < 4; id++) {
      const data = await page.evaluate(id => {
        const { T, hero, others, canvas } = rigs;
        const actor = [hero,...others][id].root;
        const scale = [1,1.04,1.04,.66][id];
        const eyes = actor.getObjectsByProperty("isMesh",true).filter(o=>/^Eye[LR]/.test(o.name));
        if (eyes.length !== 2) throw Error("Missing eye");
        const lids = actor.getObjectsByProperty("isMesh", true)
          .filter(o => /^(Upper|Lower)Fold/.test(o.name));
        if (lids.length !== 4) throw Error("Missing eyelid");
        for (const {geometry} of lids) {
          const {uv, position} = geometry.attributes;
          let rim=0, hairs=0;
          if (uv?.count !== position.count) throw Error("Missing eyelid mask");
          for (let j=0; j<uv.count; j++) {
            if (uv.getY(j)>.99) rim++;
            if (uv.getY(j)===0 && uv.getX(j)===.5) hairs++;
          }
          if (!rim || hairs<3) throw Error("Lost wet margin or guard hairs");
        }
        for (const eye of eyes) {
          const uv = eye.geometry.attributes.lens;
          const range = new T.Box2(), point = new T.Vector2();
          for (let j=0;j<uv.count;j++) range.expandByPoint(point.fromBufferAttribute(uv,j));
          if (range.min.x > -.99 || range.max.x < .99 || range.min.y > -.99 ||
              range.max.y < .99 || !uv.array.every(Number.isFinite)) throw Error("Incomplete iris UVs");
        }
        for (let k=0;k<110;k++) pose(id,0,{},k);
        // Compare skinned cornea centres and foot placement in actor space.
        const [left,right] = eyes.map(eye => {
          const bounds = new T.Box3(), v = new T.Vector3();
          for (let j=0;j<eye.geometry.attributes.position.count;j++) {
            eye.getVertexPosition(j,v);
            bounds.expandByPoint(actor.worldToLocal(eye.localToWorld(v)));
          }
          return bounds.getCenter(v);
        });
        if (Math.abs(left.y-right.y) > .001 || Math.abs(left.x+right.x) > .001)
          throw Error("Uneven neutral eyes on cat "+id);
        const paws = [hero,...others][id].feet.map(b=>actor.worldToLocal(b.getWorldPosition(new T.Vector3())));
        // The neutral forepaws move 8 mm inward per side at rest.
        // Mugi's bind skeleton moves both pairs 19 mm outward per side.
        for (const i of [0,1]) {
          const width = paws[i+2].x-paws[i].x;
          if (Math.abs(paws[i+2].x+paws[i].x)>.001 ||
              Math.abs(width - ([.168,.138][i]+(id === 2 ? .038 : 0)))>.001)
            throw Error("Unexpected stance "+id+" width "+width);
        }
        frame(id,0,.5,-1,.5);
        actor.parent.background.set(0xfffcf5);
        return [0,.78,Math.PI/2,2.37,Math.PI,0,.78,Math.PI/2,Math.PI,0].map((angle,i) => {
          const face = i >= 5 && i < 8;
          const cam = new T.OrthographicCamera(-.8,.8,.5,-.5,.01,8);
          cam.zoom=(face ? 2.48 : i===8 ? 2.36 : i===9 ? 1.7 : .95)/scale;
          cam.updateProjectionMatrix();
          const center = new T.Vector3(0,face ? .556 : i===8 ? .347 : i===9 ? .251 : .46,face ? -.426 : .13)
            .multiplyScalar(scale).applyAxisAngle(new T.Vector3(0,1,0),actor.rotation.y).add(actor.position);
          cam.position.set(0,0,-3).applyAxisAngle(new T.Vector3(0,1,0),actor.rotation.y-angle).add(center);
          cam.lookAt(center);
          canvas.render(actor.parent,cam);
          return canvas.domElement.toDataURL("image/jpeg",.98).split(",")[1];
        });
      },id);
      for(const [i,jpg] of data.entries())
        await writeFile(out+"/cat"+id+"-"+i+".jpg",Buffer.from(jpg,"base64"));
    }
    assert.deepEqual(errors,[]);
  } else if (process.env.WHISKERS) {
    for (let id = 0; id < 4; id++) {
      for (const sniff of [0,.028]) {
        const data = await page.evaluate(([id,sniff]) => {
          const { T,hero,others,canvas } = rigs;
          const actor = [hero,...others][id].root;
          const scale = [1,1.04,1.04,.66][id];
          for (let k=0;k<90;k++) pose(id,0,{sniff},k);
          frame(id,0,.5,-1,.5);
          return [0,.72,Math.PI/2].map(angle => {
            const cam = new T.OrthographicCamera(-.31,.31,.194,-.194,.01,8);
            cam.zoom=1/scale;
            cam.updateProjectionMatrix();
            const center = new T.Vector3(0,.50,-.435).multiplyScalar(scale)
              .applyAxisAngle(new T.Vector3(0,1,0),actor.rotation.y).add(actor.position);
            cam.position.set(0,0,-2).applyAxisAngle(new T.Vector3(0,1,0),actor.rotation.y-angle).add(center);
            cam.lookAt(center);
            canvas.render(actor.parent,cam);
            return canvas.domElement.toDataURL("image/jpeg",.98).split(",")[1];
          });
        }, [id,sniff]);
        for (const [i,jpg] of data.entries())
          await writeFile(out + "/" + (sniff ? "sniff" : "rest") + id + "-" + i + ".jpg",Buffer.from(jpg,"base64"));
      }
    }
    assert.deepEqual(errors, []);
  } else if (process.env.PROFILE_VIEW) {
    for (const id of [0, 1, 2, 3]) {
      const steps = process.env.PROFILE_ALL ? 120 : (id === 0 || process.env.PROFILE_DETAIL === "rear" ? 54 : 12);
      for (let step = 0; step < steps; step++) {
        const jpg = await page.evaluate(([i,k,speed,detail,water]) => profileFrame(i,k,speed,detail,water),
          [id,step,Number(process.env.PROFILE_SPEED),process.env.PROFILE_DETAIL,process.env.PROFILE_WET ? 1 : 0]);
        await writeFile(out + "/side" + id + "-" + String(step).padStart(2,"0") + ".jpg",
          Buffer.from(jpg, "base64"));
      }
    }
    const stats = await page.evaluate(() => [rigs.hero, ...rigs.others].map((cat,id) => {
      const meshes = cat.root.getObjectsByProperty("isMesh", true);
      const uniforms = (mesh) => {
        const shader = { uniforms: {}, vertexShader: "", fragmentShader: "" };
        mesh.material.onBeforeCompile(shader);
        return shader.uniforms;
      };
      const coat = uniforms(meshes.find(o => o.geometry.attributes.fibre));
      const skin = uniforms(meshes.find(o => o.name.startsWith("Body")));
      if (skin.thighL !== coat.thighL || skin.thighR !== coat.thighR ||
          skin.bladeL !== coat.bladeL || skin.bladeR !== coat.bladeR)
        throw Error("Skin and coat must deform together");
      let left = 0, right = 0, peak = 0, slip = 0, leadL = 0, leadR = 0;
      for (let k = 0; k < 180; k++) {
        pose(id, k < 90 ? 1.05 : k < 120 ? 4 : 0, {}, k);
        const a = skin.bladeL.value, b = skin.bladeR.value;
        if (k < 90) {
          leadL = Math.max(leadL, a.z - b.z);
          leadR = Math.max(leadR, b.z - a.z);
        }
        slip = Math.max(slip, Math.abs(a.x-a.w), Math.abs(b.x-b.w));
        const diff = coat.thighL.value.x - coat.thighR.value.x;
        left = Math.max(left, diff);
        right = Math.max(right, -diff);
        peak = Math.max(peak, coat.drift.value.z);
      }
      if (!(leadL > .2 && leadR > .2 && slip > .004 && slip < .06))
        throw Error("Unexpected shoulder motion: " + [id,leadL,leadR,slip]);
      for (const blade of [skin.bladeL,skin.bladeR])
        if (!(blade.value.length() < .002)) throw Error("Shoulder did not settle");
      return [left,right,peak,Math.abs(coat.drift.value.z)];
    }));
    console.log("L/R activation, peak and settled coat drift", stats);
    for (const [left,right,peak,settled] of stats) {
      assert.ok(left > .25 && right > .25);
      assert.ok(peak > .1 && peak < .4 && settled < .005);
    }
    assert.deepEqual(errors, []);
  } else if (process.env.PORTRAITS) {
    await page.evaluate(() => {
      for (let k = 0; k < 73; k++) person(k / 90, [0, 0, 12]);
    });
    const count = process.env.TOUCH_COATS ? 7 : 9;
    for (const [i, height] of [
      1.78, 1.64, 1.71, 1.62, 1.81, 1.72, 1.56, 1.76, 1.66,
    ]
      .slice(0, count)
      .entries()) {
      const h = (height / 1.75) * (i === 0 ? 1.55 : 1.593);
      for (const [view, angle] of [
        ["front", 0],
        ["side", 1.13],
        ["rear", 2.71],
      ]) {
        await capture(
          view + i,
          4 + i,
          0.66 * Math.sin(angle),
          h + 0.012,
          0.66 * Math.cos(angle),
          h,
        );
      }
    }
    if (process.env.HAIR_REVIEW) {
      await page.evaluate(() => { window.originalLight = true; });
      for (const light of ["off", "night", "day"]) {
        await page.evaluate((mode) => { window.hairLight = mode; }, light);
        await capture(light + "-ends", 5, 0.33, 1.38, -0.28, 1.4);
        await capture(light + "-part", 5, 0.09, 1.58, 0.42, 1.55);
      }
      await page.evaluate(() => { window.hairLight = null; });
    }
    await capture("shoulders", 5, -0.32, 1.56, -0.83, 1.35);
    await capture("shoes", 5, 0.38, 0.21, 0.69, 0.102);
    await capture("hands", 5, 0.63, 0.98, 0.61, 0.91);
    await capture("counter", 6, -0.46, 1.1, 1.63, 1.14);
    await page.evaluate(() => {
      for (let k = 0; k < 32; k++) person(4.46 + k / 90, [0, 0, 12]);
    });
    await capture("idle", 5, 0.45, 1.34, 1.86, 1.14);
    const response = await page.evaluate(() => {
      const root = humans[1],
        head = root.getObjectByName("HomeHead");
      const tassel = head.getObjectByName("ResidentLeft_Braid");
      const eye = head.getObjectByName("HomeEye1");
      const pivot = tassel.position.clone();
      const samples = [];
      for (let i = 0; i < 120; i++) {
        person(1 + i / 90, [6, 2.5, i < 60 ? -3 : -5]);
        samples.push([
          tassel.position.distanceTo(pivot),
          tassel.rotation.x,
          eye.rotation.y,
        ]);
      }
      const range = (i) =>
        Math.max(...samples.map((v) => v[i])) -
        Math.min(...samples.map((v) => v[i]));
      return [Math.max(...samples.map((v) => v[0])), range(1), range(2)];
    });
    console.log("fixed pivot, tassel and gaze range", response);
    assert.equal(response[0], 0);
    assert.ok(response[1] > 0.025 && response[2] > 0.02);
    for (const [action, delay, key] of [
      ["noise", 0.36, "WideEyes"],
      ["scratch", 1.1, "Concern"],
      ["friend", 1.1, "SoftEyes"],
    ]) {
      const value = await page.evaluate(
        ([action, delay, key]) => {
          const root = humans[1];
          const skin = root
            .getObjectsByProperty("isMesh", true)
            .find((o) => o.material.name.includes("skin"));
          const t = { noise: 2, scratch: 5, friend: 8 }[action];
          rigs.react(action, t);
          for (let n = 0; n < Math.round(delay * 90); n++) {
            rigs.animatePeople(
              new rigs.T.Vector3(6, 2.5, -4.5),
              t + n / 90,
              1 / 90,
              false,
              false,
              { friendly: true },
            );
          }
          return skin.morphTargetInfluences[skin.morphTargetDictionary[key]];
        },
        [action, delay, key],
      );
      console.log(action, key, value);
      assert.ok(value > 0.04);
      await page.evaluate(() => (window.followHead = true));
      await capture(action, 5, 0, 1.5, 0.64, 1.5);
    }
    assert.deepEqual(errors, []);
    await page.evaluate(() => {
      for (const root of humans) {
        for (const o of root.getObjectsByProperty("isMesh", true)) {
          if (o.morphTargetDictionary?.Blink !== undefined)
            o.morphTargetInfluences[o.morphTargetDictionary.Blink] = 1;
          if (o.morphTargetDictionary?.Smile !== undefined)
            o.morphTargetInfluences[o.morphTargetDictionary.Smile] = 0.8;
        }
      }
    });
    await capture("blink", 5, 0, 1.51, 0.48, 1.51);
    const portraits = await page.evaluate(() =>
      humans.map((root) => {
        const objects = root.getObjectsByProperty("isMesh", true);
        const skin = objects.find((o) => o.material.name.includes("skin"));
        return {
          name: root.userData.portrait,
          lash: objects.find((o) => o.name === "UpperLashes")?.geometry
            .attributes.position.count,
          skin: skin.geometry.uuid,
          expressions: Object.keys(skin.morphTargetDictionary),
          veil: objects.filter((o) => o.name === "FineHair" &&
            o.material.transparent && !o.material.depthWrite &&
            o.material.forceSinglePass && o.geometry.index.count > 0).length,
          hair: objects.filter(
            (o) =>
              o.material.name.startsWith("Locks") ||
              o.material.name === "short01",
          ).length,
          glasses: objects.some((o) => o.material.name === "Spectacles"),
          masks: objects
            .filter((o) => o.material.name.endsWith("Finish"))
            .map((o) => o.material.name),
          pendants: objects.filter((o) => /(Left|Right)_Braid/.test(o.name))
            .length,
        };
      }),
    );
    assert.equal(new Set(portraits.map((p) => p.name)).size, count);
    assert.equal(new Set(portraits.map((p) => p.skin)).size, count);
    for (const [i, p] of portraits.entries()) {
      assert.equal(p.hair, 1);
      assert.equal(p.veil, 1, p.name);
      assert.ok(p.lash > 100);
      assert.equal(p.glasses, i === 1);
      assert.deepEqual(p.masks, [p.name + "Finish"]);
      assert.equal(p.pendants, i === 2 ? 0 : 2);
      for (const key of [
        "Blink",
        "Smile",
        "Brow",
        "Speak",
        "WideEyes",
        "SoftEyes",
        "Concern",
        "Press",
      ])
        assert.ok(p.expressions.includes(key));
    }
    console.log(
      "portraits",
      portraits.map((p) => p.name),
    );
  } else {
    await page.evaluate(() => {
      for (let i = 0; i < 4; i++)
        for (let k = 0; k < 93; k++) pose(i, 0, {}, k);
    });
    if (process.env.COATS) {
      for (const i of [0, 1, 2, 3]) {
        const size = [1, 1.04, 1.04, 0.64][i];
        const h = [0.49, 0.512, 0.484, 0.303][i];
        await capture("face" + i, i, 0, h + 0.02, -1.17 * size, h);
        await capture("angle" + i, i, 0.38 * size, h + 0.04, -1.04 * size, h);
        await capture("flank" + i, i, 1.62, 0.63, -0.49, 0.34);
        await capture("back" + i, i, 0.54, 0.87, 1.51, 0.34);
        const coatStats = await page.evaluate((id) => {
          const cat = [rigs.hero, ...rigs.others][id];
          const meshes = cat.root.getObjectsByProperty("isMesh", true);
          const coat = meshes.find((o) => o.geometry.attributes.fibre);
          const folds = meshes.filter((o) => /^(Upper|Lower)Fold/.test(o.name));
          const close = coat.geometry.drawRange.count;
          frame(id, 0, 0.5, -12, 0.4);
          return [close, coat.geometry.drawRange.count, folds.length];
        }, i);
        assert.ok(coatStats[0] > coatStats[1] && coatStats[1] > 0);
        assert.equal(coatStats[2], 4);
        const closed = await page.evaluate((id) => {
          pose(id, 0, { blink: 1 }, 93);
          const cat = [rigs.hero, ...rigs.others][id];
          const glints = cat.root
            .getObjectsByProperty("isMesh", true)
            .filter((o) => o.name.startsWith("Glint"));
          return glints.length > 0 && glints.every((o) => !o.visible) &&
            cat.root.getObjectsByProperty("isMesh", true)
              .filter((o) => /^(Upper|Lower)Fold/.test(o.name))
              .every((o) => o.morphTargetInfluences[o.morphTargetDictionary.Shut] > 0.99);
        }, i);
        assert.ok(closed);
        await capture("closed" + i, i, 0, h + 0.02, -1.17 * size, h);
        await page.evaluate((id) => pose(id, 0, {}, 94), i);
      }
    }
    await capture("portrait", 0, 0.22, 0.52, -1.056, 0.485);
    await capture("rear", 0, 0.42, 0.51, 1.54, 0.34);
    for (let i = 1; i < 4; i++)
      await capture("stray" + i, i, 0.66, 0.58, -1.53, 0.33);
    const feet = await page.evaluate(() => {
      const samples = [];
      for (let k = 0; k < 180; k++) samples.push(pose(0, 1.28, {}, 93 + k));
      return samples;
    });
    for (let j = 0; j < 4; j++) {
      const planted = feet
        .slice(91)
        .filter(
          (f, i) =>
            f[j][1] < 0.045 &&
            Math.abs(f[j][2] - feet[i + 90][j][2] - 1.28 / 90) < 0.002,
        );
      console.log("stance", j, planted.length);
      assert.ok(planted.length > 20);
    }
    await capture("gait", 0, 1.76, 0.35, -0.23, 0.34);
    await page.evaluate(() => {
      for (let k = 0; k < 18; k++)
        pose(0, 2, { air: (k + 1) / 90, vy: 4 - k * 0.16 }, 273 + k);
    });
    await capture("flight", 0, 1.96, 0.44, -0.22, 0.39);
    const opposition = await page.evaluate(() => {
      const root = rigs.hero.root.parent.getObjectByName("Walk");
      const z = (key) =>
        root
          .getObjectByName("Walk" + key)
          .getWorldPosition(new rigs.T.Vector3()).z;
      let opposed = 0,
        measured = 0;
      for (let k = 0; k < 90; k++) {
        person(k / 90, [0, 0, 9]);
        if (k < 20) continue;
        const legs = z("Foot1") - z("Foot-1");
        if (Math.abs(legs) < 0.24) continue;
        measured++;
        if (legs * (z("Elbow1") - z("Elbow-1")) < 0) opposed++;
      }
      return { opposed, measured };
    });
    console.log("arm and leg opposition", opposition);
    assert.ok(
      opposition.measured > 12 &&
        opposition.opposed >= opposition.measured * 0.8,
    );
    await capture("walk", 4, 1.29, 1.06, 2.99, 0.89);
    await capture("coat", 4, 0.36, 1.41, 1.44, 1.33);
    await capture("home", 5, 0.32, 1.33, 1.386, 1.29);
    await capture("cook", 6, -0.16, 1.386, 1.53, 1.28);
    await page.evaluate(() => {
      rigs.react("voice", 1);
      for (let k = 90; k < 163; k++) person(k / 90, [-0.95, 0, -1.2]);
    });
    await capture("greet", 6, 0.36, 0.813, 1.68, 1.19);
    if (process.env.MOVIE) {
      await mkdir(process.env.MOVIE, { recursive: true });
      await page.evaluate(() => {
        const { hero, react, sim, T } = rigs;
        sim.reset();
        const forward = new T.Vector3(0, 0, -1);
        window.heights = [];
        // Studio-only contact shadows and distance marks for foot-slip review.
        const studio = hero.root.parent;
        const mat = new T.MeshBasicMaterial({
          color: 0xb4c6de,
          transparent: true,
          opacity: 0.22,
        });
        const marks = Array.from({ length: 22 }, (_, i) => {
          const marker = new T.Mesh(new T.PlaneGeometry(0.1, 0.008), mat);
          marker.rotation.x = -Math.PI / 2;
          marker.position.set(0.35, 0.001, i * 0.25 - 2.75);
          studio.add(marker);
          return marker;
        });
        const c = document.createElement("canvas");
        c.width = c.height = 96;
        const ctx = c.getContext("2d"),
          gradient = ctx.createRadialGradient(48, 48, 1, 48, 48, 48);
        gradient.addColorStop(0, "#11111c");
        gradient.addColorStop(1, "#11111c00");
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 96, 96);
        const map = new T.CanvasTexture(c);
        const spots = Array.from({ length: 5 }, (_, i) => {
          const shadow = new T.Mesh(
            new T.PlaneGeometry(i ? 0.22 : 0.59, i ? 0.29 : 1.39),
            new T.MeshBasicMaterial({
              map,
              transparent: true,
              depthWrite: false,
            }),
          );
          shadow.rotation.x = -Math.PI / 2;
          studio.add(shadow);
          return shadow;
        });
        let distance = 0;
        hero.root.position.set(0, 0, 0);
        hero.root.rotation.set(0, 0, 0);
        for (let i = 0; i < 90; i++) pose(0, 1.28, {}, i);
        window.motion = (i) => {
          for (let j = 0; j < 3; j++) {
            const k = i * 3 + j,
              t = k / 90;
            if (i < 174) {
              // Run the game physics on an empty stretch of pavement.
              sim.p.z = 5;
              const pace =
                k < 123
                  ? 1.15
                  : k < 200
                    ? 2.28
                    : k < 283
                      ? 4.25
                      : k < 462
                        ? 2.1
                        : 0;
              sim.move(forward, pace, k === 328, 1 / 90);
              hero.root.position.y = sim.p.y - 0.006;
              distance += sim.motion.speed / 90;
              window.heights.push(hero.root.position.y);
              pose(0, sim.motion.speed, sim.motion, k + 90);
            } else {
              if (k === 702) react("voice", t);
              person(t, k >= 702 ? [-0.95, 0, -1.2] : [0, 0, 12]);
            }
          }
          marks.forEach((mark, k) => {
            mark.visible = i < 174;
            mark.position.z = k * 0.25 - 2.75 + (distance % 0.25);
          });
          spots.forEach((shadow, k) => {
            shadow.visible = i < 174;
            if (!shadow.visible) return;
            const point = k
              ? hero.feet[k - 1].getWorldPosition(new T.Vector3())
              : hero.root.position;
            shadow.position.set(point.x, 0.002, point.z);
            shadow.material.opacity = k
              ? 0.91 * Math.exp(-point.y * 16)
              : 0.48 * Math.exp(-point.y * 2.1);
          });
          if (i < 174) {
            const wide =
              rigs.T.MathUtils.smoothstep(i, 92, 108) *
              (1 - rigs.T.MathUtils.smoothstep(i, 143, 160));
            return frame(
              0,
              2.04 + wide * 1.23,
              0.53 - hero.root.position.y,
              -0.47,
              0.39 + 0.43 * wide - hero.root.position.y,
            );
          }
          if (i < 234) return frame(4, 2.49, 0.98, 2.12, 0.86);
          return frame(6, 0.36, 0.813, 1.68, 1.19);
        };
      });
      for (let i = 0; i < 294; i++) {
        const data = await page.evaluate((i) => motion(i), i);
        await writeFile(
          process.env.MOVIE + "/" + String(i).padStart(4, "0") + ".jpg",
          Buffer.from(data, "base64"),
        );
      }
      const heights = await page.evaluate(() => window.heights);
      assert.ok(Math.max(...heights) > 0.85 && Math.abs(heights.at(-1)) < 0.02);
      console.log("jump height", Math.max(...heights));
    }
    if (process.env.FACE_REVIEW) {
      const openings = {};
      for (const state of ["calm", "walk", "tired", "alert", "rain", "friend", "day", "night", "nap"]) {
        openings[state] = await page.evaluate((s) => {
          const cat = rigs.hero;
          const folds = cat.root.getObjectsByProperty("isMesh", true)
            .filter((o) => /^(Upper|Lower)Fold/.test(o.name));
          if (folds.length !== 4) throw Error("Missing lid");
          cat.root.parent.userData.catLight = s === "day" ? 1 : s === "night" ? 0 : 0.6;
          for (let i = 0; i < 132; i++) {
            cat.animate((i - 40) / 90, s === "walk" ? 1 : 0, s === "nap",
              s === "rain" ? 1 : 0, false, s === "tired", false,
              { air: s === "alert" ? 0.13 : 0, vy: 0, sneak: false,
                blink: s === "friend" ? 0.53 : 0, gaze: 0, turn: 0 }, 1 / 90);
          }
          return folds.map((o) => {
            const a = o.morphTargetInfluences, k = o.morphTargetDictionary;
            return 1 - a[k.Shut] - 0.64*a[k.Squint] - 0.28*a[k.Relax];
          });
        }, state);
        const h = state === "nap" ? 0.229 : state === "tired" ? 0.46 : 0.49;
        await capture(state, 0, 0, h + (state === "nap" ? -0.17 : 0.02), -1.17, h);
      }
      console.log("openings", openings);
      for (let i = 0; i < 4; i++) {
        assert.ok(openings.calm[i] > 0.69 && openings.calm[i] < 0.81);
        assert.ok(openings.walk[i] > openings.calm[i]);
        assert.ok(openings.tired[i] < 0.55 && openings.rain[i] < openings.calm[i]);
        assert.ok(openings.alert[i] > 0.94);
        assert.ok(openings.friend[i] < 0.4 && openings.nap[i] < 0.01);
      }
    }
    if (process.env.FACE_CLIP) {
      await mkdir(out + "/clip", { recursive: true });
      await page.evaluate(() => {
        rigs.hero.root.parent.userData.catLight = 0.6;
        for (let k = 0; k < 120; k++) pose(0, 0, {}, k);
      });
      for (let i = 0; i < 210; i++) {
        const jpg = await page.evaluate((index) => {
          for (let k = 0; k < 3; k++) {
            const tick = index * 3 + k, t = tick / 90;
            const blink = Math.sin(Math.PI * Math.max(0, Math.min(1, (t - 4.15) / 1.07))) ** 2;
            const interest = t > 1.85 && t < 3.36;
            pose(0, 0, { blink, gaze: interest ? 0.36 : 0, sniff: interest ? 0.017 : 0 }, tick);
          }
          return frame(0, 0, 0.51, -1.17, 0.49);
        }, i);
        await writeFile(out + "/clip/" + String(i).padStart(3, "0") + ".jpg",
          Buffer.from(jpg, "base64"));
      }
    }
    assert.deepEqual(errors, []);
  }
} finally {
  await browser.close();
}
