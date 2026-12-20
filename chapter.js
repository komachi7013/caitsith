import { extension, homeRoute } from "./street/housing-layout.js";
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
  ["ハチのところへ魚を届ける", "「ちびにも分けてやってくれよ」"],
  [
    "そば屋の前を歩くムギにあいさつ",
    "お腹いっぱいのハチが、通りの番猫を呼んだ。",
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
  ["住人のそばで鳴いてみる", "「あら、どこの子？　さっきの黒猫のお友達？」"],
  [
    "窓から戻り、屋上のスミにあいさつ",
    "「川を渡ると、朝日がきれいな丘があるんだよ」",
  ],
];
function current(stage) {
  return chapters.findLastIndex((c) => stage >= c[0]);
}
export function chapter($, cats, cook, home, say) {
  let rolled = false,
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
    if (
      checkpoint?.stage === saved &&
      checkpoint.hour >= 18 &&
      checkpoint.hour <= 29.35
    )
      hour = Number(checkpoint.hour);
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
  function store() {
    saved = stage;
    try {
      localStorage.setItem(saveKey, String(stage));
      localStorage.setItem(timeKey, JSON.stringify({ stage, hour }));
    } catch {
      canSave = false;
    }
    slot();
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
    say(steps[stage]?.[1] ?? line(stage), 4);
  }
  function advance() {
    if (mode !== "story" || stage >= lastStage) return;
    stage++;
    store();
    if (stage === lastStage) {
      $("#chapterName")
        .getAnimations()
        .forEach((a) => a.cancel());
      $("#finale").hidden = false;
      return;
    }
    intro();
  }
  function progress(p, yaw, t, can) {
    if (mode !== "story" || stage >= 11) return;
    const m = cats.meet;
    if (m?.done && !m.counted) {
      const name = m.c.profile.name;
      if (
        (name === "ハチ" && (stage === 2 || stage === 4)) ||
        (name === "ムギ" && stage === 5) ||
        (name === "スミ" &&
          (stage === 6 ||
            (stage === 10 && p.y > 4.38 && p.z < -8.8 && m.end - t < 0.06)))
      ) {
        m.counted = true;
        advance();
      }
    }
    if (stage === 0 && p.z < extension + 39.56) advance();
    if (stage === 1 && rolled && p.z <= extension + 32) advance();
    if (stage === 7 && p.x > 3.4 && p.y > 2.46 && p.z < -3) advance();
    if (stage >= 11) return;
    const [sumi, mugi, hachi] = cats.cats;
    const approach = homeRoute(p);
    const dest = [
      { x: 0, z: extension + 38.9 },
      rolled ? { x: 0, z: extension + 31.5 } : can.position,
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
    $("#goal").textContent =
      stage === 7
        ? approach.text
        : stage === 1 && rolled
          ? "路地を抜け、月見横丁の門へ"
          : steps[stage][0];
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
      (stage - start + 1) +
      "/" +
      (end - start) +
      (canSave ? "" : "　保存不可");
    if ($("#tag").textContent !== label) $("#tag").textContent = label;
  }
  return {
    get preferred() {
      return mode === "story"
        ? { 2: "ハチ", 4: "ハチ", 5: "ムギ", 6: "スミ", 10: "スミ" }[stage]
        : undefined;
    },
    get active() {
      return mode !== "";
    },
    get story() {
      return mode === "story";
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
    begin(next, fresh = false) {
      rolled = false;
      mode = next;
      stage = mode === "story" && !fresh && saved < lastStage ? saved : 0;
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
      return rolled;
    },
    roll() {
      rolled = true;
    },
    resetCan() {
      rolled = false;
    },
    event(expected) {
      if (mode === "story" && stage === expected) advance();
    },
    call(p) {
      if (
        mode === "story" &&
        stage === 9 &&
        p.x > 3 &&
        p.distanceTo(home.position) < 2.9
      ) {
        advance();
        return true;
      }
      return false;
    },
    hint() {
      if (stage === 1 && rolled) return "正面の光る門をくぐろう";
      return (
        steps[stage]?.[0] || travelHint(stage) || "朝日ヶ丘を自由に散歩しよう"
      );
    },
  };
}
