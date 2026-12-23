import { record, showEnding } from "./notebook.js";
import { life, newLife, bond } from "./life.js";
import { errands } from "./street/delivery.js";
import { court, extension, homeRoute } from "./street/housing-layout.js";
import { travelHint, line, lastStage } from "./outskirts.js";

const saveKey = "caitsith.night.v2";
const chapters = [
  [0, "第一章", "18:00", "箱の外の夕暮れ"],
  [2, "第二章", "20:00", "ネオンの向こう"],
  [7, "第三章", "23:00", "灯りの消えない部屋"],
  [10, "第四章", "01:00", "屋根の海"],
  [15, "第五章", "03:00", "雨の高架下"],
  [18, "最終章", "05:00", "夜明けの匂い"],
];
const steps = [
  ["段ボールを出て路地へ", "紙の屋根に、最後の雨粒が落ちた。"],
  [
    "赤い空き缶を前足で転がす",
    "魚の匂いのする缶。向こうから、小さな声がする。",
  ],
  ["右の箱の上のハチにあいさつ", "ネオンが灯ると、猫たちの夜が始まる。"],
  [
    "左の浜焼き店の店主から魚をもらう",
    "ハチのお腹が鳴った。焼き魚の匂いがする。",
  ],
  ["魚をくわえてハチのもとへ", "「ちびにも分けてやってくれよ」"],
  [
    "そば屋の前を歩くムギにあいさつ",
    "ハチが半分をくわえ、ムギのところへ駆けていく。",
  ],
  [
    "横丁の奥、右の箱で待つスミにあいさつ",
    "ムギの視線の先で、黒いしっぽが揺れた。",
  ],
  [
    "住宅街の朝凪荘で、外階段から203号室へ",
    "スミの足跡が、明かりの漏れる窓へ続いている。",
  ],
  [
    "ソファで爪をとぐか、コップに触れる",
    "柔らかい布に、まだ人のぬくもりが残っている。",
  ],
  [
    "住人にまばたきするか、机の下に隠れる",
    "「あら、どこの子？　さっきの黒猫のお友達？」",
  ],
  ["屋上のスミにあいさつ", "「川を渡ると、朝日がきれいな丘があるんだよ」"],
];
function current(stage) {
  return chapters.findLastIndex((c) => stage >= c[0]);
}
export function chapter($, cats, cook, home, say) {
  let savedLife,
    rainRoute = null,
    lowered = false,
    escape = null,
    response = false,
    trust = false,
    unlatched = false;
  let errand = 0,
    savedErrand = 0,
    hour = 18;
  const timeKey = saveKey + ".hour";
  let stage = 0,
    mode = "",
    saved = 0,
    canSave = true;
  try {
    const raw = localStorage.getItem(saveKey);
    const n =
      raw === null
        ? [0, 3, 4, 6, 7, 8, 10, 11, 18, 19, 20, 21, 22, 23][
            Number(localStorage.getItem("caitsith.moonstreet.chapter1"))
          ]
        : Number(raw);
    if (Number.isInteger(n) && n >= 0 && n <= lastStage) saved = n;
    const checkpoint = JSON.parse(localStorage.getItem(timeKey));
    if (checkpoint?.stage === saved) savedLife = checkpoint.life;
    if (
      checkpoint?.stage === saved &&
      checkpoint.hour >= 18 &&
      checkpoint.hour <= 29.35
    )
      hour = Number(checkpoint.hour);
    if (
      (saved === 16 || saved === 17) &&
      checkpoint?.stage === saved &&
      ["drain", "pipe"].includes(checkpoint.rainRoute)
    )
      rainRoute = checkpoint.rainRoute;
    // Older saves also kept the escape and rain paths outside life.
    if (checkpoint?.stage === saved && saved >= 16 && ["drain","pipe"].includes(checkpoint.rainRoute)) {
      savedLife = newLife(savedLife);
      savedLife.memories[checkpoint.rainRoute === "pipe" ? "高架下/配管" : "高架下/排水口"] = true;
    }
    lowered =
      saved === 13 && checkpoint?.stage === 13 && checkpoint.lowered === true;
    if (saved === 9 || saved === 10) {
      escape =
        checkpoint?.stage === saved && checkpoint.escape === "roof"
          ? "roof"
          : "window";
      if (checkpoint?.stage === saved && ["window","roof"].includes(checkpoint.escape)) {
        savedLife = newLife(savedLife);
        savedLife.memories["203号室の住人/" + (escape === "roof" ? "ソファ" : "コップ")] = true;
      }
      response = !!checkpoint?.response;
      trust = !!checkpoint?.trust;
      unlatched = !!checkpoint?.unlatched;
    }
    if (
      saved === 1 &&
      checkpoint?.stage === 1 &&
      Number.isInteger(checkpoint.errand) &&
      errands[checkpoint.errand]
    )
      savedErrand = checkpoint.errand;
  } catch {
    canSave = false;
  }
  function slot() {
    $("#slot").textContent =
      saved === lastStage
        ? "読了・再プレイ"
        : saved
          ? chapters[current(saved)][1] + "から"
          : "第一章から";
    $("#fresh").hidden = !saved || saved === lastStage;
  }
  slot();
  record(saved, savedLife ?? {});
  let suspended;
  function store(finishing = false) {
    if (mode === "walk") {
      record(0);
      return;
    }
    record(stage, life, false, finishing);
    savedLife = newLife(life);
    saved = stage;
    savedErrand = stage === 1 ? errand : 0;
    try {
      localStorage.setItem(saveKey, String(stage));
      localStorage.setItem(
        timeKey,
        JSON.stringify({
          stage,
          life,
          hour,
          errand: savedErrand,
          escape,
          response,
          trust,
          unlatched,
          lowered,
          rainRoute,
        }),
      );
    } catch {
      canSave = false;
    }
    slot();
  }
  function saveLife() {
    if (mode === "walk") {
      record(0);
      return;
    }
    if (mode !== "story" || !canSave) return;
    // Don't replace a later checkpoint written by another tab during a pause.
    try {
      const latest = localStorage.getItem(saveKey);
      if (latest !== null && Number(latest) !== stage) return;
    } catch {
      canSave = false;
      return;
    }
    store();
  }
  window.addEventListener("pagehide", () => {
    saveLife();
  });
  function nextErrand(n) {
    if (mode !== "story" || stage !== 1 || errand >= n) return;
    errand = n;
    store();
  }
  function intro() {
    if (mode !== "story" || stage === lastStage) return;
    const [start, name, time, title] = chapters[current(stage)];
    if (start === stage || !$("#chapterName").textContent) {
      const el = $("#chapterName");
      el.textContent = name + "　" + time + "　" + title;
      el.getAnimations().forEach((a) => a.cancel());
      el.animate(
        [
          { opacity: 0 },
          { opacity: 1, offset: 0.16 },
          { opacity: 1, offset: 0.78 },
          { opacity: 0 },
        ],
        { duration: 3500 },
      );
    }
    say(
      stage === 16 && rainRoute
        ? "赤いひさしの下でスミが待っている。"
        : stage === 13 && lowered
          ? "点検板はもう下りている。スミと渡ろう。"
          : stage === 1 && errand
            ? errands[errand][0]
            : (steps[stage]?.[1] ?? line(stage)),
      4,
    );
  }
  function advance() {
    if (mode === "walk" && stage >= 7 && stage < 10) {
      stage++;
      return;
    }
    if (mode !== "story" || stage >= lastStage) return;
    if (stage === 13) bond("スミ", "橋", 20);
    if (stage === 16) bond("スミ", "雨宿り", 20);
    if (stage === 18) bond("スミ", "川", 20);
    if (stage === 22) bond("スミ", "朝日", 20);
    stage++;
    store(stage === lastStage);
    if (stage === lastStage) {
      $("#chapterName")
        .getAnimations()
        .forEach((a) => a.cancel());
      showEnding($);
      $("#finale").hidden = false;
      return;
    }
    intro();
  }
  function progress(p, yaw, t, can, task) {
    if (mode !== "story" || stage >= 11) return;
    const m = cats.meet;
    if (m?.done && !m.counted) {
      const name = m.c.profile.name;
      if (
        (name === "ハチ" && (stage === 2 || (stage === 4 && m.share))) ||
        (name === "ムギ" && stage === 5) ||
        (name === "スミ" &&
          (stage === 6 ||
            (stage === 10 && p.y > 4.38 && p.z < -8.8 && m.end - t < 0.06)))
      ) {
        m.counted = true;
        advance();
      }
    }
    if (stage === 0 && p.z < court + 39.56) advance();
    if (stage === 1) {
      if (errand === 1 && p.z < 59.05) nextErrand(2);
      if (errand === 2 && p.z < 56.64) {
        life.memories[p.x < 0 ? "路地/隙間" : "路地/木箱"] = true;
        nextErrand(3);
        say("格子の向こうで、小さな鳴き声がした。");
      }
      if (errand === 5 && p.z <= extension + 32) advance();
    }

    if (stage >= 11) return;
    const [sumi, mugi, hachi] = cats.cats;
    const approach = homeRoute(p);
    const dest =
      task?.[0] ??
      [
        { x: 0, z: court + 38.9 },
        errand
          ? { x: errands[errand][1], z: errands[errand][2] }
          : can.position,
        hachi.root.position,
        cook.position,
        hachi.root.position,
        mugi.root.position,
        sumi.root.position,
        approach,
        p.x < 3 ? { x: 3.8, z: -5.29 } : { x: 5.96, z: -5.42 },
        p.x < 3 ? { x: 3.8, z: -5.29 } : home.position,
        p.x > 3.04
          ? { x: 2.37, z: -5.29 }
          : p.y < 2.42
            ? approach
            : p.y < 4.38
              ? { x: 2.12, z: p.y < 3 ? -6.1 : p.y < 3.65 ? -7.69 : -9.27 }
              : sumi.root.position,
      ][stage];
    $("#bearing").style.transform =
      "rotate(" + (Math.atan2(dest.x - p.x, p.z - dest.z) + yaw) + "rad)";
    const goal = task
      ? task[1]
      : stage === 7
        ? approach.text
        : stage === 1
          ? errands[errand][0]
          : steps[stage][0];
    if ($("#goal").textContent !== goal) $("#goal").textContent = goal;
    return dest;
  }
  function hud(now) {
    if (mode !== "story" || stage >= lastStage) return;
    if (Number.isFinite(now)) hour = now;
    const i = current(stage),
      [start, name, , title] = chapters[i],
      end = chapters[i + 1]?.[0] ?? lastStage;
    const min = Math.floor(hour * 12) * 5;
    const clock = [Math.floor(min / 60) % 24, min % 60]
      .map((v) => String(v).padStart(2, "0"))
      .join(":");
    const label =
      name +
      "　" +
      clock +
      "　" +
      title +
      "　" +
      (stage === 1 ? errand + 2 : stage - start + 1) +
      "/" +
      (i === 0 ? errands.length + 1 : end - start) +
      (canSave ? "" : "　保存不可");
    if ($("#tag").textContent !== label) $("#tag").textContent = label;
  }
  return {
    saveLife,
    get resumeStage() {
      return saved === lastStage ? 0 : saved;
    },
    get preferred() {
      return mode === "story"
        ? { 2: "ハチ", 4: "ハチ", 5: "ムギ", 6: "スミ", 10: "スミ" }[stage]
        : undefined;
    },
    get active() {
      return mode !== "";
    },
    get exploring() {
      return mode === "walk";
    },
    get story() {
      return mode === "story" || mode === "walk";
    },
    get follow() {
      return mode !== "story" || stage >= 7;
    },
    get hour() {
      return hour;
    },
    get stage() {
      return stage;
    },
    get escape() {
      return escape;
    },
    get trust() {
      return trust;
    },
    get response() {
      return response;
    },
    get unlatched() {
      return unlatched;
    },
    disturb(path) {
      escape = path;
      response = trust = unlatched = false;
      advance();
    },
    respond(friendly) {
      if (friendly) bond("203号室の住人", "返事", 50);
      else life.memories["203号室の住人/机"] = true;
      trust = friendly;
      response = true;
      store();
    },
    get rainRoute() {
      return rainRoute;
    },
    saveRoute(value) {
      if (stage === 16 && rainRoute !== value) {
        rainRoute = value;
        life.memories[value === "pipe" ? "高架下/配管" : "高架下/排水口"] = true;
        store();
      }
    },
    get lowered() {
      return lowered;
    },
    lowerBridge() {
      if (stage !== 13) return;
      lowered = true;
      store();
    },
    unlock() {
      unlatched = true;
      store();
    },
    begin(next, fresh = false, stop = null) {
      if (mode === "walk" && next !== "walk") {
        ({ hour, rainRoute, lowered, escape, response, trust, unlatched } =
          suspended);
        suspended = null;
      }
      if (next === "walk") {
        if (mode !== "walk") {
          suspended = {
            hour,
            rainRoute,
            lowered,
            escape,
            response,
            trust,
            unlatched,
          };
          Object.assign(life, newLife(savedLife));
        }
        mode = next;
        stage = stop[1];
        hour = 18;
        rainRoute = "drain";
        lowered = true;
        escape = null;
        response = trust = unlatched = false;
        errand = 0;
        $("#chapterName").textContent = "";
        document.body.classList.add("scenario");
        return;
      }
      if (fresh || saved === lastStage) {
        rainRoute = null;
        lowered = false;
        escape = null;
        response = trust = unlatched = false;
      }
      errand = 0;
      mode = next;
      stage = mode === "story" && !fresh && saved < lastStage ? saved : 0;
      if (next)
        Object.assign(
          life,
          newLife(
            next === "story" && !fresh && saved < lastStage ? savedLife : null,
          ),
        );
      if (stage === 1) errand = savedErrand;
      if (mode === "story" && !stage) hour = 18;
      if (mode === "story" && fresh) store();
      $("#chapterName").textContent = "";
      document.body.classList.toggle("scenario", mode === "story");
    },
    progress,
    advance,
    intro,
    hud,
    get rolled() {
      return errand > 0;
    },
    get errand() {
      return errand;
    },
    nextErrand,
    roll() {
      nextErrand(1);
    },
    event(expected) {
      if ((mode === "story" || mode === "walk") && stage === expected)
        advance();
    },
    hint() {
      if (stage === 1) return errands[errand][0];
      return (
        steps[stage]?.[0] || travelHint(stage) || "朝日ヶ丘を自由に散歩しよう"
      );
    },
  };
}
