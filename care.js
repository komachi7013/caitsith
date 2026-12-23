import * as T from "three";
import { life, friends, condition } from "./life.js";
import { mackerel } from "./street/fish-run.js";

const stats = [
  ["full", "満腹度"],
  ["stamina", "スタミナ"],
  ["tired", "眠気"],
  ["wet", "濡れ具合"],
  ["warmth", "体温"],
  ["joy", "幸福度"],
];
export function showLife($, place, action, canRest) {
  const bar = (name, n, value, low = false) =>
    '<div class="gauge' +
    (low ? " low" : "") +
    '"><span>' +
    name +
    '</span><i><b style="width:' +
    Math.round(n) +
    '%"></b></i><strong>' +
    value +
    "</strong></div>";
  $("#vitals").innerHTML = stats
    .map(([key, name]) => {
      const n = life[key];
      return bar(
        name,
        n,
        key === "warmth"
          ? n < 35
            ? "寒い"
            : n < 60
              ? "ひんやり"
              : "快適"
          : Math.round(n) + "%",
        ["wet", "tired"].includes(key) ? n > 70 : n < 30,
      );
    })
    .join("");
  $("#bonds").innerHTML = friends
    .map((name, i) => {
      const n = life.bonds[name];
      return bar(
        name,
        n,
        n === 0
          ? "—"
          : n >= 80
            ? i < 3
              ? "相棒"
              : "安心"
            : n >= 40
              ? i < 3
                ? "仲良し"
                : "信頼"
              : "顔見知り",
      );
    })
    .join("");
  $("#condition").textContent = condition();
  $("#restPlace").textContent = place;
  $("#careAction").textContent = action || "毛づくろい";
  $("#careAction").disabled = !canRest;
  $("#restAction").disabled = !canRest;
}

// Reuse the fish model and bowl geometry. Dishes stay at their physical locations.
export function dishes(street, outer) {
  const base = new T.Group();
  const rim = new T.Mesh(
    new T.TorusGeometry(0.169, 0.012, 8, 36),
    new T.MeshStandardMaterial({ color: 0xf2dfb4 }),
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.058;
  const ceramic = new T.Mesh(
    new T.CylinderGeometry(0.168, 0.127, 0.052, 36),
    new T.MeshStandardMaterial({ color: 0x2989a9, roughness: 0.25 }),
  );
  ceramic.position.y = 0.031;
  const fish = mackerel();
  fish.position.y = 0.099;
  base.add(rim, ceramic, fish);
  const sites = [
    ["lane", "路地の入口", -0.71, 0, 68],
    ["shop", "浜焼き店", -1.86, 0, 39.08],
    ["home", "外階段の手前", 0.78, 0, 13],
    ["room", "203号室", 4.27, 2.507, -5.72],
    ["deck", "朝凪荘の屋上", 1.28, 4.4, 53.1],
    ["rain", "高架の柱", -1.06, 0, 1.6],
    ["station", "こもれび駅", -1.34, 0, -27.6],
    ["demo", "路地の入口", 0.71, 0, 6.53],
  ].map(([id, name, x, y, z], i) => {
    const model = base.clone();
    model.position.set(x, y, z);
    const outside = i >= 4 && i <= 6;
    (outside ? outer : street).add(model);
    model.visible = false;
    return { id, name, model, outside };
  });
  function findDish(p, away, story) {
    let closest,
      dist = Infinity;
    for (const site of sites) {
      const { id, model } = site;
      model.visible =
        away === site.outside &&
        (id === "demo") !== story.story &&
        (id !== "room" || life.bonds["203号室の住人"] >= 40);
      if (!model.visible) continue;
      model.children[2].visible = !life.meals[id];
      const d = model.position.distanceTo(p);
      if (d < dist && model.children[2].visible) {
        closest = site;
        dist = d;
      }
    }
    return {
      near:
        dist < 0.91 && Math.abs(p.y - closest.model.position.y) < 0.2
          ? closest
          : null,
      guide: closest,
      dist,
    };
  }
  const shop = sites.find(site => site.id === "shop").model;
  findDish.serving = shop.position.clone().add(fish.position);
  return findDish;
}
