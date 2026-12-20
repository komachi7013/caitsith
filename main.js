import { atmosphere } from "./journey/atmosphere.js";
import { sheltered } from "./street/underpass.js";
import roofs from "./street/roofs.json";
import { shift, roofIndex } from "./street/skyline.js";
import { setPorchView } from "./street/housing.js";
import { evening } from "./journey/night.js";
import {
  extension,
  homeRoute,
  stairs,
  onSteps,
  stepHeight,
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
  ball,
  box,
  group,
} from "./world.js";
import { setup } from "./physics.js";
import {
  cook,
  resident,
  animatePeople,
  snack,
  react,
  resetReactions,
} from "./people.js";
import { coats } from "./coat.js";
import { neighborhood } from "./strays/alley.js";
import { region, landscape } from "./music/landscape.js";
import { busker } from "./music/busker.js";
import { vocalize } from "./strays/voice.js";
const $ = (s) => document.querySelector(s);
const canvas = new T.WebGLRenderer({ antialias: !mobile });
canvas.shadowMap.enabled = true;
canvas.shadowMap.type = T.PCFSoftShadowMap;
document.body.prepend(canvas.domElement);
const camera = new T.PerspectiveCamera(65, 1, 0.025, 95);
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  canvas.setPixelRatio(
    mobile
      ? Math.min(1.25, 1000 / Math.max(innerWidth, innerHeight))
      : Math.min(devicePixelRatio, 1.6),
  );
  canvas.setSize(innerWidth, innerHeight);
}
resize();
onresize = resize;
canvas.domElement.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  $("#notice").textContent = "描画を再開しています…";
});
canvas.domElement.addEventListener("webglcontextrestored", () =>
  location.reload(),
);
import { alleyCamera } from "./street/lighting.js";
const renderView = alleyCamera(canvas);
import { createHero } from "./hero.js";
const hero = await createHero();
const streetCats = await neighborhood();
const others = streetCats.cats;
const gift = snack();
gift.visible = false;
const story = chapter($, streetCats, cook, resident, say);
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
  story.begin(mode, fresh);
  if (!effectsChosen) setEffects(mode === "story");
  unlockAudio();
  document.body.classList.remove("lobby");
  clearInputs();
  first = false;
  zoom = 2.14;
  $("#view").classList.remove("active");
  can.position.z = 5.43;
  canSpeed = 0;
  hunger = 35;
  tired = 15;
  wet = 0;
  noticeEnd = callEnd = 0;
  $("#notice").textContent = "";
  onkeydown({ code: "KeyR" });
  story.intro();
}
function title() {
  menu.close();
  clearInputs();
  story.begin("");
  $("#finale").hidden = true;
  document.body.classList.add("lobby");
}
$("#demo").onclick = () => begin("demo");
$("#story").onclick = () => begin("story");
$("#fresh").onclick = () => {
  if (confirm("保存した進行を消して第１章から始めますか？"))
    begin("story", true);
};
$("#backTitle").onclick = $("#return").onclick = title;
$("#retry").onclick = () => {
  menu.close();
  onkeydown({ code: "KeyR" });
};
$("#roam").onclick = () => {
  $("#finale").hidden = true;
  clearInputs();
};

const { cup, scars } = room;
const can = meshCan();
function meshCan() {
  let g = group(0.66, 0.073, 5.43);
  for (let i = -1; i <= 1; i++)
    ball(
      i === 0 ? 0xe42e24 : 0xc6c6d6,
      i * 0.089,
      0,
      0,
      i ? 0.018 : 0.129,
      0.073,
      0.073,
      g,
    );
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
  const catShadows = [hero, ...others].map(() => shadow(0, 0, 0.74, 1.29, 0.7));
  const paws = hero.feet.map(() => shadow(0, 0, 0.17, 0.21, 0.6));
  movingShadows.push(...catShadows.slice(0, 2), ...paws);
  return (ground) => {
    [hero, ...others].forEach((cat, i) => {
      const p = cat.root.position,
        obj = catShadows[i];
      const floor = i === 0 ? ground : cat.floor;
      const height = Math.max(0, p.y - floor);
      obj.position.set(p.x, floor + 0.004, p.z);
      obj.rotation.y = cat.root.rotation.y;
      const size = (1 + height * 0.61) * cat.root.scale.x;
      obj.scale.set(0.74 * size, 1, 1.33 * size);
      obj.material.opacity = 0.77 * Math.exp(-height * 2.8);
    });
    hero.feet.forEach((foot, i) => {
      const obj = paws[i];
      foot.getWorldPosition(obj.position);
      obj.material.opacity =
        0.69 * Math.exp(-Math.max(0, obj.position.y - ground - 0.031) * 23);
      obj.position.y =
        (sim.motion.stair ? stepHeight(obj.position.z) : ground) + 0.005;
      obj.rotation.y = hero.root.rotation.y;
    });
  };
}
const shade = contactShadows();
const streetTime = evening(scene, solids);
let curtain = 0;
let skyCycle,
  exitAt = 0,
  viewTime = 0,
  viewRange = 0,
  viewHeight = 0,
  viewLift = 0;
const cameraBox = new T.Box3(),
  cameraHit = new V(),
  center = new V(),
  size = new V();
let streetSim,
  outerSim,
  outer,
  away = false;
function switchMap(outside) {
  curtain = 0;
  away = outside;

  sim = away ? outerSim : streetSim;
  const next = away ? outer.scene : scene;
  $("#retry").textContent = story.story ? "再開地点へ" : "出発地点へ";
  next.add(hero.root, others[0].root, ...movingShadows);
}
function useTrail(code) {
  const option = outer.action(sim.p, story.stage);
  if (!option) return;
  if (
    (code === "KeyQ" && story.stage !== 19) ||
    (code === "KeyF" && ![16, 20].includes(story.stage))
  )
    return;
  if (story.stage === 15) {
    wet = 0;
    actionEnd = t + 0.65;
  } else if (story.stage === 17) {
    actionEnd = t + 0.52;
    tone(884, 0.42, 1320);
  } else if (story.stage === 19) {
    if (code !== "KeyQ") {
      callEnd = t + 0.58;
      catSound(510, 0.61);
    }
    outer.call();
    catSound(465, 0.43, others[0].root.position);
  } else if ([16, 20].includes(story.stage)) {
    actionEnd = t + 0.39;
  } else if (story.stage === 22) {
    catSound(54, 1.4);
    tone(440, 0.63, 660);
    if (!curtain) {
      curtain = t;
      actionEnd = t + 2.38;
      clearInputs();
      first = false;
      $("#view").classList.remove("active");
    }
    return;
  }
  story.advance();
}
function updateTrail(p, dt) {
  if (curtain) {
    const u = 1 - Math.exp(-dt * 4);
    yaw += Math.atan2(-Math.sin(yaw), Math.cos(yaw)) * u;
    pitch += (0.108 - pitch) * u;
    hero.root.rotation.y +=
      Math.atan2(
        -Math.sin(hero.root.rotation.y),
        Math.cos(hero.root.rotation.y),
      ) * u;
    zoom += (2.25 - zoom) * u;
    if (t - curtain >= 2.3) {
      story.advance();
      curtain = 0;
      actionEnd = 0;
    }
  }
  outer.step(
    p,
    story.stage,
    dt,
    sim,
    others[0],
    curtain || (story.stage === lastStage && $("#finale").hidden === false),
  );
  if (
    (story.stage >= 11 &&
      story.stage <= 13 &&
      !sim.motion.air &&
      roofIndex(p.z) >= (story.stage - 10) * 2) ||
    (story.stage === 14 && p.z < 6.16) ||
    (story.stage === 18 && p.z < -23.45) ||
    (story.stage === 21 && p.z < -46.5)
  )
    story.advance();

  wet = T.MathUtils.clamp(
    wet + dt * (p.z < 9 && p.z > -13 && !sheltered(p.z) ? 6 : -3),
    0,
    100,
  );
  const m = sim.motion;
  m.nod = actionEnd > t ? 0.25 : 0;
  m.swat =
    story.stage === 18 && actionEnd > t
      ? Math.sin(((actionEnd - t) * Math.PI) / 0.52) ** 2
      : 0;
  hero.animate(t, m.speed, sleep, wet / 100, false, false, callEnd > t, m, dt);
  let floor = 0;
  for (const b of outer.solids)
    if (
      !b.disabled &&
      b.top < p.y + 0.045 &&
      Math.abs(p.x - b.x) < b.w / 2 &&
      Math.abs(p.z - b.z) < b.d / 2
    )
      floor = Math.max(floor, b.top);
  shade(floor);
  if (story.stage < lastStage) travelGoal($, p, yaw, story.stage);
  else {
    $("#tag").textContent = "都会を脱出した";
    $("#goal").textContent = "朝日ヶ丘　自由探索";
  }
  if (t > noticeEnd) $("#notice").textContent = "";
  const option = curtain ? "" : outer.action(p, story.stage);
  const prompt = option
    ? (mobile
        ? ""
        : story.stage === 19
          ? "Q　"
          : [16, 20].includes(story.stage)
            ? "F　"
            : "E　") + option
    : story.stage === 18 && p.z < -14 && p.z > -21
      ? "左右を見下ろすと、月見川が見える"
      : story.stage <= 13
        ? "黄色い縁から前へジャンプ"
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
  sleep = false,
  hunger = 35,
  tired = 15,
  wet = 0;
let t = 0,
  noticeEnd = 0,
  actionEnd = 0,
  callEnd = 0,
  escaped = 0,
  won = false,
  cupFall = 0,
  canSpeed = 0;
const music = busker($("#music"));
let ambience;
function mixSound() {
  if (!audio) return;
  const active = story.active && !document.hidden;
  const duck = !muted && t < callEnd;
  const r = region(sim.p, away, !story.story);
  music.listen(r, duck, active, menu.open);
  ambience(
    r,
    sim.p,
    yaw,
    away ? outer : null,
    active && !menu.open && !muted,
    duck,
  );
}
document.addEventListener("visibilitychange", mixSound);
let audio,
  effects,
  muted = true,
  effectsChosen = false;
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
  effectsChosen = true;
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
function catSound(hz, len, position) {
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
  first = !first;
  hero.root.visible = !first;
  $("#view").classList.toggle("active", first);
  say(first ? "猫の目線" : "三人称視点", 1);
}
function openMenu() {
  if (menu.open) return menu.close();
  keys.clear();
  jump = false;
  drag = false;
  $("#condition").textContent =
    "空腹 " +
    Math.round(hunger) +
    "%　眠気 " +
    Math.round(tired) +
    "%　濡れ " +
    Math.round(wet) +
    "%";
  clearInputs();
  menu.showModal();
}
$("#sound").onclick = toggleSound;
$("#music").onclick = toggleMusic;
$("#view").onclick = toggleView;
$("#help").onclick = openMenu;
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
  story.event(8);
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
function target() {
  let { x, y, z } = sim.p;
  if (streetCats.meet) return "";
  if (story.story && story.stage === 9 && near(resident, 2.9))
    return "住人に鳴きかける";
  const indoor = apartmentAction(x, y, z);
  if (indoor) return indoor;
  if (
    story.story &&
    story.stage === 4 &&
    streetCats.target(sim.p, t, story.preferred).endsWith("ハチ")
  )
    return "魚を渡す　・　ハチ";

  if (story.story && [2, 5, 6, 10].includes(story.stage)) {
    const interaction = streetCats.target(sim.p, t, story.preferred);
    if (interaction.endsWith(story.preferred)) return interaction;
  }
  if (near(can, 1.04) && (!story.story || (story.stage === 1 && !story.rolled)))
    return "空き缶を転がす";
  if (near(cook, 1.65) && (!story.story || story.stage !== 6))
    return "ごはんをもらう";
  const catAction =
    !sim.motion.air &&
    !sim.motion.load &&
    actionEnd <= t &&
    streetCats.target(sim.p, t, story.preferred);
  if (catAction) return catAction;
  if (
    y < 1 &&
    ((x < -0.8 && Math.abs(z - 6.69) < 1.15) ||
      (x > 1 && Math.abs(z - 2.86) < 1.1))
  )
    return "爪をとぐ";
  return "";
}
function interact() {
  const a = target();
  if (!a) return;
  sleep = false;
  if (a.startsWith("住人")) {
    onkeydown({ code: "KeyQ" });
    keys.delete("KeyQ");
    return;
  }
  if (a.startsWith("爪")) {
    actionEnd = t + 1.6;
    tone(120, 0.26, 60, "sawtooth");
    say("バリバリ…");
  }
  if (a.startsWith("空")) {
    story.roll();
    canSpeed = 3;
    tone(790, 0.3, 420);
  }
  if (a.startsWith("ご")) {
    hunger = 0;
    react("food", t);
    say("「ほら、お魚だよ」");
    tone(320, 0.4, 230);
    story.event(3);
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
  if (a.includes("　・　")) {
    streetCats.interact(sim.p, t, story.preferred);
    if (streetCats.meet && a.startsWith("魚を渡す"))
      streetCats.meet.share = true;
  }
}
onkeydown = (e) => {
  if (!story.active || !$("#finale").hidden) return;
  if (curtain && e.code !== "KeyR") return;
  if (e.code === "KeyH" && !e.repeat) {
    openMenu();
    return;
  }
  if (menu.open || !sim) return;
  if (e.code === "Space") e.preventDefault();
  keys.add(e.code);
  if (e.repeat) return;
  if (e.code === "KeyN") {
    toggleMusic();
    return;
  }
  if (!e.metaKey && !e.ctrlKey && !e.altKey) unlockAudio();
  switch (e.code) {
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
    case "KeyZ":
      sleep = !sleep;
      say(sleep ? "すやすや…　 Z で起きる" : "よく眠れた", 2);
      break;
    case "KeyE":
      if (away) {
        useTrail(e.code);
        break;
      }
      interact();
      break;
    case "KeyQ":
      if (!effectsChosen) toggleSound();
      react("voice", t);
      callEnd = t + 0.58;
      sleep = false;
      catSound(510, 0.61);
      if (away) {
        useTrail(e.code);
        break;
      }
      if (story.call(sim.p)) {
        exitAt = t + 0.64;
        break;
      }
      if (streetCats.call(sim.p, t)) break;
      if (near(resident, 2.9)) {
        if (!story.story) escaped = t + 2;
        say("「どこから入ったの？」");
      } else if (near(cook, 3)) say("「おなかすいたのかい？」");

      break;
    case "KeyF":
      if (
        away &&
        [16, 20].includes(story.stage) &&
        outer.action(sim.p, story.stage)
      ) {
        useTrail(e.code);
        break;
      }
      if (story.story) {
        say(story.hint());
        break;
      }
      say(
        sim.p.y > 2
          ? "窓の奥から、人間の匂いがする"
          : sim.p.z > 1
            ? "路地の左奥から焼き魚の匂い…"
            : "右の室外機に黒猫の匂いが残っている",
      );
      break;
    case "KeyB":
      if (story.story) {
        say(story.stage === 7 ? homeRoute(sim.p).text : story.hint());
        break;
      }
    case "KeyR":
      switchMap(story.stage >= 11);
      won = false;
      $("#tag").textContent = "目標";
      $("#goal").textContent = "室外機を伝って屋上へ";
      room.reset();
      resetReactions();
      streetCats.reset(
        e.code === "KeyB" || story.stage >= 7,
        story.stage >= 3,
        story.story,
      );
      approach = null;
      actionEnd = cupFall = scratchAt = 0;
      clink = jump = false;
      sim.motion.swat = 0;
      sim.reset();
      if (away) {
        outer.restore(sim, story.stage);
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
            extension + [40.3, 40.3, 31.5, 26, 30, 21.7, 16][story.stage],
          );
        setHousing(story.story, sim, sim.p);
        setMarket(story.story, sim, sim.p);
        cook.position.set(
          story.story ? -3.17 : -2,
          0,
          story.story ? extension + 23.75 : -2.17,
        );
        can.visible = !story.story || story.stage <= 1;
      }
      if (sleep) pitch = 0.48;
      else if (story.story && story.stage <= 6) pitch = 0.045;
      if (story.stage <= 1) {
        story.resetCan();
        can.position.z = story.story ? extension + 38.43 : 5.43;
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
      if (e.code === "KeyB") {
        sim.p.set(2.37, 2.515, -5.29);
        hero.root.rotation.y = yaw = -Math.PI / 2;
        pitch = 0.115;

        say("203号室　奥の低い棚から登ってみよう", 3);
      }
      skyCycle.reset(story.story ? story.stage : -1, sim.p, story.hour);
      viewRange = exitAt = viewLift = 0;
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
  t += dt;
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
  if (tired > 78) speed *= 0.78;
  if (sleep || actionEnd > t) speed = 0;
  const locked = approach || actionEnd > t || streetCats.meet;
  if (locked) {
    sleep = jump = false;
    dir.set(0, 0, 0);
  }
  if (approach) speed = stepToFurniture();

  const { p } = sim;
  // Let the player take over the return through the open window at any time.
  if (exitAt && (dir.lengthSq() || jump || locked || sleep || away)) exitAt = 0;
  if (exitAt && t >= exitAt) {
    const align = p.x > 3.84 && (p.z < -5.72 || p.z > -5.12);
    dir.set(align ? 0 : 2.29 - p.x, 0, -5.26 - p.z);
    const distance = dir.length();
    if ((!align && distance < 0.07) || t > exitAt + 4.5) {
      dir.set(0, 0, 0);
      exitAt = 0;
    } else {
      speed = Math.min(2.18, distance * 9);
      dir.normalize();
    }
  }
  const facing = streetCats.meet
    ? Math.atan2(
        p.x - streetCats.meet.c.root.position.x,
        p.z - streetCats.meet.c.root.position.z,
      )
    : locked
      ? (approach?.angle ?? hero.root.rotation.y)
      : dir.lengthSq()
        ? Math.atan2(-dir.x, -dir.z)
        : first
          ? yaw
          : hero.root.rotation.y;
  const angle = facing - hero.root.rotation.y;
  const turn = Math.atan2(Math.sin(angle), Math.cos(angle));
  hero.root.rotation.y += turn * (1 - Math.exp(-dt * 16));
  if (Math.abs(turn) > 1.57 && !locked && !sim.motion.air) speed = 0;
  sim.move(dir, speed, jump, dt, hero.root.rotation.y);
  if (!away && !streetCats.meet) {
    for (const c of others) {
      const other = c.root.position;
      if (c.root.visible && Math.abs(p.y - other.y) < 0.35)
        sim.separate(
          other,
          c.profile.name === "ハチ" ? 0.72 : 0.88,
          hero.root.rotation.y,
        );
    }
  }
  if (away && story.stage >= 19) {
    const guide = others[0].root.position;
    if (!curtain && Math.abs(guide.y - p.y) < 0.61) {
      const clearance = story.stage === lastStage ? 0.64 : 1.15;
      sim.separate(guide, clearance, hero.root.rotation.y);
    }
  }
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
  sim.motion.swat = cupFall
    ? Math.sin(Math.PI * Math.min(1, (t - cupFall) / 0.52)) ** 2
    : 0;
  if (away) {
    updateTrail(p, dt);
    return;
  }
  streetCats.update(p, t, dt, sim.motion, catSound, say, story.follow);
  hero.animate(
    t,
    sim.motion.speed,
    sleep,
    wet / 100,
    actionEnd > t && (!cupFall || t > cupFall + 0.65),
    tired > 70,
    callEnd > t || hunger > 75,
    sim.motion,
    dt,
  );
  let ground = 0;
  for (let s of solids)
    if (
      !s.disabled &&
      s.top < p.y + 0.05 &&
      Math.abs(p.x - s.x) < s.w / 2 &&
      Math.abs(p.z - s.z) < s.d / 2
    )
      ground = Math.max(ground, s.top);
  if (ground === 2.5 && p.x > 3.07) ground = 2.507;
  shade(ground);
  if (!story.story && p.x < -2.28 && Math.abs(p.z - 2.69) < 0.85 && p.y < 0.2)
    hero.root.scale.y = 0.73;
  else hero.root.scale.y = 1;
  const puddle = updateRoad(t, p, sim.motion.speed);
  wet = T.MathUtils.clamp(wet + dt * (puddle ? 61 : sleep ? -14 : -2), 0, 100);
  hunger = Math.min(100, hunger + dt * 0.37);
  tired = T.MathUtils.clamp(
    tired + dt * (sleep ? -17 : 0.25 + dir.length() * speed * 0.54),
    0,
    100,
  );
  setHousing(story.story, sim, p, t);
  setMarket(story.story, sim, p, t);
  animatePeople(p, t, dt, story.story);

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
      react("noise", t);
      tone(1240, 0.24, 850);
      tone(2060, 0.13, 1740);
      say("カラン！　「こらっ、出ていきなさい！」");
      if (!story.story) escaped = t + 2.15;
    }
  }
  if (escaped && t > escaped) {
    if (p.x > 3) {
      p.set(2.29, 2.54, -5.26);
      approach = null;
      actionEnd = 0;
      sleep = false;
      say("ベランダに戻された");
    }
    escaped = 0;
  }
  can.position.z = Math.max(-7, can.position.z - canSpeed * dt);
  can.rotation.x -= canSpeed * dt * 11;
  canSpeed = Math.max(0, canSpeed - dt * 2);
  gift.visible = false;
  const meeting = streetCats.meet;
  if (meeting?.share) {
    const u = T.MathUtils.smoothstep(t - meeting.start, 0, 0.98);
    gift.position.copy(p).lerp(meeting.c.root.position, 0.38 + 0.25 * u);
    gift.position.y += 0.055 + 0.19 * (1 - u);
    gift.rotation.y = hero.root.rotation.y;
    gift.scale.setScalar(
      1 - T.MathUtils.smoothstep(t - meeting.start, 1, 1.55),
    );
    gift.visible = true;
  }
  streetTime(story.story ? story.stage : -1, streetSim, dt);
  if (story.story) {
    if (story.stage === 0 && pitch > 0.045 && !drag && p.z < extension + 40.28)
      pitch = T.MathUtils.damp(pitch, 0.045, 10, dt);
    story.progress(p, yaw, t, can);

    if (story.stage === 11) {
      const guide = others[0].root.position.clone(),
        heading = others[0].root.rotation.y;
      streetCats.reset(true, true, true);
      switchMap(true);
      outer.restore(sim, 11);
      sim.p.set(p.x, p.y, p.z + shift);
      sim.checkpoint();
      hero.root.position.copy(sim.p);
      others[0].root.rotation.y = heading;
      others[0].root.position.set(guide.x, guide.y, guide.z + shift);
      approach = null;
      outer.step(sim.p, 11, dt, sim, others[0], false);
      shade(4.4);
      return;
    }
  }
  if (!story.story && !won && p.z < -8.8 && p.y >= 4.39 && ground >= 4.39) {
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
  let a = target(),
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
                ? "<kbd>WASD</kbd> 移動　 <kbd>Space</kbd> ジャンプ　 <kbd>Q</kbd> 鳴く"
                : "";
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
    $("#nap").textContent = sleep ? "起きる" : "眠る";
  }
  if ($("#hint").innerHTML !== hint) $("#hint").innerHTML = hint;
}
let zoom = 2.14;
canvas.domElement.onwheel = (e) => {
  e.preventDefault();
  zoom = T.MathUtils.clamp(zoom + e.deltaY * 0.002, 1.1, 4);
};
function draw() {
  let p = sim.p,
    aim = p.clone();
  const frame = Math.min(0.1, Math.max(0, t - viewTime));
  viewTime = t;
  const targetY = sim.motion.stair ? hero.root.position.y : p.y;
  viewHeight =
    first ||
    !viewRange ||
    sim.motion.air ||
    Math.abs(targetY - viewHeight) > 0.32
      ? targetY
      : T.MathUtils.damp(viewHeight, targetY, 17, frame);
  aim.y = viewHeight + (sleep ? 0.28 : 0.48);
  const look = forward.clone().multiplyScalar(Math.cos(pitch));
  look.y = -Math.sin(pitch);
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
    aim.y += stairs * 0.61;
    const angle = pitch + stairs * Math.max(0, 0.37 - pitch);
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
    !away &&
    !story.story &&
    p.x < -2.28 &&
    Math.abs(p.z - 2.69) < 0.85 &&
    p.y < 0.2;
  hero.root.visible = !first && !narrow;
  if (first || narrow) {
    viewRange = viewLift = 0;
    camera.position.copy(aim);
    camera.lookAt(aim.add(look));
  } else {
    // Ease toward the paws during a close interaction without changing movement axes.
    let dist = sleep ? 3 : zoom;
    if (streetCats.meet) {
      const { c, start, end, blink } = streetCats.meet;
      const other = c.root.position.clone();
      other.y += 0.44 * c.root.scale.y;
      const weight =
        T.MathUtils.smoothstep(t - start, 0, 0.55) *
        (1 - T.MathUtils.smoothstep(t, end - 0.48, end));
      const a = Math.atan2(p.x - other.x, p.z - other.z);
      const side = (streetCats.meet.side ??= Math.sin(yaw - a) >= 0 ? 1 : -1);
      const theta =
        yaw +
        weight *
          Math.atan2(
            Math.sin(a + side * 1.37 - yaw),
            Math.cos(a + side * 1.37 - yaw),
          );
      const elevated = T.MathUtils.lerp(pitch, blink ? 0.28 : 0.17, weight);
      look.set(
        -Math.sin(theta) * Math.cos(elevated),
        -Math.sin(elevated),
        -Math.cos(theta) * Math.cos(elevated),
      );
      aim.lerp(other, 0.5 * weight);
      dist = T.MathUtils.lerp(dist, blink ? 1.68 : 1.32, weight);
    }
    const claw = scratchAt && t - scratchAt < 2.12;
    const elapsed = claw ? t - scratchAt : cupFall ? t - cupFall : 10;
    const end = claw ? 2.12 : 1.97;
    if (elapsed < end && p.x > 3) {
      const weight =
        T.MathUtils.smoothstep(elapsed, 0, claw ? 0.46 : 0.32) *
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
    if (available < clearance && !streetCats.meet) {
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
    const lift = Math.max(0, Math.asin(ray.direction.y) - pitch);
    viewLift = Math.max(lift, T.MathUtils.damp(viewLift, lift, 10, frame));
    if (viewLift > lift + 0.001) {
      const a = Math.min(1.555, pitch + viewLift);
      ray.direction.copy(forward).multiplyScalar(-Math.cos(a));
      ray.direction.y = Math.sin(a);
      dist = limit(dist);
    }
    viewRange = viewRange
      ? Math.min(dist, T.MathUtils.damp(viewRange, dist, 9, frame))
      : dist;
    dist = viewRange;
    if (dist < 0.48) hero.root.visible = false;
    camera.position.copy(ray.at(dist, new V()));
    camera.lookAt(aim);
  }
  if (story.story && !away) setPorchView(camera.position, p);
  renderView(away ? outer.scene : scene, camera);
}
async function start() {
  sim = await setup();
  streetSim = sim;
  outer = hinterland();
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
  $("#notice").textContent = "";
  $("#loading").textContent = "";
  $("#demo").disabled = $("#story").disabled = false;
  let last = performance.now(),
    carry = 0;
  canvas.setAnimationLoop((now) => {
    mixSound();
    if (story.active && !menu.open && $("#finale").hidden) {
      carry += Math.min(0.1, (now - last) / 1000);
      while (carry >= 1 / 90 && $("#finale").hidden) {
        update(1 / 90);
        const hour = skyCycle.step(
          story.story ? story.stage : -1,
          sim.p,
          1 / 90,
        );
        story.hud(hour);
        carry -= 1 / 90;
      }
      draw();
    }
    last = now;
  });
}
start();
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
