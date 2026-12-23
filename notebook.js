import { lastMorning, recollections, endingIndex, endings, letters, afterword, seal } from "./endings.js";
import { listTrips, completed, tripNote } from "./detours.js";
import * as T from "three";
import hachi from "./strays/HachiFace.png";
import mugi from "./strays/MugiFace.png";
import sumi from "./strays/SumiFace.png";
import { life } from "./life.js";

const cats = [
  [
    "ハチ",
    hachi,
    3,
    "横丁の木箱",
    "真っ白な毛に、淡い青緑の目。背伸びしても、箱の縁から耳がやっと出る。",
    "焼き魚をくわえると、いちばんにムギのところへ走っていった。",
  ],
  [
    "ムギ",
    mugi,
    6,
    "そば屋の前",
    "白い鼻筋をはさんで、茶と黒に分かれた三毛。大きな足で横丁をのんびり往復している。",
    "目を細めると、鼻を寄せてくれた。低い声がお腹まで響いた。",
  ],
  [
    "スミ",
    sumi,
    7,
    "すだれの先",
    "緑の目と、白い胸もと。先を歩いては、ときどきこちらを振り返る。",
    "雨音に紛れても、あの声だけは聞き分けられる。",
  ],
];
// Each chapter has a journey memory and a second vignette found by exploring.
const pages = [
  [
    2,
    "18時",
    "路地裏",
    "格子の向こう",
    "赤い缶が止まると、細い声がした。ぼくが鳴いてみたら、もう一度。さっきより近い。",
    "紙の屋根",
    "箱の底には、ぼくの形にへこんだ新聞紙。雨の日にここで眠っていたのは、ぼくだけじゃない。",
  ],
  [
    7,
    "20時",
    "繁華街",
    "半分ずつ",
    "店先から運んだ魚は、二つの口に消えた。ハチの鼻に、銀色のうろこが一枚。",
    "閉店の合図",
    "暖簾の内側で、食器を重ねる音がする。最後の一枚が鳴る頃、横丁じゅうの猫が集まる。",
  ],
  [
    10,
    "23時",
    "朝凪荘",
    "灯りの消えない部屋",
    "窓を抜けた先に、人の暮らしの匂いがした。外へ出てからも、足の裏にはじゅうたんの感触が残っている。",
    "二階の足音",
    "鍵束が鳴るたび、隣の部屋から小さな足音。扉の下の隙間に、白い前足がのぞいた。",
  ],
  [
    14,
    "午前1時",
    "屋上",
    "二匹分の橋",
    "ひもを引くと、板が夜の隙間に倒れた。金属の上を渡る爪の音が、途中から二匹分になった。",
    "星の下を走る魚",
    "屋上の端から見下ろすと、赤と白の光が流れていた。ぼくの影より小さな車が、眠らずに泳いでいる。",
  ],
  [
    17,
    "午前3時",
    "高架下",
    "水面の緑",
    "水たまりの中で、二つの緑がまばたきした。赤いひさしの下で、濡れた背中をくっつけた。",
    "雨の拍子",
    "鉄の柱を伝う雨粒と、上を走る車輪。二つの音がぴたりと重なるたび、スミの耳が動く。",
  ],
  [
    23,
    "午前5時",
    "月見川",
    "ふたりの朝",
    "遠くで始発の音が消えた。隣で眠るスミの呼吸に合わせて、草の穂が揺れている。",
    "森からの手紙",
    "駅から運んだ草の種が、毛から一粒こぼれた。来年ここに、ぼくの背丈ほどの草が生えるだろう。",
  ],
];
// Coordinates in each scene's own frame. The two halves form a matching pair.
export const finds = [
  ["雨粒", "赤い缶の先、路地の右手", 0.61, 0, 63.25],
  ["夕雲", "横丁に出る手前、格子の左", -0.57, 0, 48.7],
  ["提灯", "横丁の入口、右の足元", 0.57, 0, 45.5],
  ["七輪", "浜焼き店の向かい、通りの中央寄り", 0.64, 0, 37.8],
  ["合鍵", "住宅街に入って左", -0.6, 0, 19.55],
  ["花びら", "二階の廊下、仕切りの少し手前", 2.39, 2.507, 0.47],
  ["星屑", "最初の屋上、左端から道路を見下ろす場所", -5.12, 4.4, 52.44],
  ["風見", "点検板の赤い輪の手前", 0.48, 5.13, 18.97],
  ["車輪", "非常階段を下りた先の右手", 0.74, 0, 5.23],
  ["しずく", "赤いひさしの近く、木箱の手前", -0.45, 0, -6.21],
  ["始発", "橋を渡って駅に入る右側", 1.11, 0, -25.18],
  ["朝露", "森の倒木を越えた左側", -1.51, 0, -47.7],
];
const medals = [
  ["first", "光るものが好き", "鈴をひとつ拾う"],
  ["trio", "横丁の顔なじみ", "三匹を図鑑に記録する"],
  ["fish", "小さな配達屋", "ハチに焼き魚を届ける"],
  ["saucer", "店主の助っ人", "店先で小皿を返す"],
  ["window", "灯りのお礼", "203号室の住人とまばたきを交わす"],
  ["nap", "ぬくもり", "仲間のそばで昼寝する"],
  ["friend", "ひげの届く距離", "どれか一匹と親密度80に到達する"],
  ["cross", "息を合わせて", "スミと月見川の扉を開け合う"],
  ["end", "一夜の旅", "草原でスミと眠る"],
  ["all", "十二の音色", "全六章の鈴を集める"],
];
const journeys = new Map();
function journeyPage(i) {
  const keys = journeys.get(i);
  if (!keys?.length) return "";
  const items = keys.map(key => `<li>${recollections.get(key)}</li>`).join("");
  return `<details class="journey"><summary>この朝までの足あと</summary><ul>${items}</ul></details>`;
}
const seen = new Set(),
  mail = new Set();
let recent = -1;
export function showEnding($) {
  const i = endingIndex(life.memories);
  const e = endings[i];
  const page = $("#endingPaper");
  page.dataset.ending = String(i);
  page.style.setProperty("--ink", e.color);
  page.innerHTML =
    seal(i) +
    `<small>終幕　0${i + 1}　／　${e.mark}</small><h2>${e.title}</h2><p>${e.lines.join("<br>")}</p><div>${writable ? "旅の手帳に記録　" + seen.size + " / " + endings.length : "この端末では記録を保存できません"}　・　自由探索で朝の便りを探そう</div>`;
}
const storageKey = "caitsith.notebook.v1";
let maxStage = 0,
  counts = [0, 0, 0],
  found = new Set(),
  earned = new Set(),
  writable = true;
function read() {
  try {
    const v = JSON.parse(localStorage.getItem(storageKey));
    if (!v) return;
    if (Number.isInteger(v.stage) && v.stage <= 23)
      maxStage = Math.max(maxStage, v.stage);
    // Earlier builds had only the meadow ending.
    if (v.stage === 23) {
      if (!Array.isArray(v.endings)) seen.add(0);
      else
        for (const i of v.endings)
          if (Number.isInteger(i) && endings[i]) seen.add(i);
      for (const i of seen) {
        const ids = v.journeys?.[i];
        if (Array.isArray(ids))
          journeys.set(i, [...recollections.keys()].filter(key => ids.includes(key)));
      }
      if (Array.isArray(v.mail))
        for (const i of v.mail)
          if (Number.isInteger(i) && letters[i]) mail.add(i);
    }
    counts = counts.map((n, i) =>
      Math.max(n, Math.min(100, Number(v.cats?.[i]) || 0)),
    );
    finds.forEach((_, i) => {
      if (v.found?.includes(i)) found.add(i);
    });
    for (const [id] of medals) if (v.earned?.includes(id)) earned.add(id);
  } catch {
    writable = false;
  }
}
read();
function write(completion) {
  if (!writable) return;
  read();
  if (completion) journeys.set(completion.index, completion.keys);
  try {
    localStorage.setItem(
      storageKey,
      JSON.stringify({
        stage: maxStage,
        endings: [...seen],
        journeys: Object.fromEntries(journeys),
        mail: [...mail],
        cats: counts,
        found: [...found],
        earned: [...earned],
      }),
    );
  } catch {
    writable = false;
  }
}
const paired = (i) => found.has(i * 2) && found.has(i * 2 + 1);
let unread = null;
function mark(tab) {
  unread = tab;
  document.querySelector("#bookLink").classList.add("new");
  document.querySelector("#paw").classList.add("new");
}
export function record(stage, state = life, pick = false, finishing = false) {
  const old = maxStage,
    size = earned.size;
  maxStage = Math.max(stage, maxStage);
  const previous = seen.size;
  if (finishing) seen.add(endingIndex(state.memories));
  else if (stage === 23 && !seen.size) seen.add(0);
  let changed = old !== maxStage || previous !== seen.size,
    discovered = false;
  cats.forEach(([name, , threshold], i) => {
    const n = Math.max(
      counts[i],
      state?.bonds?.[name] || 0,
      maxStage >= threshold ? 1 : 0,
    );
    if (n !== counts[i]) {
      if (!counts[i] || (counts[i] < 40 && n >= 40)) discovered = true;
      counts[i] = n;
      changed = true;
    }
  });
  const events = state?.memories ?? {};
  const flags = {
    first: found.size,
    trio: counts.every(Boolean),
    fish: maxStage >= 5 || events["ハチ/魚"],
    saucer: events["店主/小皿"],
    window: events["203号室の住人/返事"],
    nap: Object.keys(events).some((k) => k.endsWith("/昼寝")),
    friend: counts.some((x) => x >= 80),
    cross: maxStage >= 19,
    end: maxStage === 23,
    all: found.size === finds.length,
  };
  const newly = medals.filter(([id]) => flags[id] && !earned.has(id));
  for (const [id] of newly) earned.add(id);
  if (newly.length && document.body.classList.contains("scenario")) {
    const notice = document.querySelector("#bookAward");
    notice.textContent = "✦　" + newly.map(([, name]) => name).join(" ・ ");
    notice.getAnimations().forEach((a) => a.cancel());
    notice.animate(
      [
        { opacity: 0 },
        { opacity: 1, offset: 0.12 },
        { opacity: 1, offset: 0.8 },
        { opacity: 0 },
      ],
      { duration: 3200 },
    );
  }
  if (changed || pick || size !== earned.size || finishing)
    write(finishing ? lastMorning(state.memories) : null);
  if (pick) mark(2);
  else if (discovered) mark(0);
  else if (pages.some(([n]) => n > old && n <= maxStage)) mark(1);
  else if (newly.length) mark(3);
}

export const finished = () => maxStage === 23;
export function notebook($, menu, travel) {
  let tab = 0;
  function render(index) {
    tab = index;
    const totals = [
      counts.filter(Boolean).length,
      pages.filter(([n]) => maxStage >= n).length +
        pages.filter((_, i) => paired(i)).length,
      found.size,
      earned.size,
      completed(),
      seen.size,
    ];
    const names = ["猫図鑑", "思い出", "鈴集め", "実績", "寄り道", "終幕"];
    const limits = [
      cats.length,
      pages.length * 2,
      finds.length,
      medals.length,
      6,
      endings.length,
    ];
    $("#bookTabs").innerHTML = names
      .map(
        (name, i) =>
          `<button aria-pressed="${tab === i}">${name}<em>${totals[i]}/${limits[i]}</em></button>`,
      )
      .join("");
    Array.from($("#bookTabs").children).forEach(
      (b, i) =>
        (b.onclick = () => {
          render(i);
          $("#bookTabs").children[i].focus();
        }),
    );
    const card = (open, title, text, label = "") =>
      `<article class="${open ? "known" : "locked"}"><small>${label}</small><h3>${title}</h3><div>${text}</div></article>`;
    const content = [
      () =>
        cats.map(([name, img, , where, desc, detail], i) =>
          counts[i]
            ? `<article><img src="${img}" alt="${name}"><h3>${name} <em>${counts[i] >= 80 ? "相棒" : counts[i] >= 40 ? "仲良し" : "顔見知り"}</em></h3><div>${desc}</div><p>${counts[i] >= 40 ? detail : "もっと仲良くなると続きを読める。"}</p></article>`
            : card(false, "まだ見ぬ猫", where + "で出会えるかも。", "？"),
        ),
      () =>
        pages.flatMap(([n, time, where, title, text, extra, story], i) => [
          card(
            maxStage >= n,
            maxStage >= n ? title : "まだ見ぬ景色",
            maxStage >= n ? text : "物語を進めると開く。",
            time + "　" + where,
          ),
          card(
            paired(i),
            paired(i) ? extra : "鈴の記憶",
            paired(i) ? story : "この章の鈴をふたつ集めよう。",
            where + "　寄り道",
          ),
        ]),
      () =>
        finds.map(([name, hint], i) =>
          card(
            found.has(i),
            found.has(i) ? "♪　" + name : "未発見",
            hint,
            pages[i >> 1][2] + "　" + ((i % 2) + 1) + "/2",
          ),
        ),
      () =>
        medals.map(([id, name, hint]) =>
          card(
            earned.has(id),
            name,
            hint,
            earned.has(id) ? "✦　達成" : "◇　未達成",
          ),
        ),
      () => listTrips(finished()),
      () => {
        const pages = endings.map((e, i) =>
          seen.has(i)
            ? `<article class="memory">${seal(i)}<small>終幕　0${i + 1}　／　${e.mark}</small><h3>${e.title}</h3><div>${e.lines.join("<br>")}</div>${journeyPage(i)}</article>`
            : card(
                false,
                "まだ見ぬ朝",
                finished() ? e.hint : "草原で眠ると、この旅の結末が残る。",
                "終幕　0" + (i + 1),
              ),
        );
        if (!finished()) return pages;
        const post = letters.map((letter, i) =>
          mail.has(i)
            ? card(
                true,
                letter.title,
                letter.text,
                "朝の便り　／　" + letter.place,
              )
            : `<article><small>朝の便り　／　${letter.place}</small><h3>紙の舟を探す</h3><div>${letter.hint}</div><button data-stop="${letter.stop}">${letter.place}へ</button></article>`,
        );
        if (mail.size === letters.length)
          post.unshift(
            card(true, "夜明けの渡し舟", afterword, "後日談　／　完結"),
          );
        if (recent >= 0) {
          const index = recent + Number(mail.size === letters.length);
          post.unshift(...post.splice(index, 1));
          recent = -1;
          return [...post, ...pages];
        }
        return [...pages, ...post];
      },
    ];
    $("#bookBody").className = "sheet" + tab;
    $("#bookBody").innerHTML = content[tab]().join("");
    for (const b of $("#bookBody").querySelectorAll("[data-stop]"))
      b.onclick = () => travel(Number(b.dataset.stop));
    $("#bookNote").textContent =
      tab === 5
        ? !writable
          ? "この端末では手帳を保存できません。"
          : finished()
            ? "朝の便り　" +
              mail.size +
              "/3　・　自由探索で紙の舟を拾うと後日談が開きます。結末は一度の旅での行動で決まります。"
            : "旅の中で誰とどう過ごしたかが、朝の景色を変えます。"
        : tab === 4
          ? tripNote()
          : !writable
            ? "この端末では手帳を保存できません。"
            : tab === 2
              ? "シナリオで光る鈴に近づき「鈴を拾う」。各章のふたつで新しい思い出が開く。"
              : "手帳は周回をまたいで残ります。";
    $("#bookBody").scrollTop = 0;
    menu.scrollTop = 0;
  }
  return (page) => {
    read();
    if (unread !== null) tab = unread;
    unread = null;
    $("#bookLink").classList.remove("new");
    $("#paw").classList.remove("new");
    render(page ?? tab);
  };
}

// A split brass bell with an enamel cord and a glint above the eyelet.
export function bells(scene, outer, $, story, say, tone) {
  const brass = new T.MeshStandardMaterial({
    color: 0xffd987,
    metalness: 0.48,
    roughness: 0.3,
    emissive: 0x915321,
  });
  const black = new T.MeshBasicMaterial({ color: 0x371e18 });
  const glint = new T.MeshBasicMaterial({ color: 0xffefae });
  const round = new T.SphereGeometry(0.082, 20, 14);
  const lip = new T.TorusGeometry(0.079, 0.008, 8, 24);
  const loop = new T.TorusGeometry(0.033, 0.009, 8, 20);
  const slit = new T.BoxGeometry(0.086, 0.009, 0.018);
  const light = new T.OctahedronGeometry(0.022);
  const models = finds.map(([name, , x, y, z], i) => {
    const g = new T.Group();
    const body = new T.Mesh(round, brass);
    const trim = new T.Mesh(lip, brass);
    trim.rotation.x = Math.PI / 2;
    const cord = new T.Mesh(
      loop,
      new T.MeshStandardMaterial({ color: i % 2 ? 0x70d9cd : 0xff6242 }),
    );
    cord.position.y = 0.103;
    const hole = new T.Mesh(slit, black);
    hole.position.set(0, -0.035, 0.067);
    const star = new T.Mesh(light, glint);
    star.position.y = 0.22;
    g.add(body, trim, cord, hole, star);
    g.name = "鈴・" + name;
    g.position.set(x, y + 0.084, z);
    g.visible = false;
    (i < 6 ? scene : outer).add(g);
    return { g, star };
  });
  // A folded hull with two pointed bows and a ridge. The marker bobs
  // independently so the paper stays on the ground.
  const paper = new T.BufferGeometry();
  paper.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [
        -0.21, 0.11, 0, 0.21, 0.11, 0, -0.122, 0, 0.046, 0.122, 0, 0.046,
        -0.122, 0, -0.046, 0.122, 0, -0.046, 0, 0.19, 0, 0, 0.069, 0.08, 0,
        0.069, -0.08,
      ],
      3,
    ),
  );
  paper.setIndex([
    0, 2, 7, 7, 2, 3, 3, 1, 7, 0, 8, 4, 8, 5, 4, 8, 1, 5, 2, 6, 3, 4, 5, 6, 0,
    7, 6, 1, 6, 7, 0, 6, 8, 8, 6, 1,
  ]);
  const hull = paper.toNonIndexed();
  hull.computeVertexNormals();
  const boats = letters.map((letter, i) => {
    const g = new T.Group();
    const fold = new T.Mesh(
      hull,
      new T.MeshStandardMaterial({
        color: 0xffefca,
        side: T.DoubleSide,
        roughness: 0.87,
        emissive: letter.color,
        emissiveIntensity: 0.32,
      }),
    );
    const star = new T.Mesh(
      light,
      new T.MeshBasicMaterial({ color: letter.color }),
    );
    const seal = new T.Mesh(
      new T.TorusGeometry(0.019, 0.005, 6, 16),
      star.material,
    );
    seal.position.set(0, 0.065, 0.081);
    g.name = "朝の便り・" + letter.place;
    g.position.set(...letter.position);
    g.position.y += 0.009;
    g.rotation.y = i * 0.51 - 0.43;
    g.add(fold, star, seal);
    g.visible = false;
    (letter.stop < 4 ? scene : outer).add(g);
    return { g, star };
  });
  const button = $("#pickBell");
  const label = button.querySelector("span");
  let letterId = -1;
  let nearby = -1;
  function update(p, away, t, ready) {
    let next = -1;
    for (const [i, { g, star }] of models.entries()) {
      const d = g.position.distanceToSquared(p);
      g.visible = story.story && away === i >= 6 && !found.has(i) && d < 100;
      if (!g.visible) continue;
      star.scale.set(1, 2.2, 1).multiplyScalar(1 + 0.58 * Math.sin(t * 4 + i));
      star.position.y = 0.21 + 0.028 * Math.cos(t * 3 + i);
      if (ready && d < 0.96 ** 2 && Math.abs(p.y - finds[i][3]) < 0.21)
        next = i;
    }
    letterId = -1;
    for (const [i, { g, star }] of boats.entries()) {
      const d = g.position.distanceToSquared(p);
      g.visible =
        story.exploring &&
        away === letters[i].stop >= 4 &&
        !mail.has(i) &&
        d < 100;
      if (!g.visible) continue;
      star.position.y = 0.29 + 0.034 * Math.sin(t * 2.8);
      star.rotation.y = t;
      star.scale.y = 1.86;
      if (ready && d < 0.98 ** 2 && Math.abs(g.position.y - p.y) < 0.2)
        letterId = i;
    }
    nearby = next;
    const hidden = next < 0 && letterId < 0;
    const prompt = letterId < 0 ? "鈴を拾う" : "便りを読む";
    if (label.textContent !== prompt) label.textContent = prompt;
    if (button.hidden !== hidden) button.hidden = hidden;
  }
  function take() {
    if (letterId >= 0 && story.exploring && !mail.has(letterId)) {
      recent = letterId;
      mail.add(recent);
      boats[recent].g.visible = false;
      button.hidden = true;
      letterId = -1;
      write();
      tone(660, 0.64, mail.size === letters.length ? 1320 : 990);
      return true;
    }
    const i = nearby;
    if (i < 0 || found.has(i) || !story.story || !$("#finale").hidden) return;
    found.add(i);
    models[i].g.visible = false;
    nearby = -1;
    button.hidden = true;
    record(story.stage, life, true);
    tone(1175 + i * 42, 0.42, 1760 + i * 42);
    say(
      "鈴「" +
        finds[i][0] +
        "」　" +
        found.size +
        "/12" +
        (paired(i >> 1) ? "　思い出が開いた" : "　手帳に記録"),
      2.8,
    );
  }
  function listen(p) {
    let point, limit = 10 ** 2;
    for (const {g} of models) {
      if (!g.visible) continue;
      const d = g.position.distanceToSquared(p);
      if (d < limit) { limit = d; point = g.position; }
    }
    return point;
  }
  return { update, take, listen };
}
