// Values are normalized to 0–100, including body warmth (not degrees).
const initial = {
  full: 65,
  stamina: 100,
  tired: 15,
  wet: 0,
  warmth: 84,
  joy: 60,
};
export const friends = ["ハチ", "ムギ", "スミ", "店主", "203号室の住人"];
const limit = (x) => Math.min(100, Math.max(0, x));
export function newLife(saved) {
  const state = { ...initial, bonds: {}, memories: {}, meals: {} };
  for (const k of Object.keys(initial))
    if (Number.isFinite(saved?.[k])) state[k] = limit(saved[k]);
  for (const name of friends)
    state.bonds[name] = Number.isFinite(saved?.bonds?.[name])
      ? limit(saved.bonds[name])
      : 0;
  for (const [key, value] of Object.entries(saved?.memories ?? {}))
    if (value === true) state.memories[key] = true;
  for (const [key, value] of Object.entries(saved?.meals ?? {}))
    if (Number.isFinite(value)) state.meals[key] = limit(value);
  return state;
}
export const life = newLife();
export function bond(name, event, points) {
  const id = name + "/" + event;
  if (!friends.includes(name) || life.memories[id]) return false;
  life.memories[id] = true;
  life.bonds[name] = limit(life.bonds[name] + points);
  life.joy = limit(life.joy + 6);
  return true;
}
export function meal(id, bonus) {
  life.meals[id] = 65;
  life.full = limit(life.full + (bonus ? 85 : 55));
  life.joy = limit(life.joy + 12);
  life.warmth = limit(life.warmth + 10);
}
export function stepLife(dt, speed, sleep, launch, cozy, groom) {
  const s = life,
    running = speed > 2.95;
  for (const k in s.meals) s.meals[k] = Math.max(0, s.meals[k] - dt);
  s.full = limit(s.full - dt * (sleep ? 0.03 : 0.095 + 0.028 * speed));
  s.stamina = limit(
    s.stamina +
      dt *
        (sleep ? 30 : running ? -8 : speed < 0.1 ? 16 : 4) *
        (running ? 1 : s.full < 20 ? 0.55 : 1) -
      (launch ? 8 : 0),
  );
  s.tired = limit(
    s.tired + dt * (sleep ? -14 * (cozy ? 1.6 : 1) : 0.115 + speed * 0.072),
  );
  if (groom) s.wet = limit(s.wet - 32 * dt);
  s.warmth = limit(
    s.warmth +
      dt * (cozy ? 5 : s.wet > 52 ? -2.1 : s.warmth < 82 ? (sleep ? 3 : 1) : 0),
  );
  s.joy = limit(
    s.joy +
      dt *
        ((sleep ? (cozy ? 3 : 1) : groom ? 4 : 0) -
          (s.warmth < 35 || s.full < 15 || s.tired > 85 ? 0.27 : 0)),
  );
}
export function condition() {
  const s = life;
  if (s.warmth < 35) return "寒い。雨を避けて、誰かのそばで眠ろう。";
  if (s.wet > 60) return "毛が重い。雨宿りして毛づくろいしよう。";
  if (s.full < 25) return "お腹がすいた。青い器の焼き魚を探そう。";
  if (s.tired > 72) return "まぶたが重い。少し眠ろう。";
  if (s.stamina < 24) return "少し立ち止まって、息を整えよう。";
  if (s.joy < 40) return "爪をといだり、仲間にあいさつしたいな。";
  return s.joy >= 80
    ? "ごきげん。喉がごろごろ鳴る。"
    : "足取りは軽い。もう少し歩けそう。";
}
