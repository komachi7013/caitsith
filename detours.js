import * as T from "three";
import { life } from "./life.js";

export const stops = [
  ["箱の路地", 7, 0, 0.02, 68],
  ["月見横丁", 7, 0, 0.02, 45.5],
  ["朝凪荘", 7, 0, 0.02, 19.5],
  ["203号室", 8, 4, 2.52, -5.09],
  ["屋根の海", 14, 0, 4.42, 53],
  ["点検橋", 14, 0.1, 5.15, 20.1],
  ["高架下", 23, 0, 0.02, 5.35],
  ["月見川", 23, 0.55, 0.02, -14.2],
  ["こもれび駅", 23, 0.72, 0.02, -27.2],
  ["森と草原", 23, -1.02, 0.02, -47.5],
];
export function skyStage(p, stage) {
  if (stage <= 10) return p.z > 46 ? 1 : p.z > 25 ? 5 : stage;
  if (p.z > 6) return 14;
  if (p.z > -13) return 17;
  return 23;
}
const quests = [
  {
    name: "ほどけた毛糸",
    where: "路地裏",
    item: "毛糸玉",
    room: "仕立屋の仕事場",
    stamp: "金の糸巻き",
    end: "糸巻きが回ると、古いミシンが小さく歌った。",
    steps: [
      [-0.68, 0, 65.1, "箱を出て左の毛糸玉をほどく", "毛糸玉をほどく"],
      [0.6, 0, 48.73, "格子の先、右の糸の端をたどる", "布の隙間をくぐる"],
    ],
  },
  {
    name: "閉店前の一曲",
    where: "月見横丁",
    item: "オルゴール",
    notes: [1, 3, 2],
    end: "三つの音が重なると、店先から口笛が返ってきた。",
    steps: [
      [-0.66, 0, 45.1, "横丁に入って左の小箱を探す", "ねじを巻く"],
      [0.59, 0, 33.15, "そば屋の前、右の小箱で音をまねる", "鍵盤をたたく"],
    ],
  },
  {
    name: "片方の手袋",
    where: "朝凪荘",
    item: "手袋",
    end: "扉の向こうから「ここにあったんだ」。手袋にはまだ日なたの匂いがした。",
    steps: [
      [-0.6, 0, 13.25, "外階段の手前、左の手袋を探す", "手袋の匂いを覚える"],
      [
        1.78,
        2.51,
        5.95,
        "二階の踊り場で、同じ匂いを確かめる",
        "もう片方を嗅ぐ",
      ],
      [2.37, 2.51, -1.53, "仕切り手前の鉢のそばで人を呼ぶ", "扉の前で鳴く"],
    ],
  },
  {
    name: "風に消えた灯り",
    where: "屋根の海",
    item: "ランタン",
    room: "星見の温室",
    stamp: "夜咲きの花",
    end: "ガラスに星が映った。足元で、夜にだけ咲く花が目を覚ました。",
    steps: [
      [
        -4.7,
        4.4,
        52.08,
        "一枚目の屋上、左端でランタンに触れる",
        "灯りをともす",
      ],
      [
        -0.78,
        5.71,
        22.78,
        "点検橋の一つ手前、黄色い縁の左を探す",
        "温室へ忍び込む",
      ],
    ],
  },
  {
    name: "雨だれの合図",
    where: "高架下",
    item: "缶",
    notes: [3, 1, 2, 1],
    end: "雨だれに合わせて缶を鳴らすと、遠くの軒下から小さな返事が聞こえた。",
    steps: [
      [-0.38, 0, 4.95, "非常階段を下り、左の缶で雨音を聞く", "雨音を聞く"],
      [
        0.65,
        0,
        -6.48,
        "水路を越えた赤いひさしの手前で合図を返す",
        "空き缶をたたく",
      ],
    ],
  },
  {
    name: "駅長の忘れもの",
    where: "こもれび駅",
    item: "切符",
    room: "旧駅長室",
    stamp: "始発の刻印",
    end: "かすれた日付の横に、肉球の形の印が残った。",
    steps: [
      [1.25, 0, -27.23, "駅に入って右、古い切符を探す", "切符を裏返す"],
      [-1.6, 0, -37.87, "森の道しるべの左で駅長室の入口を探す", "小窓をくぐる"],
    ],
  },
];
const key = "caitsith.detours.v1";
const progress = quests.map(() => 0);
let stored = true;
function restore() {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    quests.forEach((q, i) => {
      if (Number.isInteger(saved?.[i]) && saved[i] <= q.steps.length)
        progress[i] = Math.max(progress[i], saved[i]);
    });
  } catch {
    stored = false;
  }
}
restore();
export const completed = () =>
  quests.filter((q, i) => progress[i] === q.steps.length).length;
function commit(i, n) {
  restore();
  progress[i] = Math.max(n, progress[i]);
  try {
    localStorage.setItem(key, JSON.stringify(progress));
  } catch {
    stored = false;
  }
}
export function listTrips(clear) {
  restore();
  return [
    `<article class="travel"><h3>自由探索</h3>${clear ? `<div>本編の再開地点を変えずに移動できます。</div><div class="stations">${stops.map(([label], i) => `<button data-stop="${i}">${label}</button>`).join("")}</div>` : "草原でスミと眠ると、各地を自由に行き来できます。"}</article>`,
    ...quests.map((q, i) => {
      const n = progress[i],
        done = n === q.steps.length;
      return `<article><small>${q.where}　${done ? "✓ 完了" : n + "/" + q.steps.length}</small><h3>${q.name}</h3><div>${done ? q.end : q.steps[n][3]}</div>${q.room && done ? `<p>発見　${q.room} ・ ${q.stamp}</p><div>${q.steps[1][3]}</div>` : ""}</article>`;
    }),
  ];
}
export function tripNote() {
  return stored
    ? "青緑の光に近づき「寄り道」ボタンか P。進み具合は周回をまたいで残ります。"
    : "この端末には寄り道の記録を保存できません。";
}
function token(index) {
  const group = new T.Group();
  const add = (geo, color, x, y, z, lit = 0) => {
    const o = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({ color, emissive: lit }),
    );
    o.position.set(x, y, z);
    group.add(o);
    return o;
  };
  const box = (color, w, h, d, x, y, z) =>
    add(new T.BoxGeometry(w, h, d), color, x, y, z);
  if (index === 0) {
    add(new T.SphereGeometry(0.094, 16, 12), 0xe35344, 0, 0.096, 0);
    for (let j = -2; j <= 2; j++)
      add(
        new T.TorusGeometry(0.094, 0.004, 6, 26),
        0xff9c7e,
        0,
        0.096,
        0,
      ).rotation.set(j * 0.38, 0.55, 0);
  } else if (index === 1) {
    box(0x854333, 0.29, 0.13, 0.18, 0, 0.07, 0);
    for (let j = -1; j <= 1; j++)
      box(0xfcecc1, 0.067, 0.02, 0.12, j * 0.08, 0.14, 0);
  } else if (index === 2) {
    add(new T.SphereGeometry(0.11, 16, 12), 0xc63e30, 0, 0.03, 0).scale.set(
      0.77,
      0.3,
      1.1,
    );
    box(0xffe7c7, 0.16, 0.05, 0.06, 0, 0.03, 0.1);
    add(new T.SphereGeometry(0.039), 0xc63e30, 0.08, 0.03, 0).scale.y = 0.7;
  } else if (index === 3 || index === 4) {
    add(
      new T.CylinderGeometry(0.069, 0.069, 0.19, 16),
      index === 3 ? 0xffcc72 : 0x7193ac,
      0,
      0.1,
      0,
      index === 3 ? 0xff9822 : 0,
    );
    for (const y of [0.012, 0.202])
      add(new T.CylinderGeometry(0.078, 0.078, 0.023, 16), 0x705237, 0, y, 0);
    if (index === 3)
      add(new T.TorusGeometry(0.05, 0.007, 6, 20), 0xfad68f, 0, 0.232, 0);
  } else {
    box(0xffde91, 0.26, 0.014, 0.14, 0, 0.012, 0);
    for (let j = -3; j <= 3; j++)
      box(0x492723, 0.008, 0.004, 0.081, j * 0.013, 0.021, 0);
  }
  const beacon = add(
    new T.TorusGeometry(0.044, 0.007, 6, 20),
    0xbcfff5,
    0,
    0.32,
    0,
    0x36ffd9,
  );
  add(new T.OctahedronGeometry(0.027), 0xe4fffc, 0, 0.32, 0, 0x77ffe9);
  return { group, beacon };
}
export function detours($, street, outer, say, tone, voice, enter) {
  let near = -1,
    puzzle = -1,
    sequence = 0,
    played = 0,
    start = 0,
    clock = 0;
  const markers = quests.map((q, i) => {
    const model = token(i);
    (i < 3 ? street : outer).add(model.group);
    model.group.visible = false;
    return model;
  });
  const btn = $("#side"),
    keys = $("#melody"),
    pads = [...keys.querySelectorAll("[data-note]")];
  function ring(k) {
    tone([0, 392, 494, 587][k], 0.27, 260);
    pads[k - 1].animate(
      [
        { background: "#56ddba", color: "#041531" },
        { background: "#15243e", color: "white" },
      ],
      { duration: 430 },
    );
  }
  function close() {
    near = -1;
    puzzle = -1;
    btn.hidden = keys.hidden = true;
  }
  function repeat() {
    played = sequence = 0;
    start = clock + 0.28;
    $("#sequence").textContent = "よく聴こう";
  }
  function finish(i) {
    const q = quests[i];
    if (progress[i] === q.steps.length) return;
    commit(i, q.steps.length);
    life.joy = Math.min(100, life.joy + 12);
    tone(740, 0.62, 988);
    say("寄り道達成　「" + q.name + "」", 3.2);
    $("#bookLink").classList.add("new");
    $("#paw").classList.add("new");
  }
  function play(k) {
    if (puzzle < 0) return;
    const seq = quests[puzzle].notes;
    if (played < seq.length) return;
    if (k !== seq[sequence]) {
      tone(150, 0.23, 103);
      repeat();
      $("#sequence").textContent = "もう一度";
      return;
    }
    ring(k);
    sequence++;
    $("#sequence").textContent = "♪ ".repeat(sequence);
    if (sequence === seq.length) {
      finish(puzzle);
      close();
    }
  }
  pads.forEach((b) => (b.onclick = () => play(Number(b.dataset.note))));
  $("#again").onclick = repeat;
  $("#stopTune").onclick = close;
  function use() {
    if (near < 0 || puzzle >= 0) return;
    const i = near,
      q = quests[i],
      n = progress[i];
    if (n >= q.steps.length - 1 && q.room) {
      close();
      enter(i, q);
      return;
    }
    if (n === 1 && q.notes) {
      puzzle = i;
      btn.hidden = true;
      keys.hidden = false;
      repeat();
      return;
    }
    if (i === 2 && n === 2) voice(560, 0.58);
    if (n + 1 === q.steps.length) finish(i);
    else {
      commit(i, n + 1);
      tone(543, 0.38, 840);
      say(q.name + "　" + q.steps[n + 1][3], 4);
    }
    near = -1;
    btn.hidden = true;
  }
  function update(p, away, ready, t, active) {
    clock = t;
    near = -1;
    markers.forEach(({ group, beacon }, i) => {
      const q = quests[i],
        n = progress[i];
      const [x, y, z] = q.steps[Math.min(n, q.steps.length - 1)];
      const d = (p.x - x) ** 2 + (p.z - z) ** 2;
      group.visible =
        active &&
        away === i >= 3 &&
        (n < q.steps.length || !!q.room) &&
        d < 110;
      if (!group.visible) return;
      group.position.set(x, y + 0.008, z);
      beacon.rotation.y = t * 2;
      if (ready && d < 1.06 && Math.abs(p.y - y) < 0.24) near = i;
    });
    if (puzzle >= 0) {
      if (near !== puzzle) {
        close();
        return;
      }
      const seq = quests[puzzle].notes;
      if (played < seq.length && t >= start + played * 0.64) {
        ring(seq[played++]);
        $("#sequence").textContent =
          seq.slice(0, played).join(" · ") +
          (played === seq.length ? "　まねよう" : "");
      }
      return;
    }
    btn.hidden = near < 0;
    if (near >= 0) {
      const q = quests[near];
      const text = q.steps[Math.min(progress[near], q.steps.length - 1)][4];
      if (btn.firstElementChild.textContent !== text)
        btn.firstElementChild.textContent = text;
    }
  }
  return {
    update,
    close,
    finish,
    use,
    play,
    get glove() {
      if (progress[2] !== 1 || !markers[2].group.visible) return null;
      const [x,y,z] = quests[2].steps[1];
      return {x,y,z,name:"手袋の匂い"};
    },
    get smelling() { return near === 2 && progress[near] < 2; },
    get playing() {
      return puzzle >= 0;
    },
  };
}
export function wasFound(i) {
  return progress[i] === quests[i].steps.length;
}
