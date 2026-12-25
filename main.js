import { pawprints } from "./street/pawprints.js";
import { catSenses, chime } from "./senses.js";
import { crowdDetail } from "./street/crowd-detail.js";
import { followCamera } from "./framing.js";
import { airTime } from "./street/wind.js";
import { localSupports } from "./footing.js";
import { lastMorning, endings } from "./endings.js";
import { finished } from "./notebook.js";
import { detours, stops, skyStage, wasFound } from "./detours.js";
import { hideaways } from "./hideaway.js";
import { notebook, bells } from "./notebook.js";
import { visits, recognition, catWelcome } from "./reunion.js";
import { life, stepLife, bond, meal } from "./life.js";
import { dishes, showLife } from "./care.js";
import { meadowView } from "./journey/first-light.js";
import { apartmentEscape } from "./apartment/escape.js";
import { fishRun } from "./street/fish-run.js";
import { delivery } from "./street/delivery.js";
import { catGap } from "./strays/spacing.js";
import { atmosphere } from "./journey/atmosphere.js";
import { routeAssets, releaseMap } from "./streaming.js";
import { loadLane, sheltered } from "./street/underpass.js";
import { underAwning } from "./street/rain-search.js";
import { deckHeight, fireEscape, treadHeight } from "./street/roof-run.js";
import roofs from "./street/roofs.json";
import { loadSkyline, shift, roofIndex } from "./street/skyline.js";
import { loadHousing, setPorchView } from "./street/housing.js";
import { evening } from "./journey/night.js";
import {
  court,
  extension,
  homeRoute,
  stairs,
  onSteps,
} from "./street/housing-layout.js";
import { hinterland, travelGoal, lastStage } from "./outskirts.js";
import { chapter } from "./chapter.js";
import { controls, mobile } from "./touch.js";
import * as T from "three";
import {
  updateRoad,
  setMarket,
  setHousing,
  room,
  scene,
  V,
  solids,
  fans,
  group,
} from "./world.js";
import { setup } from "./physics.js";
import {
  cook,
  resident,
  animatePeople,
  clearSight,
  react,
  resetReactions,
} from "./people.js";
import { coats } from "./coat.js";
import { neighborhood } from "./strays/alley.js";
import { region, landscape } from "./music/landscape.js";
import { busker } from "./music/busker.js";
import { vocalize } from "./strays/voice.js";
const $ = (s) => document.querySelector(s);
import { phoneCadence, resolution } from "./resolution.js";
const pixels = resolution(mobile);
const due = mobile && phoneCadence();
// With HDR the final pass is a full-screen quad. MSAA belongs on the
// scene target, not on both the target and the default framebuffer.
const canvas = new T.WebGLRenderer({ antialias: false });
canvas.shadowMap.enabled = true;
canvas.shadowMap.type = T.PCFSoftShadowMap;
document.body.prepend(canvas.domElement);
const camera = new T.PerspectiveCamera(65, 1, 0.025, 95);
const framing = followCamera(camera);
function resize() {
  if (!innerWidth || !innerHeight) return;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  const ratio = pixels.ratio(innerWidth, innerHeight, devicePixelRatio);
  if (
    canvas.domElement.width !== Math.floor(innerWidth * ratio) ||
    canvas.domElement.height !== Math.floor(innerHeight * ratio)
  )
    canvas.setDrawingBufferSize(innerWidth, innerHeight, ratio);
  pixels.reset();
}
resize();
onresize = resize;
let lost = false;
canvas.domElement.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  lost = true;
  if (!$("#story").disabled) {
    clearInputs();
    story.saveLife();
  }
  $("#notice").textContent = "描画を再開しています…";
});
canvas.domElement.addEventListener("webglcontextrestored", () =>
  location.reload(),
);
import coffeeURL from "./street/maps/coffee.jpg";
import { contactBatch, receivers } from "./street/receivers.js";
import { alleyCamera } from "./street/lighting.js";
import { surfaceFinish } from "./street/surfaces.js";
import { scenery } from "./street/details.js";
let details;
const senses = catSenses($);
const renderView = alleyCamera(canvas, senses);
let trailTarget;
import { createHero } from "./hero.js";
const [hero, streetCats] = await Promise.all([createHero(), neighborhood()]);
const others = streetCats.cats;
import { shareRestData } from "./static-buffers.js";
shareRestData([hero.root, ...others.map(cat=>cat.root)]);
const playerTarget = [hero.root], guideTarget = [others[0].root];
const alleyTargets = others.map((cat) => cat.root);
const selectCrowd = crowdDetail([...cook.parent.children, ...others.map(c=>c.root)]);
const story = chapter($, streetCats, cook, resident, say);
const flat = apartmentEscape(
  scene,
  solids,
  story,
  hero,
  resident,
  say,
  tone,
  react,
);
const errand = fishRun(
  scene,
  solids,
  story,
  streetCats,
  hero,
  cook,
  react,
  say,
  tone,
);
const touch = controls(
  $,
  (code) => onkeydown({ code, preventDefault() {} }),
  (code) => keys.delete(code),
  unlockAudio,
);
function clearInputs() {
  keys.clear();
  touch.clear();
  drag = false;
  jump = false;
}
function begin(mode, fresh = false) {
  story.begin(mode, fresh, stop);
  unlockAudio();
  document.body.classList.remove("lobby");
  clearInputs();
  first = false;
  zoom = 2.14;
  $("#view").classList.remove("active");
  can.position.z = 5.43;
  canSpeed = 0;
  nextSave = t + 5;
  exhausted = false;
  noticeEnd = callEnd = 0;
  $("#notice").textContent = "";
  onkeydown({ code: "KeyR" });
  prepareRoute(story.story ? story.stage : -1, performance.now(), sim.p.z);
  story.intro();
}
function leaveMeadowView() {
  document.body.classList.remove("sunrise", "settled");
  $("#recollection").textContent = "";
  $("#nap").textContent = "眠る";
}
function title() {
  senses.reset();
  leaveRoom();
  side.close();
  $("#wander").hidden = !finished();
  leaveMeadowView();
  menu.close();
  clearInputs();
  story.saveLife();
  story.begin("");
  $("#finale").hidden = true;
  $("#pickBell").hidden = true;
  document.body.classList.add("lobby");
}
$("#demo").onclick = () => begin("demo");
$("#story").onclick = () => begin("story");
$("#fresh").onclick = () => {
  if (confirm("旅の手帳を残し、進行と体調をリセットして第１章から始めますか？"))
    begin("story", true);
};
$("#backTitle").onclick = $("#return").onclick = title;
$("#retry").onclick = () => {
  menu.close();
  onkeydown({ code: "KeyR" });
};
$("#roam").onclick = () => {
  leaveMeadowView();
  curtain = 0;
  outer.dawnRun.release();
  Object.assign(sim.motion, {
    sit: 0,
    happy: 0,
    blink: 0,
    tilt: 0,
    tailSide: 0,
    gaze: undefined,
  });
  $("#finale").hidden = true;
  clearInputs();
};

const { cup, scars } = room;
const can = meshCan();
const alley = delivery(scene, solids);
let scentUntil = 0,
  replyAt = 0;
const inAlley = () => story.story && story.stage === 1;
function alleyAction() {
  if (!inAlley() || sim.motion.air || sim.motion.load || actionEnd > t)
    return "";
  const { x, y, z } = sim.p;
  if (
    story.errand === 2 &&
    !alley.paper.disabled &&
    y < 0.12 &&
    Math.abs(x + 1.48) < 0.56 &&
    Math.abs(z - 57.45) < 1.18
  )
    return "段ボールをひっかいて破る";
  if (story.errand === 4 && y > 1.19 && Math.hypot(x - 2.2, z - 52.56) < 1.13)
    return "赤いひもを引く";
  return "";
}
function alleyHint() {
  const { x, y } = sim.p;
  if (story.errand === 1)
    return mobile ? "「匂い」で足跡を探す" : "<kbd>F</kbd> 匂いをたどる";
  if (story.errand === 2) {
    if (alley.paper.disabled) return "左の隙間をくぐろう";
    if (x > 0.45)
      return mobile
        ? "木箱に向かって跳ぶ"
        : "前へ ＋ <kbd>Space</kbd> 木箱を跳び渡る";
    return "左の段ボールに爪あとがある";
  }
  if (story.errand === 3)
    return mobile ? "「鳴く」で返事をする" : "<kbd>Q</kbd> 子猫を呼ぶ";
  if (story.errand === 4)
    return y < 0.45 ? "右側の低い室外機に跳び乗ろう" : "ひもの近くへ跳び移ろう";
  return "";
}
// Full-width barriers also catch jumps and diagonal approaches. Keep them
// out of camera collision and remove them as soon as the objective clears.
function storyGate(z) {
  const gate = {
    x: 0,
    y: 3,
    z,
    w: 12,
    d: 0.1,
    h: 6,
    top: 6,
    disabled: true,
    cameraPass: true,
  };
  solids.push(gate);
  return gate;
}
const canGate = storyGate(court + 37.68);
const marketGate = storyGate(extension + 11.18);
function updateGates() {
  const locked = story.story && story.stage <= 1 && !story.rolled;
  const marketLocked =
    story.story &&
    (story.stage < 7 || (story.stage === 7 && errand.opening < 0.47));
  if (canGate.disabled === locked) streetSim.enable(canGate, locked);
  if (marketGate.disabled === marketLocked)
    streetSim.enable(marketGate, marketLocked);
}
function meshCan() {
  const g = group(.66, .073, 5.43);
  const map = new T.TextureLoader().load(coffeeURL);
  map.colorSpace = T.SRGBColorSpace;
  map.offset.x = .5;
  map.wrapS = T.RepeatWrapping;
  const paint = new T.MeshStandardMaterial({map, metalness:.29, roughness:.32});
  const rim = new T.MeshStandardMaterial({name:"Can aluminium",color:0xbec5ca,metalness:.81,roughness:.28});
  const hole = new T.MeshStandardMaterial({color:0x140e0d});
  function part(geo, material, x, y=0, z=0) {
    const m = new T.Mesh(geo,material);
    m.position.set(x,y,z);
    g.add(m);
    return m;
  }
  const wall = new T.CylinderGeometry(.073,.073,.183,40,8,true);
  const pos=wall.attributes.position;
  for(let i=0;i<pos.count;i++){
    const dent = Math.exp(-(((pos.getX(i)-.025)/.028)**2 + ((pos.getY(i)+.019)/.036)**2));
    pos.setZ(i,pos.getZ(i)*(1-.13*dent));
  }
  wall.computeVertexNormals();
  part(wall.rotateZ(-Math.PI/2),paint,0);
  for(const side of [-1,1]){
    const neck=new T.CylinderGeometry(.063,.073,.016,40).rotateZ(-side*Math.PI/2);
    part(neck,rim,side*.099);
    part(new T.TorusGeometry(.061,.003,6,40).rotateY(Math.PI/2),rim,side*.108);
  }
  part(new T.CircleGeometry(.019,24).rotateY(Math.PI/2),hole,.1075,-.022).scale.y=1.35;
  part(new T.TorusGeometry(.014,.004,6,20).rotateY(Math.PI/2),rim,.112,.011).scale.y=1.42;
  part(new T.CylinderGeometry(.006,.006,.011,12).rotateZ(Math.PI/2),rim,.11);
  return g;
}
const movingShadows = [];
function contactShadows() {
  const tex = document.createElement("canvas");
  tex.width = tex.height = 128;
  const c = tex.getContext("2d"),
    grad = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "#fff");
  grad.addColorStop(0.42, "#ffffffbb");
  grad.addColorStop(1, "#ffffff00");
  c.fillStyle = grad;
  c.fillRect(0, 0, 128, 128);
  const map = new T.CanvasTexture(tex);
  const plane = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  function shadow(x, z, w, d, opacity) {
    const obj = new T.Mesh(
      plane,
      new T.MeshBasicMaterial({
        color: 0x050517,
        map,
        transparent: true,
        opacity,
        depthWrite: false,
      }),
    );
    obj.position.set(x, 0.003, z);
    obj.scale.set(w, 1, d);
    scene.add(obj);
    return obj;
  }
  for (const s of solids) {
    if (
      s.y - s.h * 0.5 < 0.12 &&
      s.top > 0.2 &&
      s.w < 3 &&
      !s.demo &&
      !s.tread &&
      !s.dynamic &&
      s.z < 10
    )
      shadow(s.x, s.z, s.w + 0.93, s.d + 0.88, 0.86);
  }
  const batch = contactBatch(map);
  scene.add(batch.mesh);
  movingShadows.push(batch.mesh);
  const family = [hero, ...others];
  const offered = scene.getObjectByName("OfferedFish");
  return () => {
    for (const cat of family) batch.actor(cat);
    if (!away) {
      batch.prop(can, .31, .18, .073);
      batch.prop(cup, .205, .19, .067);
      batch.prop(errand.plate, .38, .36, .014);
      batch.prop(errand.fish, .39, .13, .039, errand.fish.rotation.y);
      if (offered) batch.prop(offered, .39, .13, .039, offered.rotation.y);
    }
    batch.fixtures(hero.root.position);
    batch.finish();
  };
}
const shade = contactShadows();
const streetTime = evening(scene, solids);
let curtain = 0;
let skyCycle,
  viewTime = 0,
  viewRange = 0,
  viewLift = 0;
const cameraBox = new T.Box3(),
  cameraHit = new V(),
  center = new V(),
  size = new V();
let streetSim,
  outerSim,
  outer,
  away = false;
// Only the animated body needs to enter the outdoor sun's shadow pass.
// Keep individual hairs and the apartment's baked furniture shadow out of it.
const sunCasters = [hero, others[0]]
  .map((cat) =>
    cat.root
      .getObjectsByProperty("isSkinnedMesh", true)
      .find((o) => o.name.startsWith("Body")),
  )
  .filter(Boolean);
let prepareRoute;
let streetReleased = false, streetPrints, rainPrints;
function switchMap(outside, keepNight = false) {
  streetPrints?.reset();
  rainPrints?.reset();
  const changed = outside !== away;
  senses.reset(keepNight);
  trailTarget = null;
  for (const body of sunCasters) body.castShadow = outside;
  leaveMeadowView();
  curtain = 0;
  away = outside;
  if (!away) streetReleased = false;

  sim = away ? outerSim : streetSim;
  const next = away ? outer.scene : scene;
  $("#retry").textContent = story.story ? "再開地点へ" : "出発地点へ";
  next.add(hero.root, others[0].root, ...movingShadows);
  if (changed) {
    const previous = outside ? scene : outer.scene;
    // Wait until the camera has left the old map, even on fast travel.
    setTimeout(() => {
      if (away === outside) {
        releaseMap(previous, next);
        streetReleased = outside;
      }
    }, 250);
  }
}
function useTrail(code) {
  const option = outer.action(sim.p, story.stage);
  if (!option) return;
  if (story.stage === 15 || story.stage === 16) {
    if (actionEnd > t || sim.motion.air || sim.motion.load) return;
    const summon = outer.search.phase === "listen";
    if (code !== "KeyE" && !(summon && code === "KeyQ")) return;
    if (summon && code !== "KeyQ") {
      callEnd = t + 0.58;
      catSound(510, 0.61);
    }
    sleep = jump = false;
    actionEnd =
      t + (outer.search.use(sim.p, { say, tone, call: catSound }) || 0);
    return;
  }
  if ([18, 21].includes(story.stage)) {
    if (code !== "KeyQ" && code !== "KeyE") return;
    if (code === "KeyE") {
      callEnd = t + 0.58;
      catSound(510, 0.61);
    }
    outer.dawnRun.call(story.stage);
    return;
  }
  if (code === "KeyQ" || (code === "KeyF" && ![19, 20].includes(story.stage)))
    return;
  if (story.stage === 13) {
    if (sim.motion.air) return;
    outer.crossing.pull();
    actionEnd = t + 1.72;
    sleep = false;
    tone(253, 0.36, 90, "triangle");
    return;
  }
  if (story.stage === 17) {
    actionEnd = t + 0.52;
    tone(884, 0.42, 1320);
  } else if (story.stage === 19 || story.stage === 20) {
    if (sim.motion.air || actionEnd > t) return;
    sleep = false;
    senses.start("KeyF");
    actionEnd = t + 0.54;
    if (story.stage === 20 && !outer.dawnRun.path) {
      outer.dawnRun.sniff(sim.p);
      life.memories[sim.p.x < 0 ? "駅/切符" : "駅/穂"] = true;
      say(
        sim.p.x < 0
          ? "切符の裏に、朝露で濡れた草の種。赤い道しるべの方だ。"
          : "柵の向こうから風が吹いた。赤い道しるべまで同じ穂が揺れている。",
        3,
      );
      return;
    }
  } else if (story.stage === 22) {
    if (sim.motion.air || curtain) return;
    catSound(54, 1.4);
    senses.reset();
    curtain = t;
    document.body.classList.add("sunrise");
    const morning = lastMorning(life.memories);
    outer.dawnRun.begin(sim.p, others[0].root.position, morning);
    $("#recollection").textContent = morning.arrival || "";
    sleep = jump = false;
    clearInputs();
    first = false;
    $("#view").classList.remove("active");
    return;
  }
  story.advance();
}
const railSound = new V();
let trainAudible = false;
const visitsThisRun = visits();
const greetings = new Map();
function greetCat(c, distance, available) {
  const name = c.profile.name;
  if ((available || distance > 3.7) && visitsThisRun.enter(name, distance, t, 2.35)) {
    const memory = recognition(life, name);
    if (memory && !curtain && !sleep && sim.motion.speed < 3.1) {
      greetings.set(name, {kind: memory.gesture, start: t});
      if (memory.gesture === "purr") catSound(52, 1.35, c.root.position);
      if (memory.gesture === "chirp") {
        c.call = t;
        catSound(c.profile.voice, .32, c.root.position);
      }
    }
  }
  if (!available || distance > 3.1 || sleep || curtain) greetings.delete(name);
  const current = greetings.get(name);
  return current && catWelcome(current.kind, t - current.start);
}
let pendingWelcome = null;
function greetPerson(name, root, eligible, busy) {
  const distance = eligible ? sim.p.distanceTo(root.position) : Infinity;
  if (visitsThisRun.enter(name, distance, t, 2.55) && !busy) {
    const memory = recognition(life, name);
    if (memory) pendingWelcome = {name, memory, until:t + 5};
  }
  if (pendingWelcome?.name !== name) return;
  if (distance > 2.8 || busy || streetCats.meet || sleep || curtain ||
      actionEnd > t || refillAt || t > pendingWelcome.until) {
    pendingWelcome = null;
  } else if (t >= noticeEnd) {
    react(pendingWelcome.memory.gesture, t);
    say(pendingWelcome.memory.line, 2.65);
    pendingWelcome = null;
  }
}
function updateTrail(p, dt) {
  if (curtain) {
    const u = 1 - Math.exp(-dt * 4);
    yaw += Math.atan2(-Math.sin(yaw), Math.cos(yaw)) * u;
    pitch += (0.108 - pitch) * u;
    zoom += (2.25 - zoom) * u;
  }
  if (story.stage <= 14 && outer.crossing.step(t, p, dt, sim)) {
    story.lowerBridge();
    tone(162, 0.33, 54, "triangle");
    tone(718, 0.16, 331);
    catSound(465, 0.38, others[0].root.position);
  }
  sim.motion.splash = false;
  const rainy = story.stage === 15 || story.stage === 16;
  const previousPass = rainy ? outer.search.pass : 0;
  if (rainy)
    outer.search.step(p, dt, sim, {
      say,
      tone,
      call: catSound,
      advance: story.advance,
    });
  if (rainy && outer.search.pass > 0) {
    railSound.set(p.x + 8*(outer.search.pass-.5),p.y+1.4,p.z-2.2);
    if (!previousPass) nearbySound(railSound, 6, 1.94);
  }
  if (rainy && outer.search.route && !story.rainRoute)
    story.saveRoute(outer.search.route);
  outer.step(p, story.stage, dt, sim, others[0], curtain, hero.root, {
    tone,
    say,
    greetCat,
    reply() {
      outer.call();
      catSound(465, 0.58, others[0].root.position);
    },
  });
  // React once per pass, not to every wheel joint in the sound loop.
  const approaching = story.stage >= 18 && !curtain && outer.trainSpeed > .5 &&
    Math.abs(outer.trainZ - p.z) < 10;
  if (approaching) {
    railSound.set(4.67,p.y+.54,outer.trainZ);
    if (!trainAudible) nearbySound(railSound, 14, 1.7);
  }
  trainAudible = approaching;
  if (
    (story.stage >= 11 &&
      story.stage <= 13 &&
      !sim.motion.air &&
      (story.stage !== 13 || outer.crossing.open) &&
      roofIndex(p.z) >= (story.stage - 10) * 2) ||
    (story.stage === 14 && p.z < 6.16) ||
    (story.stage === 18 && outer.dawnRun.ready && p.z < -23.45) ||
    (story.stage === 21 && p.z < -46.5)
  )
    story.advance();

  life.wet = T.MathUtils.clamp(
    life.wet +
      dt *
        (rainy && outer.search.shaking
          ? -49
          : p.z < 10 && p.z > -13 && !sheltered(p.z) && !underAwning(p)
            ? 16
            : -3),
    0,
    100,
  );
  hero.root.position.copy(p);
  const m = sim.motion;
  if (!rainy && !curtain)
    m.nod =
      actionEnd > t
        ? story.stage === 20 || story.stage === 21
          ? 0
          : 0.25
        : 0;
  if (!rainy)
    m.swat =
      story.stage === 18 && actionEnd > t
        ? Math.sin(((actionEnd - t) * Math.PI) / 0.52) ** 2
        : 0;
  m.deck =
    outer.crossing.open && p.z > 15.26 && p.z < 17.54 && !m.air
      ? deckHeight
      : null;
  const onStairs = p.z > fireEscape.start - .4 && p.z < fireEscape.end + .4;
  if (onStairs && !m.air) {
    m.deck = treadHeight;
    hero.root.position.y = fireEscape.height(p.z) + .009;
  }
  if (m.deck && p.z >= 15.95 && p.z <= 16.85)
    hero.root.position.y = deckHeight(p.z) + 0.008;
  if (story.stage <= 14) outer.crossing.animate(m, p);
  senses.pose(m, dt, sleep || curtain || m.swat || m.nod);
  hero.animate(
    t,
    m.speed,
    sleep || !!outer.dawnRun.nap,
    life.wet / 100,
    false,
    life.tired > 70,
    callEnd > t,
    m,
    dt,
    curtain || first || m.nod || m.shake ? null : guideTarget,
  );
  if (curtain) {
    const {age, morning} = outer.dawnRun.ending;
    const nap = outer.dawnRun.nap;
    const clock = nap || age;
    const end = nap ? 2.5 : 4.05;
    const fade = T.MathUtils.smoothstep;
    $("#recollection").style.opacity = fade(clock,0,.42)*(1-fade(clock,end-.48,end));
    // Run cues on simulation time, so pausing and retrying cannot leave
    // delayed callbacks playing over another chapter.
    if (!nap && age >= 1.28 && !morning.called) {
      morning.called = true;
      if (morning.nap) catSound(49,1.72,others[0].root.position);
      else if (morning.index === 2 || morning.index === 3)
        catSound(468,.41,others[0].root.position);
    }
    if (nap >= .58 && !morning.echoed) {
      morning.echoed = true;
      const note = endings[morning.index].notes[2];
      if (morning.rain === "高架下/配管") tone(note*2,.38,note);
      else if (morning.rain) tone(note,.76,note*.5,"triangle");
      else tone(note,.68,note);
    }
  }
  if (curtain && outer.dawnRun.nap >= 2.55) {
    story.advance();
    return;
  }
  shade();
  if (story.stage < lastStage)
    trailTarget = travelGoal(
      $,
      p,
      yaw,
      story.stage,
      outer.crossing,
      outer.search,
      outer.dawnRun,
    );
  else {
    $("#tag").textContent = "都会を脱出した";
    $("#goal").textContent = "朝日ヶ丘　自由探索";
  }
  if (t > noticeEnd) $("#notice").textContent = "";
  if (curtain) {
    const ready = outer.dawnRun.settled;
    document.body.classList.toggle("settled", ready);
    $("#hint").textContent = ready ? (mobile ? "" : "Z　スミと一緒に眠る") : "";
    $("#action").classList.toggle("ready", ready);
    $("#nap").textContent = ready ? "一緒に眠る" : "眠る";
    $("#goal").textContent = ready ? "スミと朝日を眺める" : "ふたりの朝";
    return;
  }
  const option = outer.action(p, story.stage) || foodHint(p);
  const prompt = option
    ? (mobile
        ? ""
        : option === "焼き魚を食べる"
          ? "E　"
          : [18, 21].includes(story.stage) ||
              (story.stage === 16 && outer.search.phase === "listen")
            ? "Q　"
            : [19, 20].includes(story.stage)
              ? "F　"
              : "E　") + option
    : story.stage === 18 && outer.dawnRun.called && !outer.dawnRun.ready
      ? "月見川　スミと左右の扉を開けよう"
      : rainy
        ? outer.search.hint
        : story.stage === 18 && p.z < -14 && p.z > -21
          ? "左右を見下ろすと、月見川が見える"
          : story.stage <= 13
            ? (outer.crossing.hint(p) ?? "黄色い縁から前へジャンプ")
            : story.stage === 17 && p.z < -5 && p.y < 1.1
              ? "木箱に向かってジャンプ"
              : story.stage === 21
                ? "倒木の手前でジャンプ"
                : "";
  if ($("#hint").textContent !== prompt) $("#hint").textContent = prompt;
  $("#action").classList.toggle("ready", !!option);
  $("#nap").textContent = sleep ? "起きる" : "眠る";
}
const keys = new Set(),
  menu = $("dialog");
let yaw = 0,
  pitch = 0.19,
  first = false,
  drag = false,
  jump = false,
  sleep = false;
let t = 0,
  noticeEnd = 0,
  actionEnd = 0,
  callEnd = 0,
  escaped = 0,
  won = false,
  cupFall = 0,
  canSpeed = 0,
  swatAt = -1;
const music = busker($("#music"));
let ambience;
function mixSound() {
  if (!audio) return;
  const active = story.active && !document.hidden;
  const duck = !muted && t < callEnd;
  const r = region(sim.p, away, !story.story);
  if (away && story.stage <= 14) {
    const p = sim.p;
    const exposure =
      T.MathUtils.smoothstep(p.z, 31, 36) *
      (1 - T.MathUtils.smoothstep(p.z, 42, 47));
    r.wind *=
      1 +
      exposure *
        (p.x > 0.85 && p.z < 40 && p.z > 35.8
          ? 0.32
          : 0.56 + 1.22 * outer.crossing.wind) -
      exposure;
  }
  if (away && story.stage >= 15 && story.stage <= 18) {
    if (underAwning(sim.p)) {
      r.cover = 1;
      r.rain *= 0.34;
    }
    r.current = Math.max(r.current, 0.165 * outer.search.river);
    if (outer.search.phase === "pools") r.rain *= 0.66;
  }
  if (curtain)
    r.morning *= 1 - 0.72 * T.MathUtils.smoothstep(outer.dawnRun.nap, 0, 2.45);
  music.listen(r, duck || senses.mode === "sound", active, menu.open);
  ambience(
    r,
    sim.p,
    yaw,
    away ? outer : null,
    active && !menu.open && !muted,
    duck || senses.mode === "sound",
  );
}
document.addEventListener("visibilitychange", mixSound);
let audio,
  effects,
  muted = false;
function unlockAudio() {
  if (!audio) {
    audio = new AudioContext();
    effects = audio.createGain();
    effects.gain.value = muted ? 0 : 1;
    effects.connect(audio.destination);
    ambience = landscape(audio, effects);
  }
  if (audio.state === "suspended") audio.resume();
  music.start(audio);
}
function toggleMusic() {
  music.toggle();
  unlockAudio();
}
function toggleSound() {
  unlockAudio();
  setEffects(muted);
}
function setEffects(enabled) {
  muted = !enabled;
  effects?.gain.setTargetAtTime(muted ? 0 : 1, audio.currentTime, 0.012);
  $("#sound").setAttribute("aria-pressed", String(!muted));
  $("#wave").setAttribute(
    "d",
    muted ? "M16 10l5 5m0-5-5 5" : "M16 8Q20 12 16 16M19 5Q25 12 19 19",
  );
}
const lookSense = new V();
function showSenses(p) {
  if (!senses.mode) return senses.show();
  const stage = story.story && !inside && !story.exploring ? story.stage : -1;
  let target = trailTarget;
  if (senses.mode === "scent") {
    if (inside) target = {x:0,y:1.49,z:-1.85,name:inside.q.stamp};
    else if (side.glove) target = side.glove;
    else if (!story.story && (p.y > 2 || p.z <= 1)) {
      target = p.y > 2 ? {x:3.8,z:-5.29,name:"人の匂い"} : {...others[0].root.position,name:"スミの匂い"};
    } else if (stage < 0 || stage === lastStage) {
      const dish = food(p, away, story).guide;
      target = dish && {...dish.model.position, name:"焼き魚の器"};
    } else if (stage === 1) {
      target = {...target, name:["魚の缶","焼き魚","紙に残った足跡","子猫の足跡","ひもの繊維","子猫の足跡"][story.errand]};
    } else if (errand.state === "ground" && !away) {
      target = {...target, name:"落とした焼き魚"};
    }
  }
  const point = !inside && senses.mode === "sound" && pickups.listen(p);
  const bell = point && {point, name:"鈴の音", orient:()=>hero.hear(point,10,1.4)};
  const heading = camera.getWorldDirection(lookSense);
  senses.show(p,Math.atan2(-heading.x,-heading.z),stage,target,bell,(pan,d)=>chime(audio,effects,pan,d));
}
function nearbySound(position, radius, duration, speaker = null) {
  const map = speaker?.root.parent ?? hero.root.parent;
  if (speaker !== hero && map === hero.root.parent && position.distanceTo(hero.root.position) <= radius)
    senses.heard(position, radius, speaker ? speaker.profile.name + "の声" :
      position === railSound ? "電車の響き" : position === can.position ? "缶の転がる音" : "コップの音");
  for (const cat of [hero, ...others]) {
    if (cat !== speaker && cat.root.parent === map && cat.root.visible)
      cat.hear(position, radius, duration, speaker ? .48 * speaker.root.scale.y : 0);
  }
}
function catSound(hz, len, position) {
  // Off-screen replies in the rain use a separate sound position for Sumi.
  if (hz >= 100) {
    const speaker = position
      ? others.find(c => c.root.position === position) ?? others[0]
      : hero;
    speaker.speak(len, muted ? null : audio);
    nearbySound(position ?? speaker.root.position, 5.4, len + .68, speaker);
  }
  if (!audio || muted) return;
  const d = position ? position.clone().sub(sim.p).normalize() : new V();
  vocalize(
    audio,
    hz,
    len,
    0.72 * (d.x * Math.cos(yaw) - d.z * Math.sin(yaw)),
    effects,
  );
}
function tone(hz, len, end, type = "sine") {
  if (muted) return;
  let o = audio.createOscillator(),
    g = audio.createGain(),
    now = audio.currentTime;
  o.type = type;
  o.frequency.setValueAtTime(hz, now);
  o.frequency.linearRampToValueAtTime(hz * 1.4, now + len * 0.37);
  o.frequency.linearRampToValueAtTime(end, now + len);
  g.gain.setValueAtTime(0.001, now);
  g.gain.linearRampToValueAtTime(0.071, now + 0.035);
  g.gain.exponentialRampToValueAtTime(0.001, now + len);
  o.connect(g).connect(effects);
  o.start();
  o.stop(now + len);
}
function say(text, duration = 2.5) {
  $("#notice").textContent = text;
  noticeEnd = t + duration;
}
function toggleView() {
  framing.reset();
  first = !first;
  hero.root.visible = !first;
  $("#view").classList.toggle("active", first);
  say(first ? "猫の目線" : "三人称視点", 1);
}
let food,
  careUntil = 0,
  eating = null,
  blinkPartner = null,
  nextSave = 0,
  exhausted = false,
  napTime = 0,
  napFriend;
function companion() {
  let friend,
    distance = 1.62;
  for (const c of others) {
    if (
      (away && c !== others[0]) ||
      !c.root.visible ||
      c.root.position.distanceTo(sim.p) > distance ||
      Math.abs(c.root.position.y - sim.p.y) > 0.32
    )
      continue;
    if (away && [15, 16].includes(story.stage) && !story.rainRoute) continue;
    friend = c.profile.name;
    distance = c.root.position.distanceTo(sim.p);
  }
  return friend;
}
function freeToRest() {
  return (
    !curtain &&
    !sim.motion.air &&
    !sim.motion.load &&
    !flat.locked &&
    !streetCats.meet &&
    !errand.carrying &&
    !errand.locked &&
    !approach &&
    actionEnd <= t &&
    careUntil <= t
  );
}
let pickups;
let side, hideout, inside, stop;
function travel(index) {
  const next = stops[index];
  if (!finished() || !next) return;
  story.saveLife();
  if (inside) leaveRoom();
  side.close();
  menu.close();
  $("#finale").hidden = true;
  stop = next;
  begin("walk");
  say("自由探索　" + stop[0] + "　・　手帳の「寄り道」から移動", 3);
}
const servicePassage = {room:"朝凪荘の管理室", stamp:"二階の通用口"};
const hatchAction = "小窓から管理室へ";
function enterRoom(i, q) {
  senses.reset(true);
  clearInputs();
  story.saveLife();
  inside = {
    i,
    q,
    yaw,
    pitch,
    first,
    angle: hero.root.rotation.y,
    clock: 0,
    done: q !== servicePassage && wasFound(i),
  };
  yaw = 0;
  pitch = 0.19;
  first = false;
  document.body.classList.add("hideaway");
  hideout.load(i);
  details.enter(i);
  hideout.scene.add(hero.root);
  hero.root.visible = true;
  hero.root.rotation.y = 0;
  hero.root.position.copy(hideout.sim.p);
  $("#pickBell").hidden = true;
  $("#notice").textContent = "";
  $("#tag").textContent = "秘密の場所　・　" + q.room;
  $("#goal").textContent = q === servicePassage ? "机と棚に跳び乗り、二階の通用口へ" : inside.done
    ? q.stamp + "　発見済み"
    : "二段の台に跳び乗り、" + q.stamp + "を探そう";
  $("#action").classList.remove("ready");
  $("#hint").textContent = "移動しながらジャンプ";
}
function leaveRoom() {
  if (!inside) return;
  senses.reset(true);
  clearInputs();
  ({ yaw, pitch, first } = inside);
  hero.root.rotation.y = inside.angle;
  hero.root.position.copy(sim.p);
  hero.root.visible = !first;
  (away ? outer.scene : scene).add(hero.root);
  document.body.classList.remove("hideaway");
  inside = null;
  sleep = false;
  viewRange = viewLift = 0;
  $("#side").hidden = true;
  $("#hint").textContent = "";
  $("#nap").textContent = "眠る";
}
function onShelf() {
  const { p, motion } = hideout.sim;
  return (
    !motion.air &&
    !motion.load &&
    p.y > 1.05 &&
    Math.abs(p.x) < 0.86 &&
    p.z < -1.31
  );
}
function roomKey(code) {
  if (code === "KeyR" || code === "KeyP" || code === "Escape") {
    leaveRoom();
    return;
  }
  if (code === "KeyQ") {
    catSound(520, 0.48);
    return;
  }
  if (code === "KeyZ") {
    sleep = !sleep;
    return;
  }
  if (code === "Space") {
    jump = true;
    sleep = false;
  }
  if (code === "KeyE" && onShelf() && !inside.done) {
    if (inside.q === servicePassage) {
      // Keep the street simulation and the chapter checkpoint intact.
      sim.stand();
      life.memories["朝凪荘/管理室"] = true;
      story.saveLife();
      sim.p.set(2.09, 2.507, 4.42);
      inside.yaw = inside.angle = 0;
      inside.pitch = .14;
      leaveRoom();
      say("二階の廊下だ。奥の白い仕切りを越えよう。");
      return;
    }
    inside.done = true;
    side.finish(inside.i);
    story.saveLife();
    $("#goal").textContent = inside.q.stamp + "　発見！";
    inside.celebrate = inside.clock;
  }
}
function roomStep(dt) {
  const { p, motion: m, move } = hideout.sim;
  inside.clock += dt;
  dir
    .set(
      down("KeyD") - down("KeyA") + touch.axis.x,
      0,
      down("KeyS") - down("KeyW") + touch.axis.z,
    )
    .normalize()
    .applyAxisAngle(new V(0, 1, 0), yaw);
  if (dir.lengthSq()) {
    sleep = false;
    const turn = Math.atan2(-dir.x, -dir.z) - hero.root.rotation.y;
    hero.root.rotation.y +=
      Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-18 * dt));
  }
  move(dir, 1.92, jump, dt, hero.root.rotation.y);
  jump = false;
  m.turn = 0;
  m.sneak = false;
  m.tap =
    inside.celebrate === undefined
      ? 0
      : Math.sin(
          Math.PI * Math.min(1, (inside.clock - inside.celebrate) * 2),
        ) ** 2;
  hero.root.position.copy(p);
  senses.pose(m,dt,sleep || m.tap);
  hero.animate(
    t + inside.clock,
    m.speed,
    sleep,
    life.wet / 100,
    false,
    false,
    false,
    m,
    dt,
  );
  if (inside.clock > inside.celebrate + 3) $("#notice").textContent = "";
}
function roomView() {
  framing.reset();
  const ready = onShelf() && !inside.done;
  $("#nap").textContent = sleep ? "起きる" : "眠る";
  $("#side").hidden = false;
  $("#side span").textContent = "元の場所に戻る";
  $("#action").classList.toggle("ready", ready);
  $("#hint").textContent = ready && inside.q === servicePassage
    ? mobile ? "「調べる」で二階へ" : "E　二階の廊下へ"
    : ready
    ? mobile
      ? "調べる"
      : "E　調べる"
    : inside.done
      ? inside.q.end
      : mobile
        ? "前に進みながら「跳ぶ」"
        : "前進 ＋ Space で台に跳び乗る";
  hideout.draw(camera, yaw, pitch, inside.clock, inside.done);
  renderView(hideout.scene, camera);
}
$("#side").onclick = () => onkeydown({ code: "KeyP" });
$("#wander").onclick = () => openBook(4);

const renderBook = notebook($, menu, travel);
function openBook(page) {
  if (!pickups || $("#titleBook").disabled) return;
  clearInputs();
  story.saveLife();
  $("#lifePanel").hidden = $("#guidePanel").hidden = true;
  $("#bookPanel").hidden = false;
  menu.classList.add("care", "journal");
  $("#resume").textContent = "手帳を閉じる";
  renderBook(page === 4 || page === 5 ? page : undefined);
  if (!menu.open) menu.showModal();
  menu.scrollTop = 0;
}
$("#titleBook").onclick = $("#bookLink").onclick = openBook;
$("#endBook").onclick = () => openBook(5);
$("#pickBell").onclick = () => onkeydown({ code: "KeyX" });
function openMenu(care = false) {
  if (menu.open) return menu.close();
  if (inside && care) return openBook(4);
  if (!story.active || !sim || !$("#finale").hidden) return;
  clearInputs();
  story.saveLife();
  $("#bookPanel").hidden = true;
  menu.classList.remove("journal");
  $("#resume").textContent = "ゲームに戻る";
  $("#guidePanel").hidden = care;
  $("#lifePanel").hidden = !care;
  menu.classList.toggle("care", care);
  if (care) {
    const { near, guide, dist } = food(sim.p, away, story);
    const name = companion();
    const place = name
      ? name + "のそば。寄り添って眠ると、体が温まる。"
      : guide
        ? guide.name +
          "の器まで " +
          Math.ceil(dist) +
          " m　・　青い器に焼き魚がある。"
        : "器は空っぽ。しばらくしたら戻ってみよう。";
    showLife(
      $,
      freeToRest() ? place : "足元が落ち着いて、口が空いたらひと休み。",
      near ? "焼き魚を食べる" : "毛づくろい",
      freeToRest(),
    );
    $("#slowBlink").hidden = !name || !freeToRest();
    $("#restAction").textContent = sleep
      ? "起きる"
      : name
        ? name + "と休む"
        : "眠る";
  }
  menu.showModal();
  menu.scrollTop = 0;
}
$("#slowBlink").onclick = () => {
  menu.close();
  const name = companion();
  if (!name || !freeToRest()) return;
  sleep = false;
  blinkPartner = others.find((c) => c.profile.name === name);
  careUntil = t + 1.9;
  say(name + "を見て、ゆっくり目を閉じる。");
};
function careAction(site) {
  if (!freeToRest()) return say("足場の上で、口が空いたらひと休み。");
  clearInputs();
  sleep = false;
  eating = site;
  careUntil = t + 1.9;
  if (site) {
    say("焼き魚のいい匂い。いただきます。");
  } else say("前足をなめて、頬まできれいに。");
}
let refillAt = 0;
function canRefill() {
  return story.story && story.stage >= 5 && !refillAt && life.meals.shop > 0 &&
    !life.meals.share && life.bonds["店主"] >= 40 && near(cook, 2.5);
}
function updateLife(dt, launch) {
  if (refillAt && t >= refillAt) {
    refillAt = 0;
    life.meals.shop = 0;
    life.meals.share = 100;
    food(sim.p, away, story);
    story.saveLife();
  }
  const m = sim.motion,
    active = careUntil > t,
    name = sleep ? companion() : null;
  const cozy =
    !!name ||
    (!away && sim.p.x > 3 && sim.p.y > 2.4 && sim.p.y < 3.9) ||
    (away && story.stage === 16 && underAwning(sim.p));
  if (name !== napFriend || !sleep) napTime = 0;
  napFriend = name;
  if (name && sleep) {
    napTime += dt;
    if (napTime > 2 && bond(name, "昼寝", 30)) {
      catSound(52, 1.3);
      say(name + "の喉が鳴っている。安心する。");
      story.saveLife();
    }
  }
  stepLife(
    dt,
    m.speed,
    sleep,
    launch,
    cozy,
    active && !eating && !blinkPartner,
  );
  const elapsed = 1.9 - careUntil + t;
  hero.root.userData.eyes = blinkPartner
    ? Math.sin(Math.PI * Math.min(1, elapsed / 0.94)) ** 2
    : 0;
  for (const c of others) {
    const data = c.root.userData;
    data.curlUp = name === c.profile.name && napTime > 0.65;
    data.eyes =
      c === blinkPartner
        ? Math.sin(
            Math.PI * Math.max(0, Math.min(1, (elapsed - 0.77) / 1.12)),
          ) ** 2
        : 0;
    c.affection = +(life.bonds[c.profile.name] >= 40);
  }
  const envelope = active
    ? Math.min(1, (careUntil - t) * 4, (1.9 - careUntil + t) * 4)
    : 0;
  m.wash = eating || blinkPartner ? 0 : envelope;
  m.chew = eating ? envelope * T.MathUtils.smoothstep(elapsed, 0.45, 0.82) : 0;
  m.chilly = life.warmth < 35 && !sleep && !curtain;
  m.content = life.joy >= 80 && !curtain;
  if (!active && careUntil) {
    if (blinkPartner) {
      const name = blinkPartner.profile.name;
      if (companion() === name) {
        bond(name, "まばたき", 20);
        say(name + "もゆっくりと目を閉じた。");
      } else say(name + "の足音が遠ざかった。");
      blinkPartner = null;
    } else if (eating) {
      const extra = eating.id === "shop" && life.bonds["店主"] >= 40;
      meal(eating.id, extra);
      eating.model.children[2].visible = false;
      say(canRefill() ? "「もうひと切れ欲しけりゃ、鳴いておくれ」" : "お腹が満たされた。");
    } else say("毛並みが整って、ほっとした。");
    catSound(55, 1.05);
    careUntil = 0;
    eating = null;
    story.saveLife();
  }
  if (t >= nextSave) {
    nextSave = t + 5;
    story.saveLife();
  }
  if (life.stamina < 4) exhausted = true;
  if (life.stamina > 34) exhausted = false;
  $("#paw").classList.toggle(
    "needs",
    life.wet > 60 ||
      life.full < 25 ||
      life.stamina < 24 ||
      life.tired > 72 ||
      life.warmth < 35 ||
      life.joy < 40,
  );
}
$("#paw").onclick = () => openMenu(true);
$("#careAction").onclick = () => {
  menu.close();
  careAction(food(sim.p, away, story).near);
};
$("#restAction").onclick = () => {
  menu.close();
  onkeydown({ code: "KeyZ" });
};
$("#sound").onclick = toggleSound;
$("#music").onclick = toggleMusic;
$("#view").onclick = toggleView;
$("#help").onclick = () => openMenu();
$("#close").onclick = $("#resume").onclick = () => menu.close();
for (let name of Object.keys(coats)) {
  let b = document.createElement("button");
  b.textContent = name;
  b.classList.toggle("active", name === "茶トラ");
  b.onclick = () => {
    hero.paint(name);
    $("#coats .active").classList.remove("active");
    b.classList.add("active");
  };
  $("#coats").append(b);
}
let sim,
  approach = null,
  scratchAt = 0,
  clink = false;
function apartmentAction(x, y, z) {
  if (sim.motion.air || sim.motion.load || approach || actionEnd > t) return "";
  const floor = Math.abs(y - 2.51) < 0.04;
  if (floor && x > 5.55 && x < 6.15 && z > -6.61 && z < -4.81)
    return "ソファで爪をとぐ";
  if (
    !cupFall &&
    Math.abs(x - 5.18) < 0.62 &&
    ((floor && z < -5 && z > -5.76) ||
      (Math.abs(y - 2.87) < 0.04 && z < -3.69 && z > -4.67))
  )
    return "コップを落とす";
  return "";
}
function stepToFurniture() {
  const { p } = sim;
  const { goal, angle, sofa, table } = approach;
  dir.subVectors(goal, p);
  dir.y = 0;
  const remaining = dir.length();
  if (remaining > 0.035 && t < approach.until) {
    dir.normalize();
    return Math.min(1.65, remaining * 12);
  }
  dir.set(0, 0, 0);
  if (remaining > 0.12) {
    approach = null;
    return 0;
  }
  life.memories["203号室の住人/" + (sofa ? "ソファ" : "コップ")] = true;
  flat.disturbed(sofa, t);
  if (sofa) {
    scratchAt = t;
    react("scratch", t);
    scars.position.set(6.501, 2.5, p.z);
    actionEnd = t + 1.78;
    say("バリバリ…　糸がほつれた");
  } else {
    cupFall = t;
    sim.motion.table = table;
    actionEnd = t + 0.65;
  }
  hero.root.rotation.y = angle;
  approach = null;
  return 0;
}
function near(obj, r) {
  return sim.p.distanceTo(obj.position) < r;
}
function scratchBox() {
  const { x, y, z } = sim.p;
  if (y > 0.09 || sim.motion.air || sim.motion.load || actionEnd > t) return;
  return solids.find(
    (b) =>
      b.cardboard &&
      !b.disabled &&
      Math.hypot(
        Math.max(0, Math.abs(x - b.x) - b.w / 2),
        Math.max(0, Math.abs(z - b.z) - b.d / 2),
      ) < 0.67,
  );
}
function foodHint(p) {
  const site = food(p, away, story).near;
  return site && freeToRest() ? "焼き魚を食べる" : "";
}
function target() {
  let { x, y, z } = sim.p;
  if (streetCats.meet || (story.stage === 5 && errand.state === "relay"))
    return "";
  if (flat.locked) return "";
  if (story.story && story.stage === 7 && Math.abs(x-1.86)<.66 &&
      Math.abs(y-1.61)<.05 && z<15.35 && z>13.9 && freeToRest())
    return hatchAction;
  if (
    story.story &&
    (story.stage === 9 || (story.stage === 7 && z < -3.18 && y > 2.43 && x < 3))
  )
    return !sim.motion.air && !sim.motion.load && actionEnd <= t
      ? flat.action(sim.p, t)
      : "";
  const local = alleyAction();
  if (local) return local;
  const indoor = apartmentAction(x, y, z);
  if (indoor) return indoor;
  if (story.story && (story.stage === 3 || story.stage === 4))
    return sim.motion.air || sim.motion.load || errand.locked
      ? ""
      : errand.action(sim.p, t);
  if (story.story && [2, 5, 6, 10].includes(story.stage)) {
    const interaction = streetCats.target(sim.p, t, story.preferred);
    if (interaction.endsWith(story.preferred)) return interaction;
  }
  if (near(can, 1.04) && (!story.story || (story.stage === 1 && !story.rolled)))
    return "空き缶を転がす";
  if (near(cook, 1.65) && !story.story) return "ごはんをもらう";
  const catAction =
    !sim.motion.air &&
    !sim.motion.load &&
    actionEnd <= t &&
    streetCats.target(sim.p, t, story.preferred);
  if (catAction) return catAction;
  if (scratchBox()) return "爪をとぐ";
  return "";
}
function rollCan() {
  story.roll();
  updateGates();
  swatAt = t;
  canSpeed = 3;
  nearbySound(can.position, 3.6, 1.65);
  tone(790, 0.3, 420);
}
function interact() {
  const a = target();
  if (!a) return;
  sleep = false;
  if (a.startsWith("ソ") || a.startsWith("コ"))
    life.joy = Math.min(100, life.joy + 6);
  if (a === hatchAction) {
    enterRoom(2, servicePassage);
    return;
  }
  if (flat.use(a, sim, t)) return;
  if (errand.use(a, sim.p, t)) {
    if (a === "小皿を前足で返す") {
      swatAt = t;
      bond("店主", "小皿", 45);
      story.saveLife();
    }
    if (a === "魚をくわえる" && story.stage === 3) bond("店主", "魚", 20);
    return;
  }
  if (a === "段ボールをひっかいて破る") {
    life.joy = Math.min(100, life.joy + 7);
    alley.tear(sim);
    hero.root.rotation.y = 0;
    actionEnd = t + 0.72;
    tone(158, 0.32, 38, "sawtooth");
    say("向こうから、ひんやりした風が吹いてくる。");
    return;
  }
  if (a === "赤いひもを引く") {
    story.nextErrand(5);
    alley.pull(t, hero.root);
    actionEnd = t + 0.54;
    tone(1260, 0.42, 418);
    say("カタン。横丁の灯りが足元まで差し込んだ。");
    return;
  }

  if (a.startsWith("爪")) {
    const cart = scratchBox();
    if (!cart) return;
    hero.root.rotation.y = Math.atan2(sim.p.x - cart.x, sim.p.z - cart.z);
    life.joy = Math.min(100, life.joy + 9);
    actionEnd = t + 1.6;
    tone(120, 0.26, 60, "sawtooth");
    say("バリバリ…");
  }
  if (a.startsWith("空")) rollCan();
  if (a.startsWith("ご")) {
    meal("cook", true);
    bond("店主", "食事", 30);
    react("food", t);
    say("「ほら、お魚だよ」");
    tone(320, 0.4, 230);
  }
  if (a.startsWith("コ") || a.startsWith("ソ")) {
    const sofa = a.startsWith("ソ"),
      table = sim.p.y > 2.75;
    approach = {
      sofa,
      table,
      until: t + 1.1,
      angle: sofa ? -Math.PI / 2 : table ? 0 : Math.PI,
      goal: sofa
        ? new V(5.908, 0, sim.p.z)
        : new V(table ? 5.2 : 5.04, 0, table ? -4.076 : -5.246),
    };
  }
  if (a.includes("　・　") && !sim.motion.air && !sim.motion.load) {
    streetCats.interact(sim.p, t, story.preferred);
    if (streetCats.meet && a.startsWith("魚を渡す"))
      streetCats.meet.share = true;
  }
}
onkeydown = (e) => {
  if (
    e.code === "KeyL" &&
    !e.repeat &&
    !e.metaKey &&
    !e.ctrlKey &&
    (!curtain || !$("#finale").hidden)
  ) {
    openBook(4);
    return;
  }
  if (
    e.code === "KeyJ" &&
    !e.repeat &&
    !e.metaKey &&
    !e.ctrlKey &&
    !e.altKey &&
    (!curtain || !$("#finale").hidden)
  ) {
    if (menu.open && !$("#bookPanel").hidden) menu.close();
    else openBook();
    return;
  }
  if (!story.active || !$("#finale").hidden) return;
  if (curtain && !["KeyR", "KeyH", "KeyM", "KeyN"].includes(e.code)) {
    if (
      !e.repeat &&
      !menu.open &&
      outer.dawnRun.settled &&
      ["KeyE", "KeyZ"].includes(e.code)
    ) {
      outer.dawnRun.sleep();
      catSound(54, 1.6);
      const { morning } = outer.dawnRun.ending;
      $("#recollection").textContent = morning.rest || "";
      const [a, b, c] = endings[morning.index].notes;
      tone(a, 0.84, b);
      tone(b, 1.12, c, "triangle");
    }
    return;
  }
  if (e.code === "KeyH" && !e.repeat) {
    openMenu();
    return;
  }
  if (e.code === "KeyC" && !e.repeat) {
    openMenu(true);
    return;
  }
  if (menu.open || !sim) return;
  if (careUntil > t && !["KeyR", "KeyN", "KeyM", "KeyV"].includes(e.code))
    return;
  if (e.code === "Space") e.preventDefault();
  keys.add(e.code);
  if (e.repeat) return;
  if (e.code === "KeyN") {
    toggleMusic();
    return;
  }
  if (!e.metaKey && !e.ctrlKey && !e.altKey) unlockAudio();
  if (["KeyF","KeyT","KeyY"].includes(e.code) && !side.playing) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === "KeyY") {
      const active = senses.start(e.code);
      if (!inside) say(active ? "暗視　薄明かりを集める" : "暗視を解除",1.4);
      return;
    }
    const motion = inside ? hideout.sim.motion : sim.motion;
    if (motion.air || motion.load) return;
    if (e.code === "KeyF" && !inside && !away && errand.carrying) { say("魚を置いてから匂いを嗅ごう。"); return; }
    sleep = false;
    senses.start(e.code);
    if (e.code === "KeyT" || inside) return;
    if (side.smelling && freeToRest()) {
      side.use();
      return;
    }
    if (!story.story) {
      say(sim.p.y > 2 ? "窓の奥から、人間の匂いがする" : sim.p.z > 1 ?
        "路地の左奥から焼き魚の匂い…" : "右の室外機に黒猫の匂いが残っている");
      return;
    }
    if (story.exploring || story.stage === lastStage) {
      const dish = food(sim.p,away,story).guide;
      say(dish ? dish.name + "の器から、焼き魚の匂い。" : "近くに食べ物の匂いはない。");
      return;
    }
  }
  if (inside) {
    roomKey(e.code);
    return;
  }
  if (side.playing) {
    if (/^Digit[123]$/.test(e.code)) side.play(+e.code.at(-1));
    if (e.code === "Escape") side.close();
    if (e.code !== "KeyR") return;
  }
  switch (e.code) {
    case "KeyP":
      if (freeToRest() && !sleep && !$("#side").hidden) {
        if (side.smelling) senses.start("KeyF");
        else swatAt = t;
        side.use();
      }
      break;
    case "KeyV":
      toggleView();
      break;
    case "KeyM":
      toggleSound();
      break;
    case "Space":
      jump = true;
      sleep = false;
      break;
    case "KeyX":
      if (freeToRest() && !sleep && pickups.take()) openBook(5);
      break;
    case "KeyG":
      careAction(null);
      break;
    case "KeyZ":
      if (!errand.carrying && !freeToRest()) break;
      if (errand.carrying) {
        say("魚を置いてから眠ろう。");
        break;
      }
      sleep = !sleep;
      say(
        sleep
          ? mobile
            ? "すやすや…　「起きる」で目を覚ます"
            : "すやすや…　 Z で起きる"
          : "よく眠れた",
        2,
      );
      break;
    case "KeyE":
      {
        const site = food(sim.p, away, story).near;
        if (
          site &&
          freeToRest() &&
          !(away ? outer.action(sim.p, story.stage) : target())
        ) {
          careAction(site);
          break;
        }
      }
      if (away) {
        useTrail(e.code);
        break;
      }
      interact();
      break;
    case "KeyQ":
      if (errand.carrying) {
        say("魚をくわえている間は鳴けない。");
        break;
      }
      react("voice", t);
      callEnd = t + 0.58;
      sleep = false;
      catSound(510, 0.61);
      if (away) {
        if (
          !outer.action(sim.p, story.stage) &&
          companion() === "スミ" &&
          life.bonds["スミ"] >= 40
        ) {
          outer.call();
          catSound(465, 0.58, others[0].root.position);
          say("スミが返事をした。そばで眠れば温かそうだ。");
        } else useTrail(e.code);
        break;
      }
      if (inAlley() && story.errand === 3 && sim.p.z < 56.7) {
        story.nextErrand(4);
        replyAt = t + 0.68;
        break;
      }
      if (errand.call(sim.p, t)) break;

      if (near(cook, 2.5) && story.stage >= 4 && !errand.carrying) {
        bond("店主", "鳴く", 20);
        if (canRefill()) {
          // Reserve the empty bowl until the hand animation releases the fish.
          refillAt = t + 1.33;
          life.meals.shop = Math.max(2, life.meals.shop);
          react("food", t, food.serving);
          say("「ほら、青い器にもうひと切れ」");
        } else if (!refillAt) {
          say(story.stage === 4 ? "「魚は届けられたかい？」" :
            life.meals.shop ? "「また焼けたらおいで」" : "「おまえの分も青い器にあるよ」");
        }
        story.saveLife();
        break;
      }
      if (streetCats.call(sim.p, t)) break;
      if (
        near(resident, 2.9) &&
        sim.p.y > 2.4 &&
        (!story.story || story.response)
      ) {
        bond("203号室の住人", "鳴く", 25);
        react("friend", t);
        say(
          life.bonds["203号室の住人"] >= 40
            ? "「また来てね。窓のそばにごはんを置いたよ」"
            : "「あら、かわいい声ね」",
        );
        story.saveLife();
        break;
      }
      if (near(resident, 2.9)) {
        if (!story.story) escaped = t + 2;
        say("「どこから入ったの？」");
      } else if (near(cook, 3)) say("「おなかすいたのかい？」");

      break;
    case "KeyF":
      if (errand.sniff(t)) break;
      if (inAlley() && story.rolled && story.errand <= 2) {
        scentUntil = t + 12;
        if (Math.hypot(sim.p.x + 1.4, sim.p.z - 59.3) < 2.3) {
          story.nextErrand(2);
          say("魚の匂い。小さな足跡が、紙の下で途切れている。", 3);
        } else say("左の自販機から、魚の匂いがする。");
        break;
      }
      if (
        away &&
        [19, 20].includes(story.stage) &&
        outer.action(sim.p, story.stage)
      ) {
        useTrail(e.code);
        break;
      }
      if (away && story.stage === 16) {
        say(outer.search.hint || "雨で匂いが消えた。耳を澄ましてみよう。");
        break;
      }
      say(flat.objective(sim.p, t)?.[1] ?? story.hint());
      break;
    case "KeyB":
      if (story.story) {
        say(story.stage === 7 ? homeRoute(sim.p).text : story.hint());
        break;
      }
      // Falls through to reset in free exploration.
    case "KeyR":
      side.close();
      switchMap(story.stage >= 11);
      won = false;
      $("#tag").textContent = "目標";
      $("#goal").textContent = "室外機を伝って屋上へ";
      room.reset();
      refillAt = 0;
      visitsThisRun.reset();
      greetings.clear();
      pendingWelcome = null;
      resetReactions();
      streetCats.reset(
        e.code === "KeyB" || story.stage >= 7,
        story.stage >= 3,
        story.story,
      );
      careUntil = napTime = 0;
      eating = blinkPartner = null;
      for (const c of others) c.affection = +(life.bonds[c.profile.name] >= 40);
      food(sim.p, away, story);
      approach = null;
      actionEnd = cupFall = scratchAt = 0;
      clink = jump = false;
      Object.assign(sim.motion, {
        swat: 0,
        happy: 0,
        sit: 0,
        tailSide: 0,
        gaze: undefined,
        shake: 0,
        blink: 0,
        ears: 0,
        lean: 0,
        tilt: 0,
        table: false,
      });
      others[0].root.visible = true;
      sim.reset();
      if (away) {
        outer.restore(
          sim,
          story.stage,
          story.lowered,
          story.rainRoute,
          story.exploring && stop[4] > -13,
        );

        hero.root.scale.y = 1;
        first = false;
        $("#view").classList.remove("active");
      }
      yaw = 0;
      pitch = 0.19;
      sleep = story.story && story.stage === 0;
      if (!away) streetTime(story.story ? story.stage : -1, streetSim, 10);
      if (!away) {
        if (story.story && story.stage <= 6)
          sim.p.set(
            0,
            0.02,
            story.stage <= 1
              ? [court + 40.3, 64.8, 60.8, 55.3, 55.3, 50.8][story.errand]
              : extension + [0, 0, 31.5, 26, 23.8, 21.7, 16][story.stage],
          );
        setHousing(story.story, sim, sim.p);
        setMarket(story.story, sim, sim.p);
        cook.position.set(
          story.story ? -3.17 : -2,
          0,
          story.story ? extension + 23.75 : -2.17,
        );
        can.visible = !story.story || (story.stage <= 1 && !story.rolled);
        errand.reset(sim, t);
        alley.reset(sim, story.story, story.stage >= 2 ? 5 : story.errand);
        scentUntil = replyAt = 0;
      }
      if (sleep) pitch = 0.48;
      else if (story.story && story.stage <= 6) pitch = 0.045;
      if (story.stage <= 1) {
        swatAt = -1;
        can.position.x = story.story ? 0.17 : 0.66;
        can.position.z = story.story ? court + 38.43 : 5.43;
        canSpeed = 0;
      }
      escaped = 0;
      hero.root.rotation.y = 0;
      if (story.stage === 7) {
        sim.p.set(0, 0.02, extension + 10.45);
        pitch = 0.045;
      }
      if ([8, 9, 10].includes(story.stage)) {
        sim.p.set(2.37, 2.515, -5.29);
        if (story.stage !== 10) hero.root.rotation.y = yaw = -Math.PI / 2;
      }
      if (!away) {
        flat.reset(sim, t);
        if (story.stage === 9 && story.escape === "window") {
          cup.position.set(6.24, 2.575, -4.94);
          cup.rotation.z = 1.57;
        }
        if (story.stage === 9 && story.escape === "roof") {
          scars.position.set(6.501, 2.5, -5.18);
          scars.visible = true;
        }
      }
      if (e.code === "KeyB") {
        sim.p.set(2.37, 2.515, -5.29);
        hero.root.rotation.y = yaw = -Math.PI / 2;
        pitch = 0.115;

        say("203号室　奥の低い棚から登ってみよう", 3);
      }
      if (story.exploring) {
        sim.p.set(...stop.slice(2));
        sim.checkpoint();
        $("#retry").textContent = "この場所の入口へ";
      }
      updateGates();
      skyCycle.reset(
        story.exploring
          ? skyStage(sim.p, story.stage)
          : story.story
            ? story.stage
            : -1,
        sim.p,
        story.hour,
      );
      viewRange = viewLift = 0;
      framing.reset();
      break;
  }
};
onkeyup = (e) => keys.delete(e.code);
onblur = clearInputs;
canvas.domElement.onpointerdown = (e) => {
  if (!story.active || drag) return;
  unlockAudio();
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  canvas.domElement.setPointerCapture(e.pointerId);
};
onpointercancel = onpointerup = (e) => {
  if (drag.id === e.pointerId) drag = false;
};
onpointermove = (e) => {
  if (drag && (e.pointerId === drag.id || e.pointerId === undefined)) {
    const dx = e.clientX === undefined ? e.movementX : e.clientX - drag.x,
      dy = e.clientY === undefined ? e.movementY : e.clientY - drag.y;
    if (dx || dy) framing.manual(t);
    yaw -= dx * (mobile ? 0.008 : 0.005);
    pitch += dy * (mobile ? 0.006 : 0.004);
    if (e.clientX !== undefined) {
      drag.x = e.clientX;
      drag.y = e.clientY;
    }
  }
};
const down = (code) => Number(keys.has(code));
const forward = new V(),
  dir = new V();
function update(dt) {
  senses.step(dt);
  if (inside) {
    roomStep(dt);
    return;
  }
  t += dt;
  airTime.value = t;
  (away ? rainPrints : streetPrints).tick(dt);
  if (drag || down("ArrowLeft") || down("ArrowRight") || down("ArrowUp") || down("ArrowDown")) framing.manual(t);
  yaw += (down("ArrowLeft") - down("ArrowRight")) * dt * 2.35;
  pitch = T.MathUtils.clamp(
    pitch + (down("ArrowDown") - down("ArrowUp")) * dt * 1.4,
    -0.75,
    1.17,
  );
  forward.set(-Math.sin(yaw), 0, -Math.cos(yaw));
  dir
    .set(
      down("KeyD") - down("KeyA") + touch.axis.x,
      0,
      down("KeyS") - down("KeyW") + touch.axis.z,
    )
    .normalize()
    .applyAxisAngle(new V(0, 1, 0), yaw);
  if (dir.lengthSq()) sleep = false;
  let speed = keys.has("ControlLeft") ? 1 : keys.has("ShiftLeft") ? 4.25 : 2.35;
  const pressure = Math.hypot(touch.axis.x, touch.axis.z);
  if (pressure) speed = pressure < 0.42 ? 1 : pressure > 0.94 ? 3.55 : 2.35;
  sim.motion.sit = 0;
  const scripted = !away && flat.locked;
  const posture = !away ? flat.before(sim, t, dt) : null;
  if (!away) errand.before(sim.p, t, sim.motion);
  if (sim.motion.carry) speed = Math.min(speed, 2.75);
  if (
    !sim.motion.air &&
    !sim.motion.load &&
    !jump &&
    (exhausted || life.tired > 78 || life.warmth < 35)
  )
    speed = Math.min(speed, 2.35);
  if (sleep || actionEnd > t || careUntil > t) speed = 0;
  const locked =
    side.playing ||
    curtain ||
    careUntil > t ||
    scripted ||
    errand.locked ||
    approach ||
    actionEnd > t ||
    streetCats.meet;
  if (locked) {
    sleep = jump = false;
    dir.set(0, 0, 0);
  }
  if (approach) speed = stepToFurniture();

  const { p } = sim;
  const focus = eating?.model.position ?? blinkPartner?.root.position;
  if (eating && careUntil - t > 1.34) {
    dir.subVectors(focus, p);
    dir.y = 0;
    const delta = dir.length() - 0.52;
    dir.normalize();
    if (delta < 0) dir.negate();
    speed = Math.min(1, Math.abs(delta) * 11);
  }
  const facing = focus
    ? Math.atan2(p.x - focus.x, p.z - focus.z)
    : streetCats.meet
      ? Math.atan2(
          p.x - streetCats.meet.c.root.position.x,
          p.z - streetCats.meet.c.root.position.z,
        )
      : locked
        ? away && story.stage === 16 && outer.search.target
          ? Math.atan2(
              p.x - outer.search.target[0],
              p.z - outer.search.target[1],
            )
          : away && story.stage === 13 && outer.crossing.elapsed >= 0
            ? Math.atan2(p.x - 1.67, p.z - 18.55)
            : (approach?.angle ?? hero.root.rotation.y)
        : dir.lengthSq()
          ? Math.atan2(-dir.x, -dir.z)
          : first
            ? yaw
            : hero.root.rotation.y;
  const angle = facing - hero.root.rotation.y;
  const turn = Math.atan2(Math.sin(angle), Math.cos(angle));
  hero.root.rotation.y += turn * (1 - Math.exp(-dt * 16));
  if (Math.abs(turn) > 1.57 && !locked && !sim.motion.air) speed = 0;
  if (!away) {
    greetPerson("店主", cook, p.y < .4, story.story && story.stage < 5);
    greetPerson("203号室の住人", resident, p.x > 3 && p.y > 2.4 && p.z < -3 && p.y < 4,
      flat.locked || (story.stage === 9 && !story.response));
    animatePeople(p, t, dt, story.story, errand.working, posture);
  }
  if (away && story.stage <= 14) jump = outer.crossing.before(sim, dir, jump);
  const wasLoading = sim.motion.load > 0;
  if (!scripted) {
    if (!streetCats.meet && !errand.locked)
      sim.move(dir, speed, jump, dt, hero.root.rotation.y);
    else sim.stand();
  }
  if (away && story.stage >= 18) outer.dawnRun.guard(sim.p, story.stage);
  if (away && story.stage >= 15 && story.stage <= 17) {
    Object.assign(sim.motion, {
      nod: 0,
      swat: 0,
      shake: 0,
      blink: 0,
      ears: 0,
      lean: 0,
      tilt: 0,
      table: false,
    });
    if (story.stage < 17) outer.search.guard(sim);
  }
  if (
    away &&
    (story.stage >= 19 ||
      (story.stage === 16 && outer.search.phase !== "pools" && p.z < -6.45) ||
      story.stage === 17)
  ) {
    const guide = others[0].root.position;
    hero.root.position.copy(p);
    if (!curtain && Math.abs(guide.y - p.y) < 0.61) {
      const clearance = Math.max(
        story.stage === lastStage ? 0.64 : story.stage <= 17 ? 0.73 : 1.15,
        catGap(hero.root, others[0].root),
      );
      sim.separate(guide, clearance, hero.root.rotation.y);
    }
  }
  updateLife(dt, wasLoading && !sim.motion.load && sim.motion.vy > 0);
  jump = false;
  sim.motion.turn = T.MathUtils.clamp(turn, -1, 1);
  sim.motion.sneak = keys.has("ControlLeft") || !!(pressure && pressure < 0.42);
  hero.root.position.copy(p);
  sim.motion.stair = false;
  if (
    story.story &&
    !away &&
    Math.abs(p.x - stairs.x) < 0.8 &&
    p.z > stairs.head - 0.5 &&
    p.z < stairs.foot + 0.5
  ) {
    const h = T.MathUtils.clamp((onSteps(p.z) + 0.5) * stairs.rise, 0, 2.5);
    if (Math.abs(p.y - h) < 0.2 && sim.motion.vy < 0.2) {
      sim.motion.stair = true;
      hero.root.position.y = h + 0.008;
    }
  }
  // A paw brushing the can during an ordinary walk counts too. A detour
  // or a jump still needs the explicit interaction at the can.
  if (
    !canGate.disabled &&
    story.stage === 1 &&
    !sim.motion.air &&
    dir.z < -0.5 &&
    speed > 0 &&
    Math.abs(p.x - can.position.x) < 0.28 &&
    p.z - can.position.z < 0.41 &&
    p.z >= can.position.z
  )
    rollCan();
  sim.motion.tap = Math.sin(Math.PI * Math.min(1, (t - swatAt) / 0.24)) ** 2;
  sim.motion.swat = cupFall
    ? Math.sin(Math.PI * Math.min(1, (t - cupFall) / 0.52)) ** 2
    : 0;
  if (away) {
    updateTrail(p, dt);
    return;
  }
  streetCats.update(
    p,
    t,
    dt,
    sim.motion,
    catSound,
    say,
    story.follow,
    story.story && story.stage < 2 && story.errand < 5,
    playerTarget,
    greetCat,
  );
  const greeting = streetCats.meet;
  if (greeting?.done && !greeting.rewarded) {
    greeting.rewarded = true;
    const name = greeting.c.profile.name;
    bond(
      name,
      greeting.share ? "魚" : "挨拶" + story.stage,
      greeting.share ? 45 : 25,
    );
    if (greeting.share) {
      bond("ムギ", "魚", 30);
      bond("店主", "お届け", 15);
    }
    greeting.c.affection = +(life.bonds[name] >= 40);
    story.saveLife();
  }
  // Resolve after the strays move, including greetings and jump landings.
  // A second pass handles a player between two cats or beside a wall.
  for (let pass = 0; pass < 2; pass++) {
    let moved = false;
    for (const { root } of others) {
      if (!root.visible || Math.abs(p.z - root.position.z) > 1.4) continue;
      if (streetCats.meet?.c.root === root) continue;
      const gap = catGap(hero.root, root);
      if (Math.hypot(p.x - root.position.x, p.z - root.position.z) >= gap)
        continue;
      sim.separate(root.position, gap, hero.root.rotation.y);
      hero.root.position.copy(p);
      moved = true;
    }
    if (!moved) break;
  }
  // On the street the source is shallow standing water, including while
  // the paws are drying off after leaving a puddle.
  sim.motion.splash = true;
  flat.pose(hero.root, sim.motion, t);
  sim.motion.pull = alley.gesture(t);
  senses.pose(sim.motion, dt, sleep || locked || sim.motion.swat || errand.carrying);
  hero.animate(
    t,
    sim.motion.speed,
    sleep,
    life.wet / 100,
    !sim.motion.pull && actionEnd > t && (!cupFall || t > cupFall + 0.65),
    life.tired > 70,
    !errand.carrying && callEnd > t,
    sim.motion,
    dt,
    locked || sleep || first ? null : alleyTargets,
  );
  if (
    inAlley() &&
    Math.abs(p.x + 1.48) < 0.48 &&
    Math.abs(p.z - 57.45) < 0.74 &&
    p.y < 0.15
  )
    hero.root.scale.y = 0.78;
  else if (
    !story.story &&
    p.x < -2.28 &&
    Math.abs(p.z - 2.69) < 0.85 &&
    p.y < 0.2
  )
    hero.root.scale.y = 0.73;
  else if (!flat.crouch) hero.root.scale.y = 1;
  const puddle = updateRoad(t, p, sim.motion.speed);
  life.wet = T.MathUtils.clamp(
    life.wet + dt * (puddle ? 61 : sleep ? -14 : -2),
    0,
    100,
  );
  setHousing(story.story, sim, p, t);
  setMarket(story.story, sim, p, t);

  fans.forEach((f) => (f.rotation.z += dt * 5));
  if (scratchAt && t - scratchAt < 1.78) {
    let age = t - scratchAt;
    if (age > 0.26) scars.visible = true;
    if (age > 0.15 && age % 0.2 < dt) tone(117, 0.106, 48, "sawtooth");
  }
  if (cupFall && t - cupFall >= 0.245) {
    if (!sim.mug) sim.toss(cup.position);
    const body = sim.mug;
    cup.position.copy(body.translation());
    cup.quaternion.copy(body.rotation());
    if (!clink && cup.position.y < 2.608) {
      clink = true;
      nearbySound(cup.position, 4.2, 1.35);
      react("noise", t);
      tone(1240, 0.24, 850);
      tone(2060, 0.13, 1740);
      say(
        story.story
          ? "カラン！　「びっくりした。どこから入ったの？」"
          : "カラン！　「こらっ、出ていきなさい！」",
      );
      if (!story.story) escaped = t + 2.15;
    }
  }
  if (escaped && t > escaped) {
    if (p.x > 3) {
      p.set(2.29, 2.54, -5.26);
      careUntil = napTime = 0;
      eating = blinkPartner = null;
      approach = null;
      actionEnd = 0;
      sleep = false;
      say("ベランダに戻された");
    }
    escaped = 0;
  }
  if (story.story) can.position.x += canSpeed * dt * 0.31;
  can.position.z = Math.max(-7, can.position.z - canSpeed * dt);
  can.rotation.x -= canSpeed * dt / .073;
  canSpeed = Math.max(0, canSpeed - dt * 2);
  errand.after(p, t, dt);
  shade();
  streetTime(story.story ? story.stage : -1, streetSim, dt);
  if (story.story) {
    alley.update(
      sim,
      story.stage >= 2 ? 5 : story.errand,
      t,
      dt,
      scentUntil,
      hero.root,
    );
    if (replyAt && t >= replyAt) {
      replyAt = 0;
      const kitten = others[2];
      kitten.call = t;
      catSound(kitten.profile.voice, 0.55, kitten.root.position);
      say("ミャア。返事のした方で、赤いひもが揺れている。", 3);
    }
    if (story.stage === 0 && !first && pitch > 0.045 && !drag && !framing.free(t) && p.z < court + 40.28)
      pitch = T.MathUtils.damp(pitch, 0.045, 10, dt);
    if (story.stage === 7 && p.y >= 2.46 && p.z > 6.3 && p.z < 6.9 &&
        Math.abs(p.x-stairs.x)<.75 && !life.memories["朝凪荘/管理室"])
      life.memories["朝凪荘/外階段"] = true;
    trailTarget = story.progress(p, yaw, t, can, flat.objective(p, t) ?? errand.objective(p));
    updateGates();

    if (story.stage === 11) {
      const guide = others[0].root.position.clone(),
        heading = others[0].root.rotation.y;
      streetCats.reset(true, true, true);
      switchMap(true, true);
      outer.restore(sim, 11);
      sim.p.set(p.x, p.y, p.z + shift);
      sim.checkpoint();
      hero.root.position.copy(sim.p);
      others[0].root.rotation.y = heading;
      others[0].root.position.set(guide.x, guide.y, guide.z + shift);
      approach = null;
      outer.step(sim.p, 11, dt, sim, others[0], false, hero.root);
      shade();
      return;
    }
  }
  if (!story.story && !won && p.z < -8.8 && p.y >= 4.39 && !sim.motion.air &&
      solids.some(b => !b.disabled && b.top >= 4.39 && Math.abs(b.top-p.y) < .06 &&
        Math.abs(b.x-p.x) <= b.w/2 && Math.abs(b.z-p.z) <= b.d/2)) {
    won = true;
    $("#tag").textContent = "探索完了";
    $("#goal").textContent = "屋上に到着　自由探索";
    say("黒猫と見上げる夜空　・　体験版クリア", 6);
    tone(440, 1, 660);
  }
  if (!story.story && !won)
    $("#goal").textContent =
      p.x > 3.06 && p.y >= 2.48
        ? "203号室　棚・ソファ・コップを探索"
        : p.y > 2.35
          ? "窓の先の室外機から屋上へ"
          : "室外機を伝って屋上へ";
  if (t > noticeEnd) $("#notice").textContent = "";
  let a = target() || foodHint(p),
    hint = streetCats.meet
      ? ""
      : a
        ? "<kbd>E</kbd> " + a
        : p.x > 3.06 && p.y >= 2.48
          ? p.z < -6.2
            ? "棚の方向へ移動 ＋ <kbd>Space</kbd> ジャンプ"
            : "家具に近づいて <kbd>E</kbd>　　<kbd>Z</kbd> 昼寝"
          : p.y > 2.42 &&
              p.y < 2.6 &&
              p.x > 2 &&
              p.x < 3.07 &&
              p.z < -4 &&
              p.z > -5.88
            ? "窓の奥へ進むと203号室"
            : p.x > 0.88 && p.z < 2.4 && p.z > -8.7 && p.y < 4.4
              ? "<kbd>W</kbd> ＋ <kbd>Space</kbd> 次の足場へ"
              : !won && t < 13
                ? "<kbd>WASD</kbd> 移動　 <kbd>Space</kbd> ジャンプ　 <kbd>Q</kbd> 鳴く　 <kbd>F</kbd> 匂い　 <kbd>T</kbd> 聴く　 <kbd>Y</kbd> 暗視"
                : "";
  if ((story.stage === 9 || (story.stage === 10 && p.y > 5.48)) && !a)
    hint = "";
  if (story.story && story.stage === 7 && !a)
    hint =
      p.z < -0.88 && p.z > -3.18 && p.y > 2.4
        ? "前へ移動 ＋ <kbd>Space</kbd> ジャンプ"
        : "";
  if (
    story.story &&
    story.stage === 10 &&
    p.x < 3 &&
    p.y < 4.38 &&
    p.z < -3 &&
    !a
  )
    hint = "室外機から屋上へ";
  if (mobile) {
    hint = a || (hint.includes("窓の奥") ? hint : "");
    $("#action").classList.toggle("ready", !!a);
    const napLabel = sleep ? "起きる" : "眠る";
    if ($("#nap").textContent !== napLabel) $("#nap").textContent = napLabel;
  }
  if (!a && !streetCats.meet && canRefill())
    hint = mobile ? "「鳴く」でおかわり" : "<kbd>Q</kbd> 鳴いておかわり";
  if (story.story && story.stage === 7 && !a && p.z > 15.35 && p.z < 23.9 &&
      p.x > 1 && p.y < 1.55)
    hint = mobile ? "前進しながら「跳ぶ」" : "前進 ＋ <kbd>Space</kbd> で屋根へ";
  if (story.stage === 3 && errand.state === "offer") hint = "足元の魚を待とう";
  if (story.stage === 3 && !a && errand.state === "ask" && near(cook, 2.35))
    hint = errand.working
      ? "店主が魚を焼いている"
      : mobile
        ? "「鳴く」で店主を呼ぶ"
        : "<kbd>Q</kbd> 店主を呼ぶ";
  if (story.stage === 4 && !a && errand.state === "ground")
    hint = mobile ? "「匂い」で魚を探す" : "<kbd>F</kbd> 魚の匂いをたどる";
  if (inAlley() && story.rolled && !a) hint = alleyHint();
  if (!canGate.disabled && p.z < canGate.z + 1.65) {
    hint =
      a === "空き缶を転がす"
        ? mobile
          ? "「調べる」で赤い缶を転がす"
          : "<kbd>E</kbd> 赤い缶を転がす"
        : "足元の赤い缶に近づこう";
  } else if (!marketGate.disabled && p.z < marketGate.z + 1.8 && !a) {
    hint = "横丁に戻ろう　" + story.hint();
  }
  if (careUntil > t) hint = "";
  if ($("#hint").innerHTML !== hint) $("#hint").innerHTML = hint;
}
let zoom = 2.14;
canvas.domElement.onwheel = (e) => {
  e.preventDefault();
  framing.manual(t);
  zoom = T.MathUtils.clamp(zoom + e.deltaY * 0.002, 1.1, 4);
};
function draw() {
  details.update(away ? outer.scene : scene, sim.p.z, story.story);
  let p = sim.p,
    aim = p.clone();
  const frame = Math.min(0.1, Math.max(0, t - viewTime));
  viewTime = t;
  const targetY = sim.motion.stair ? hero.root.position.y : p.y;
  const shot = framing.frame({
    p, y:targetY, t, dt:frame, stage:story.story ? story.stage : -1,
    motion:sim.motion, forward, pitch, away, outer, errand,
    sumi:others[0].root.position, first, sleep,
    ending:curtain && away ? outer.dawnRun.ending : null,
    interaction:streetCats.meet || flat.locked
  });
  aim.y = shot.height + .48 - .20 * hero.resting;
  if (!first) aim.add(shot.lead);
  const basePitch = pitch + (first ? 0 : shot.tilt);
  const look = forward.clone().multiplyScalar(Math.cos(basePitch));
  look.y = -Math.sin(basePitch);
  // Preview the landing without rotating the movement axes or overriding free look.
  if (away && !first && p.z > 13.14 && story.stage <= 14) {
    let weight = 0;
    for (const r of roofs.slice(0, -1))
      weight = Math.max(
        weight,
        1 - T.MathUtils.smoothstep(Math.abs(p.z - r.edge + 0.36), 0.72, 2.72),
      );
    weight *= shot.assist *
      T.MathUtils.smoothstep(-forward.z, 0.48, 0.95) *
      T.MathUtils.smoothstep(pitch, -0.2, 0.1);
    const readWind =
      T.MathUtils.smoothstep(p.z, 34.45, 36.15) *
      (1 - T.MathUtils.smoothstep(p.z, 39.8, 42));
    const panel = outer.crossing.open
      ? 1 - T.MathUtils.smoothstep(Math.abs(p.z - 16.45), 0.68, 2.35)
      : 0;
    const incline =
      pitch +
      weight * Math.max(0, 0.44 + 0.33 * panel - pitch) * (1 - readWind);
    aim.x -= 0.19 * weight * panel;
    aim.y += shot.assist * readWind * 0.24 * T.MathUtils.smoothstep(-forward.z, 0.5, 0.95);
    look.copy(forward).multiplyScalar(Math.cos(incline));
    look.y = -Math.sin(incline);
    aim.z -= (0.29 - 0.22 * panel) * weight;
    aim.y -= 0.06 * weight;
  }
  if (away && !first && story.stage === 16) {
    const focus = outer.search.focus;
    const weight =
      focus * shot.assist *
      T.MathUtils.smoothstep(-forward.z, 0.35, 0.9) *
      T.MathUtils.smoothstep(pitch, -0.2, 0.13);
    const tilt = pitch + weight * Math.max(0, 0.55 - pitch);
    aim.z -= 0.36 * weight;
    look.copy(forward).multiplyScalar(Math.cos(tilt));
    look.y = -Math.sin(tilt);
  }
  // Lean out only when deliberately looking down over a side parapet.
  if (away && p.z > 13.14 && pitch > 0.52) {
    const r = roofs[roofIndex(p.z)];
    const side = Math.sign(p.x - r.x),
      gap = r.w * 0.5 - Math.abs(p.x - r.x);
    const lean =
      T.MathUtils.smoothstep(pitch, 0.52, 1.08) *
      T.MathUtils.smoothstep(side * forward.x, 0.57, 0.96) *
      (1 - T.MathUtils.smoothstep(gap, 0.8, 1.88));
    aim.x += side * lean * (gap + 0.16 + (first ? 0 : zoom * Math.cos(pitch)));
    aim.y += lean * 0.4;
  }
  // Raise the line of sight above the next riser while descending.
  if (away && !first && p.z > 4.9 && p.z < 14.3) {
    const stairs =
      T.MathUtils.smoothstep(p.z, 4.9, 6.86) *
      (1 - T.MathUtils.smoothstep(p.z, 11.7, 14.3)) *
      T.MathUtils.smoothstep(-forward.z, 0.18, 0.84);
    aim.y += stairs * .32 * shot.assist;
    const angle = pitch + stairs * shot.assist * Math.max(0, .51 - pitch);
    look.copy(forward).multiplyScalar(Math.cos(angle));
    look.y = -Math.sin(angle);
  }
  // A deliberately downward look across the footbridge clears its truss.
  if (away && p.z < -13 && p.z > -23) {
    const side = Math.sign(forward.x);
    const lookOver =
      T.MathUtils.smoothstep(pitch, 0.21, 0.72) *
      T.MathUtils.smoothstep(Math.abs(forward.x), 0.6, 0.95) *
      T.MathUtils.smoothstep(-p.z, 13, 15) *
      T.MathUtils.smoothstep(p.z, -23, -21);
    aim.x +=
      side *
      lookOver *
      (1.76 - side * p.x + (first ? 0 : zoom * Math.cos(pitch)));
    aim.y += 1.27 * lookOver;
  }
  const narrow =
    flat.crouch ||
    (inAlley() &&
      alley.paper.disabled &&
      Math.abs(p.x + 1.48) < 0.48 &&
      Math.abs(p.z - 57.45) < 0.86 &&
      p.y < 0.15) ||
    (!away &&
      !story.story &&
      p.x < -2.28 &&
      Math.abs(p.z - 2.69) < 0.85 &&
      p.y < 0.2);
  hero.root.visible = !first && !narrow;
  if (first || narrow) {
    viewRange = narrow && !first ? .28 : 0;
    viewLift = 0;
    camera.position.copy(aim);
    camera.lookAt(aim.add(look));
  } else {
    // Ease toward the paws during a close interaction without changing movement axes.
    let dist = zoom + shot.radius;
    // Only assist a rear view at rest. Run the resulting shot through the
    // same wall and ceiling probes as normal gameplay.
    if (!shot.reduced && sim.motion.sampling > 0 && !streetCats.meet) {
      const rear = Math.cos(yaw - hero.root.rotation.y);
      const sniff = sim.motion.sampling * shot.assist *
        T.MathUtils.smoothstep(rear,.52,.97) *
        (1-T.MathUtils.smoothstep(sim.motion.speed,0,.8));
      const angle = T.MathUtils.lerp(basePitch,.38,sniff);
      const azimuth = yaw + sniff*.62;
      look.lerp(new V(-Math.sin(azimuth)*Math.cos(angle),-Math.sin(angle),
        -Math.cos(azimuth)*Math.cos(angle)),sniff).normalize();
      aim.y -= .106*sniff;
      dist = T.MathUtils.lerp(dist,Math.min(dist,1.72),sniff);
    }
    if (inAlley() && forward.z < -.5 && Math.abs(p.x + 1.48) < .48 && p.y < .15 && p.z > 58.3) {
      // Close in before the torn carton fills the camera.
      dist = T.MathUtils.lerp(.98, dist, T.MathUtils.smoothstep(p.z,58.31,59.54));
    }
    if (streetCats.meet) {
      const { c, start, end, blink } = streetCats.meet;
      const other = c.root.position.clone();
      other.y += 0.44 * c.root.scale.y;
      const span = other.distanceTo(p);
      const weight = shot.assist *
        T.MathUtils.smoothstep(t - start, 0, .62) *
        (1 - T.MathUtils.smoothstep(t, end - .64, end)) *
        (1 - T.MathUtils.smoothstep(span, 1.1, 1.85));
      // Select the side once. A departing companion must never swing
      // the shot across the player or drag the focus out of the lane.
      const a = Math.atan2(p.x-other.x,p.z-other.z);
      const side = (streetCats.meet.side ??= Math.sin(yaw-a)>=0?1:-1);
      const theta = yaw + weight * (streetCats.meet.arc ??= T.MathUtils.clamp(
        Math.atan2(Math.sin(a+side*1.37-yaw),Math.cos(a+side*1.37-yaw)), -.86,.86));
      const elevated = T.MathUtils.lerp(pitch, blink ? 0.28 : 0.17, weight);
      look.set(
        -Math.sin(theta) * Math.cos(elevated),
        -Math.sin(elevated),
        -Math.cos(theta) * Math.cos(elevated),
      );
      aim.lerp(other, 0.5 * weight);
      dist = T.MathUtils.lerp(dist, Math.max(blink ? 1.82 : 1.65, span*.98 / camera.aspect + .66), weight);
    }
    const claw = scratchAt && t - scratchAt < 2.12;
    const elapsed = claw ? t - scratchAt : cupFall ? t - cupFall : 10;
    const end = claw ? 2.12 : 1.97;
    if (elapsed < end && p.x > 3) {
      const weight =
        shot.assist * T.MathUtils.smoothstep(elapsed, 0, claw ? 0.46 : 0.32) *
        (1 - T.MathUtils.smoothstep(elapsed, end - 0.44, end));
      const side = claw
        ? new V(0.43, -0.29, p.z < -5.8 ? -0.85 : 0.85)
        : new V(-0.83, -0.58, 0.44);
      const targetYaw = Math.atan2(-side.x, -side.z);
      const theta =
        yaw +
        weight *
          Math.atan2(Math.sin(targetYaw - yaw), Math.cos(targetYaw - yaw));
      const angle = T.MathUtils.lerp(
        pitch,
        Math.asin(-side.normalize().y),
        weight,
      );
      look.set(
        -Math.sin(theta) * Math.cos(angle),
        -Math.sin(angle),
        -Math.cos(theta) * Math.cos(angle),
      );
      dist = T.MathUtils.lerp(dist, claw ? 1.43 : 1.53, weight);
      aim.y -= weight * (claw ? 0.12 : 0.18);
      aim.x += weight * (claw ? 0.255 : 0.12);
      if (!claw) {
        const follow = weight * T.MathUtils.smoothstep(elapsed, 0.26, 0.96);
        aim.z += weight * (sim.motion.table ? -0.38 : 0.27) - 0.27 * follow;
        aim.x += 0.246 * follow;
        aim.y -= follow * (sim.motion.table ? 0.465 : 0.107);
      }
    }
    // Against a wall the follow camera needs height to stay outside the cat.
    const ray = new T.Ray(aim, look.clone().negate());
    const limit = (length) => {
      for (const s of away ? outer.solids : solids) {
        if (
          s.disabled ||
          s.cameraPass ||
          (s.bridgeRail && aim.y > 1.12 && pitch > 0.34)
        )
          continue;
        const hit = ray.intersectBox(
          cameraBox.setFromCenterAndSize(
            center.set(s.x, s.y, s.z),
            size.set(s.w, s.h, s.d).addScalar(2 * (s.cameraMargin || 0)),
          ),
          cameraHit,
        );
        if (hit)
          length = Math.min(length, Math.max(0.09, hit.distanceTo(aim) - 0.1));
      }
      return length;
    };
    if (away && p.z > 51 && ray.direction.z > 0) {
      const wall = Math.max(0.7, (55.83 - p.z) / ray.direction.z);
      dist = T.MathUtils.lerp(
        dist,
        Math.min(dist, wall),
        T.MathUtils.smoothstep(p.x + ray.direction.x * wall, -0.25, 0.78),
      );
    }
    const available = limit(dist);
    const clearance = Math.min(dist, p.z > 7.6 || p.z < -8.7 ? 1.65 : 1.18);
    if (available < clearance) {
      const raised = ray.direction.clone();
      const angle = Math.max(
        Math.asin(raised.y),
        Math.acos(
          Math.min(1, (available * Math.hypot(raised.x, raised.z)) / clearance),
        ),
      );
      raised.y = 0;
      raised.normalize().multiplyScalar(Math.cos(angle));
      raised.y = Math.sin(angle);
      const previous = ray.direction;
      ray.direction = raised;
      dist = limit(clearance);
      if (dist < available) {
        ray.direction = previous;
        dist = available;
      }
    } else dist = available;
    // Move in immediately. Re-test the sightline while releasing the raised camera.
    // Recover along the shot's own azimuth, including close interactions.
    const requested = Math.asin(-look.y);
    const lift = Math.max(0, Math.asin(ray.direction.y) - requested);
    viewLift = Math.max(lift, T.MathUtils.damp(viewLift, lift, 10, frame));
    if (viewLift > lift + 0.001) {
      const a = Math.min(1.555, requested + viewLift);
      ray.direction.set(-look.x,0,-look.z).normalize().multiplyScalar(Math.cos(a));
      ray.direction.y = Math.sin(a);
      dist = limit(dist);
    }
    viewRange = viewRange
      ? Math.min(dist, T.MathUtils.damp(viewRange, dist, 9, frame))
      : dist;
    dist = viewRange;
    if (dist < 0.48 && !flat.escaping) hero.root.visible = false;
    camera.position.copy(ray.at(dist, new V()));
    camera.lookAt(aim);
  }
  if (story.story && !away) {
    setPorchView(camera.position, p);
    clearSight(camera.position, p);
    flat.view(camera, p, t, first, shot.assist);
  }
  if (curtain && away) {
    hero.root.visible = true;
    meadowView(
      outer.dawnRun.ending,
      camera,
      p,
      others[0].root,
      outer.dawnRun.nap,
      shot.reduced,
    );
  }
  if (!away) room.setView(camera.position, p);
  if (away) outer.grassDetail(camera, canvas.domElement.height);
  selectCrowd(camera, canvas.domElement.height);
  renderView(away ? outer.scene : scene, camera);
}
// Prime the actual materials (including reflection passes and fur) behind
// the title. No simulation steps, audio or chapter events run during this pass.
async function prepareViews() {
  const probe = camera.clone();
  const target = new T.WebGLRenderTarget(64, 40, {
    type: canvas.extensions.has("EXT_color_buffer_float")
      ? T.HalfFloatType
      : T.UnsignedByteType,
  });
  const preview = async (world, x, y, z) => {
    details.update(world, z, true);
    await new Promise((resolve) => setTimeout(resolve, 16));
    probe.position.set(x, y, z);
    probe.lookAt(0, y - 0.6, z - 5);
    canvas.setRenderTarget(target);
    canvas.render(world, probe);
    canvas.setRenderTarget(null);
  };
  try {
    $("#loading").textContent = "路地と横丁の灯りを準備中…";
    switchMap(false);
    const point = new V(0, 0, extension + 30);
    setHousing(true, streetSim, point);
    setMarket(true, streetSim, point);
    hero.root.position.copy(point);
    // Submit programs as a batch before the first draw touches uniforms.
    // Only warm objects seen from the entrance. Avoid creating hidden
    // apartment and side-room variants simply because they share a scene.
    if (canvas.extensions.has("KHR_parallel_shader_compile")) {
      probe.position.set(0, 1, point.z + 2);
      probe.lookAt(0, .4, point.z - 5);
      details.update(scene, probe.position.z, true);
      probe.updateMatrixWorld();
      scene.updateMatrixWorld();
      const frustum = new T.Frustum().setFromProjectionMatrix(
        new T.Matrix4().multiplyMatrices(probe.projectionMatrix, probe.matrixWorldInverse),
      );
      // compile() visits descendants even if hidden. Supply only the draw
      // list, leaving scene ownership and target-scene lighting intact.
      const batch = new T.Group();
      batch.traverse = (visit) => scene.traverseVisible((o) => {
        if ((o.isMesh || o.isLine || o.isPoints) && o.layers.test(probe.layers)
          && (!o.frustumCulled || frustum.intersectsObject(o))) visit(o);
      });
      canvas.setRenderTarget(target);
      const pending = canvas.compileAsync(batch, probe, scene);
      canvas.setRenderTarget(null);
      await pending;
    }
    await preview(scene, 0, 1, point.z + 2);
    point.z = 19;
    setHousing(true, streetSim, point);
    await preview(scene, 1, 2.9, 5);
    setHousing(false, streetSim, point);
    setMarket(false, streetSim, point);
    hero.root.position.set(0, 0, 7.3);
    // Exercise the full-size HDR target and diffusion shader once while
    // the opaque title is still covering the canvas.
    probe.position.set(0, 1, 9);
    probe.lookAt(0, 0.4, 4);
    details.update(scene, 9, false);
    renderView(scene, probe);
  } finally {
    canvas.setRenderTarget(null);
    target.dispose();
  }
}
async function start() {
  sim = await setup();
  streetSim = sim;
  outer = hinterland();
  food = dishes(scene, outer.scene);
  const finishSurfaces = surfaceFinish(canvas);
  hideout = await hideaways(finishSurfaces);
  side = detours($, scene, outer.scene, say, tone, catSound, enterRoom);
  $("#wander").hidden = !finished();
  pickups = bells(scene, outer.scene, $, story, say, tone);
  skyCycle = atmosphere(scene, outer.scene);
  const home = scene.getObjectByName("Asanagi").clone();
  home.getObjectByName("Skyline").removeFromParent();
  const lights = [];
  home.traverse((o) => {
    if (o.isLight) lights.push(o);
  });
  for (const l of lights) l.removeFromParent();
  home.visible = true;
  home.position.z += shift;
  outer.scene.add(home);
  outerSim = await setup(outer.solids);
  for (const [world, bodies] of [[scene, solids], [outer.scene, outer.solids]]) {
    const surfaces = receivers(bodies, world === outer.scene);
    world.userData.receivers = surfaces;
    world.userData.bases = surfaces.filter(b =>
      !b.tread && !b.cameraPass && (!b.dynamic || b.support) &&
      b.w > .28 && b.w < 2.3 && b.d > .24 && b.d < 2.6 &&
      b.h > .18 && (b.support || (Math.abs(b.y - b.h/2) < .05 &&
        (world === outer.scene || b.z >= 10))));
    world.userData.localSupports = localSupports(surfaces);
  }
  streetPrints = pawprints(scene);
  rainPrints = pawprints(outer.scene, p => p.z < 10 && p.z > -13 &&
    !sheltered(p.z) && !underAwning(p));
  details = await scenery(scene, outer.scene, hideout.scene);
  finishSurfaces(hideout.scene);
  finishSurfaces(scene);
  finishSurfaces(outer.scene);
  prepareRoute = routeAssets(loadLane, outer.loadDawn, outer.loadTrain, finishSurfaces, {
    canPrefetchValley: () => !mobile || streetReleased,
    async housing(finish) {
      const facade = await loadHousing(finish);
      skyCycle.register(facade);
      home.add(facade.clone());
    },
    async skyline(finish) {
      skyCycle.register(await loadSkyline(finish));
    },
    room: room.load,
  });
  performance.mark("views-start");
  await Promise.all([prepareViews(), prepareRoute.resume(story.resumeStage)]);
  performance.measure("initial-views","views-start");
  $("#notice").textContent = "";
  $("#loading").textContent = "";
  $("#titleBook").disabled = $("#demo").disabled = $("#story").disabled = false;
  let last = performance.now(),
    carry = 0;
  let resumed = false, waiting = false;
  function interrupt() {
    clearInputs();
    resumed = true;
    pixels.reset();
  }
  document.addEventListener("visibilitychange", () => {
    interrupt();
    if (document.hidden) story.saveLife();
  });
  document.addEventListener("freeze", interrupt);
  document.addEventListener("resume", interrupt);
  window.addEventListener("pagehide", interrupt);
  window.addEventListener("pageshow", interrupt);
  window.addEventListener("orientationchange", interrupt);
  canvas.setAnimationLoop((now) => {
    if (document.hidden || lost) {
      last = now;
      return;
    }
    if (due && !resumed && !due(now)) return;
    if (resumed) {
      last = now;
      resumed = false;
    }
    mixSound();
    if (story.active && !menu.open && $("#finale").hidden) {
      if (!prepareRoute(story.story ? story.stage : -1, now, sim.p.z)) {
        if (!waiting) clearInputs();
        waiting = true;
        $("#notice").textContent = "次の景色を読み込んでいます。通信が戻ると自動で再開します。";
        last = now;
        return;
      }
      if (waiting) {
        waiting = false;
        $("#notice").textContent = "";
        pixels.reset();
        last = now;
      }
      if (pixels.sample(now - last)) resize();
      carry += Math.min(0.1, (now - last) / 1000);
      while (carry >= 1 / 90 && $("#finale").hidden) {
        update(1 / 90);
        if (inside) {
          carry -= 1 / 90;
          continue;
        }
        const hour = skyCycle.step(
          story.exploring
            ? skyStage(sim.p, story.stage)
            : story.story
              ? story.stage
              : -1,
          sim.p,
          1 / 90,
        );
        room.setTime(hour);
        story.hud(hour);
        carry -= 1 / 90;
      }
      if (inside) {
        roomView();
        showSenses(hideout.sim.p);
        last = now;
        return;
      }
      if (story.exploring) {
        $("#tag").textContent = "自由探索　・　" + stop[0];
        $("#goal").textContent = mobile
          ? "肉球 → 旅の手帳 → 寄り道"
          : "L　寄り道と行き先";
        $("#bearing").style.visibility = "hidden";
      } else $("#bearing").style.visibility = "";
      side.update(
        sim.p,
        away,
        !sleep && freeToRest(),
        t,
        story.story && !curtain,
      );
      pickups.update(sim.p, away, t, !sleep && freeToRest() && !side.playing);
      draw();
      showSenses(sim.p);
    } else pixels.reset();
    last = now;
  });
}
const startup = start();
if (location.protocol === "file:") $("#offline").textContent = "オフライン版";
else if (import.meta.env.PROD && "serviceWorker" in navigator) {
  const status = $("#offline");
  status.textContent = "オフライン用に保存中…";
  navigator.serviceWorker
    .register("./sw.js")
    .then(async (reg) => {
      const worker = reg.installing || reg.waiting;
      if (worker && worker.state !== "activated") {
        await new Promise((resolve, reject) => {
          const check = () => {
            if (worker.state === "activated") resolve();
            if (worker.state === "redundant")
              reject(Error("Service Worker update failed"));
          };
          worker.addEventListener("statechange", check);
          check();
        });
      }
      const active = reg.active || (await navigator.serviceWorker.ready).active;
      // Avoid competing with interactive startup for bandwidth and memory.
      await startup;
      const channel = new MessageChannel();
      const timer = setTimeout(() => {
        status.textContent = "オンラインでプレイ中";
        channel.port1.close();
      }, 180000);
      channel.port1.onmessage = (event) => {
        clearTimeout(timer);
        status.textContent = event.data.ready
          ? "オフラインでプレイできます"
          : "オンラインでプレイ中（オフライン保存は未完了）";
        channel.port1.close();
      };
      active.postMessage("CACHE_OFFLINE", [channel.port2]);
    })
    .catch(() => {
      status.textContent = "オンラインでプレイ中";
    });
}
