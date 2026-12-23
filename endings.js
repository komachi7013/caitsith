// Bits describe gestures in this journey only. The notebook is a permanent
// collection, never a source of decisions for a new playthrough.
export function endingIndex(memories = {}) {
  const cats = ["ハチ", "ムギ", "スミ"].some(
    (name) => memories[name + "/昼寝"] || memories[name + "/まばたき"],
  );
  const people = memories["店主/小皿"] && memories["203号室の住人/返事"];
  return Number(cats) + (people ? 2 : 0);
}

export const endings = [
  {
    title: "街の外、最初の朝",
    mark: "草原",
    color: "#ffcb89",
    notes: [330, 392, 494],
    path: "M3 26H53 M13 23a15 15 0 0 1 30 0 M28 2v3 M7 8l4 4 M49 8l-4 4 M9 31h23 M37 31h10",
    lines: [
      "始発の音が消え、草の下で虫が鳴いた。",
      "スミの寝息を聞きながら、ぼくも目を閉じた。",
      "目が覚めたら、あの丘の向こうへ行こう。",
    ],
    hint: "猫と昼寝やまばたきをせず、人の頼みを両方は果たさずに丘へ。",
  },
  {
    title: "ひげの届く家",
    mark: "仲間",
    color: "#f4b895",
    notes: [392, 494, 587],
    path: "M3 14L4 4l8 6 7-1 6-6 1 14Q24 28 14 28T3 14 M30 17l1-14 7 6 7 1 7-6 1 10Q53 28 42 28T30 17 M9 17l4 1m5 0 3-1 M35 17l4 1m5 0 3-1",
    lines: [
      "頬にひげが触れた。スミがゆっくり目を閉じる。",
      "あの夜と同じように、ぼくも目を細めた。",
      "夏が来ても、二匹はこの丘で朝を迎えた。",
    ],
    hint: "猫のそばで昼寝するか、ゆっくりまばたきを交わそう。人との約束は片方まで。",
  },
  {
    title: "窓辺のただいま",
    mark: "灯り",
    color: "#ffd694",
    notes: [294, 440, 554],
    path: "M8 27V4H48V27 M5 28h46 M28 4v23 M9 14h38 M17 4v4l-5 6h10l-5-6 M37 28v-6l-3-3h6l-3 3",
    lines: [
      "夕方、風に焼き魚の匂いが混じった。",
      "二匹で横丁を抜け、あの窓を前足でたたく。",
      "「おかえり」　今度は、二枚のお皿が並んだ。",
    ],
    hint: "店主に小皿を返し、203号室で住人にまばたきを。猫との昼寝とまばたきは別の旅で。",
  },
  {
    title: "夜をほどく道",
    mark: "道しるべ",
    color: "#9de9dd",
    notes: [330, 494, 659],
    path: "M2 24Q28 -8 54 24M2 28H54M9 18v9M18 12v15M28 9v18M38 12v15M47 18v9 M4 33q6-3 12 0t12 0t12 0t12 0",
    lines: [
      "次の雨上がり、ぼくらは橋を引き返した。",
      "灯りの残る窓を目印に、ハチとムギを迎えに。",
      "朝露の上に、街と丘を結ぶ四匹の足跡が続く。",
    ],
    hint: "同じ旅で猫と昼寝かまばたきをし、店主に小皿を返し、203号室の住人にもまばたきを。",
  },
];

// The signed stops are the same destinations used by free exploration.
export const letters = [
  {
    stop: 0,
    place: "箱の路地",
    position: [0.36, 0, 66.25],
    color: 0xe89464,
    hint: "箱から通りへ出て、少し進んだ右側。",
    title: "紙の屋根",
    text: "箱の底に新しい新聞紙。端っこに、猫面の人がいつも着ている赤い毛糸が一本。",
  },
  {
    stop: 1,
    place: "月見横丁",
    position: [-0.36, 0, 43.48],
    color: 0x78d8c3,
    hint: "横丁の入口から店の方へ進んだ左側。",
    title: "四つの皿",
    text: "暖簾の下に小皿が四枚。二枚はぴかぴかで、あとの二枚にはまだ湯気が立っていた。",
  },
  {
    stop: 9,
    place: "森と草原",
    position: [-0.72, 0, -49.42],
    color: 0xf6c977,
    hint: "森の出口から朝日の方へ進んだ小道。",
    title: "折り目の先",
    text: "駅の切符を折った小さな舟。底には横丁の匂いと、黒い肉球の跡がついていた。",
  },
];
export const afterword =
  "三枚の紙を並べると、折り目が一本の道になった。橋のたもとでスミが鳴く。向こう岸から、ふたつの声が返ってきた。";
export function seal(i) {
  const e = endings[i];
  return `<svg class="seal" aria-hidden="true" viewBox="0 0 56 36" style="color:${e.color}"><path d="${e.path}" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" fill="none"/></svg>`;
}

// Only stable action IDs enter the album. Never render text from storage.
export const recollections = new Map([
  ["路地/隙間", "爪の先には、まだ段ボールの紙くず。"],
  ["路地/木箱", "木箱の上から、初めて横丁の灯りを見た。"],
  ["店主/小皿", "小皿を返したら、店主の目が笑った。"],
  ["ハチ/魚", "ハチとムギに届けた焼き魚の匂い。"],
  ["朝凪荘/管理室", "管理室の棚から、二階の廊下に抜けた。"],
  ["朝凪荘/外階段", "青い手すりの間を、一段ずつ上った。"],
  ["203号室の住人/コップ", "コップが転がる音に、ふたりで耳をすませた。"],
  ["203号室の住人/ソファ", "ソファの糸が、しばらく爪に引っかかっていた。"],
  ["203号室の住人/返事", "目を細めて返事をしたら、窓辺に灯りがともった。"],
  ["203号室の住人/机", "机の下で、足音が遠ざかるのを待った。"],
  ["スミ/橋", "板を渡るスミの足音が、風の中で近づいてきた。"],
  ["高架下/配管", "細い配管を渡る足もとで、雨が跳ねていた。"],
  ["高架下/排水口", "水が引くと、スミの足跡が見えた。"],
  ["スミ/雨宿り", "赤いひさしの下で、スミと雨の音を聞いた。"],
  ["駅/切符", "切符の裏の小さな種。ここまで同じ匂いをたどってきた。"],
  ["駅/穂", "駅の柵に絡まっていた穂が、ここでは一面に揺れている。"],
  ["スミ/川", "橋の向こうで、スミが扉を開けてくれた。"],
]);
const companions = ["スミ","ムギ","ハチ"];
for (const name of companions) {
  recollections.set(name+"/昼寝", name+"の隣で眠ったときも、こんなに暖かかった。");
  recollections.set(name+"/まばたき", name+"と交わした、ゆっくりとしたまばたき。");
}

export function lastMorning(memories = {}) {
  const index = endingIndex(memories);
  const keys = [...recollections.keys()].filter(key => memories[key] === true);
  const find = (...list) => list.find(key => keys.includes(key));
  const nap = find(...companions.map(name=>name+"/昼寝"));
  const blink = find(...companions.map(name=>name+"/まばたき"));
  const people = find("203号室の住人/返事","店主/小皿");
  const path = find("高架下/配管","高架下/排水口","駅/切符","駅/穂","朝凪荘/管理室",
    "203号室の住人/ソファ","203号室の住人/コップ","路地/木箱","路地/隙間");
  const first = blink || nap || people || find("ハチ/魚","スミ/橋","スミ/川") || keys[0];
  const second = [path,people,nap,...keys.slice().reverse()].find(key=>key && key!==first);
  return {
    index, keys, nap, blink,
    arrival: recollections.get(first),
    rest: recollections.get(second),
    // A short high note for the pipe, a longer fall for draining water.
    rain: find("高架下/配管","高架下/排水口"),
  };
}
