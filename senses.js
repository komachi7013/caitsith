import * as T from "three";

const { smoothstep, damp } = T.MathUtils;
const scents = [
  "段ボールと路地の風", "焼き魚", "ハチの足跡", "炭火と焼き魚", "ハチの足跡",
  "ムギの足跡", "スミの足跡", "窓から流れる夕食の匂い", "布と人の匂い",
  "人の気配", "スミの足跡", "風に乗ったスミの匂い", "洗濯物の匂い",
  "木と錆びた鉄", "雨の匂い", "", "", "川風", "川の水と鉄", "朝露の草の種",
  "草の種", "風に揺れる穂", "草原のスミ"
];

// Short, spatial bell partials. Use the effects bus so muting leaves the
// visual direction available, and never start a second ambient loop.
export function chime(ctx, effects, pan, distance) {
  if (!ctx || ctx.state !== "running") return;
  const out = ctx.createStereoPanner();
  out.pan.value = pan;
  out.connect(effects);
  for (const [hz, level, length] of [[1175,.044,.67],[2368,.019,.29],[3480,.007,.16]]) {
    const o = ctx.createOscillator(), g = ctx.createGain(), now = ctx.currentTime;
    o.frequency.value = hz;
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(level / (1 + .26 * distance), now + .008);
    g.gain.exponentialRampToValueAtTime(.00001, now + length);
    o.connect(g).connect(out);
    o.start(now);
    o.stop(now + length);
  }
}

export function catSenses($) {
  const panel = $("#trace"), arrow = $("#trace i"), label = $("#trace span");
  let age = Infinity, mode = "", night = false, vision = 0, recent, source;
  let nextRing = 0, clock = 0, strength = 0;
  function reset(keepNight = false) {
    mode = "";
    recent = source = null;
    age = Infinity;
    strength = nextRing = 0;
    panel.hidden = true;
    if (keepNight) return;
    night = false;
    vision = 0;
    $("#dark").setAttribute("aria-pressed","false");
  }
  function start(code) {
    if (code === "KeyY") {
      night = !night;
      $("#dark").setAttribute("aria-pressed",String(night));
      return night;
    }
    mode = code === "KeyF" ? "scent" : "sound";
    age = 0;
    source = null;
  }
  function heard(position, radius, name) {
    recent = { point: position.clone(), radius, name, until: clock + 3.5 };
  }
  function step(dt) {
    age += dt;
    clock += dt;
    vision = damp(vision, +night, 6, dt);
    if (vision < .001 && !night) vision = 0;
    if (age > (mode === "scent" ? 6 : 5)) mode = "";
  }
  function pose(m, dt, blocked) {
    const active = !blocked && !m.air && !m.load && !m.pull && !m.shake && !m.carry && !m.bite && !m.wash && !m.sit;
    if (!active && age > .12) age = Math.max(age,1.5);
    const sample = mode === "scent" && age < 1.45 && active;
    const bend = sample ? smoothstep(age,0,.32)*(1-smoothstep(age,.95,1.45)) : 0;
    strength = damp(strength,bend*(1-.74*smoothstep(m.speed, .4, 2.6)),active?24:40,dt);
    m.sampling = strength < .001 || m.air ? 0 : strength;
    m.inhale = sample ? Math.sin((age-.32)*Math.PI*3)**2 : 0;
    m.listening = mode === "sound" && active ? smoothstep(age,0,.23)*(1-smoothstep(age,1.1,1.65)) : 0;
  }
  function show(p, yaw, stage, destination, bell, ring) {
    if (!mode) {
      if (!panel.hidden) panel.hidden = true;
      return;
    }
    if (panel.hidden) panel.hidden = false;
    let point, name;
    if (mode === "scent") {
      name = destination?.name || scents[stage];
      point = destination;
      if (stage === 15 || stage === 16) {
        name = "雨で匂いが消えた　耳を澄ます";
        point = null;
      }
    } else {
      const audible = recent && clock < recent.until && recent.point.distanceTo(p) <= recent.radius;
      const target = audible ? recent : bell;
      if (target) {
        point = target.point;
        name = target.name;
        if (source !== point) {
          source = point;
          // The ears turn to the source before the head follows.
          target.orient?.();
        }
      } else {
        source = null;
        name = "耳を澄ましている…";
      }
    }
    if (!point) arrow.hidden = true;
    if (point) {
      const dx = point.x-p.x, dz = point.z-p.z, dy = (point.y ?? p.y)-p.y;
      const angle = Math.atan2(dx,-dz) + yaw;
      const d = Math.hypot(dx,dy,dz);
      arrow.hidden = Math.hypot(dx,dz) < .20;
      arrow.style.transform = "rotate("+angle+"rad)";
      if (mode === "sound" && point === bell?.point && clock >= nextRing) {
        ring(Math.sin(angle),d);
        nextRing = clock + T.MathUtils.clamp(.52 + d*.13,.58,1.6);
      }
      name += "　" + (dy > .8 ? "上方" : dy < -.8 ? "下方" : d < 1 ? "すぐそば" : d < 4 ? "近い" : "遠い");
    }
    if (panel.dataset.mode !== mode) panel.dataset.mode = mode;
    const text = name || "匂いが薄い…";
    if (label.textContent !== text) label.textContent = text;
  }
  return { start, reset, heard, step, pose, show,
    get vision(){return vision;}, get mode(){return mode;} };
}
