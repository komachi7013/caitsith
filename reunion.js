// Only the history lives in the save. Proximity and gesture times belong
// to the current visit, including when replaying a chapter in free roam.
export function recognition(state, name) {
  const points = state.bonds[name] ?? 0;
  const knows = event => state.memories[name + "/" + event];
  const close = points >= 40;
  if (name === "203号室の住人") {
    const sofa = knows("ソファ");
    if (sofa || knows("コップ")) {
      const line = sofa
        ? close ? "「また来たの？　爪とぎはソファ以外でね」" : "「あっ、ソファはもう勘弁してね」"
        : close ? "「今日はコップを落とさないでね。おいで」" : "「この前の子だ。コップに気をつけてね」";
      return {gesture: close ? "welcome" : "caution", line};
    }
    return points ? {gesture: "welcome", line: close ? "「おかえり。ゆっくりしていってね」" : "「その声、覚えてるよ」"} : null;
  }
  if (name === "店主") {
    if (!points) return null;
    const line = knows("お届け") ? "「あの子に魚、届けてくれたんだってな」"
      : knows("小皿") ? "「お皿を拾ってくれた子だね」" : "「おっ、また来たな」";
    return {gesture: close ? "wave" : "nod", line};
  }
  if (!points) return null;
  const gesture = points >= 80 || knows("昼寝") ? "purr"
    : knows("魚") && name === "ハチ" ? "chirp"
    : close || knows("まばたき") ? "blink" : "tilt";
  return {gesture};
}

export function visits() {
  const encounters = new Map();
  function enter(name, distance, t, radius) {
    let visit = encounters.get(name);
    if (!visit) {
      visit = {inside:false, outside:t, last:-Infinity};
      encounters.set(name,visit);
    }
    if (distance > radius + 1.35) {
      if (visit.inside) {
        visit.inside = false;
        visit.outside = t;
      }
    } else if (distance <= radius && !visit.inside) {
      visit.inside = true;
      if (t - visit.last < 12 || (Number.isFinite(visit.last) && t - visit.outside < 2)) return false;
      visit.last = t;
      return true;
    }
    return false;
  }
  return {enter, reset:()=>encounters.clear()};
}

export function catWelcome(kind, age) {
  if (!kind || age < 0 || age >= 2.2) return null;
  const pulse = (delay, duration) =>
    Math.sin(Math.PI * Math.max(0, Math.min(1, (age-delay)/duration))) ** 2;
  const warm = pulse(0,2.2);
  const purr = kind === "purr";
  return {
    tilt: (kind === "tilt" ? .21 : .09) * pulse(0,1.24),
    blink: kind === "tilt" ? 0 : pulse(.34,1.02) + (purr ? .66*pulse(1.42,.72) : 0),
    happy: (purr ? 1 : kind === "tilt" ? .26 : .74) * warm,
  };
}
