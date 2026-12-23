import traffic from "./traffic.mp3?url";
import voices from "./voices.mp3?url";
import kitchen from "./kitchen.mp3?url";
import wind from "./wind.mp3?url";
import rain from "./rain.mp3?url";
import current from "./current.mp3?url";
import leaves from "./leaves.mp3?url";

// A single low-rate decoder keeps the two long mono scores below 19 MB together.
let decoder;
export async function decode(url) {
  const response = await fetch(url);
  if (!response.ok) throw Error("Sound asset " + response.status);
  decoder ??= new OfflineAudioContext(1, 1, 24000);
  const raw = await decoder.decodeAudioData(await response.arrayBuffer());
  // All source renders are whole seconds. Some MP3 decoders retain a frame
  // of priming at the start, others trim it or keep it at the tail.
  const samples = raw.getChannelData(0),
    rate = raw.sampleRate;
  const frames = Math.round(raw.duration) * rate,
    extra = raw.length - frames;
  if (extra < 0) return raw;
  let head = 0,
    tail = 0;
  for (let i = 0; i < extra; i++) {
    head += samples[i] ** 2;
    tail += samples[raw.length - 1 - i] ** 2;
  }
  const first = head < tail ? extra : 0;
  const data = samples.subarray(first, first + frames);
  const score = frames === 96 * rate;
  // Overlap the two ends of noise beds. Keep all 128 beats of the score.
  const join = score ? 0 : Math.round(0.068 * rate);
  const loop = decoder.createBuffer(1, frames - join, rate);
  const pcm = loop.getChannelData(0);
  pcm.set(data.subarray(join));
  if (score) {
    for (let i = 0; i < 72; i++) {
      pcm[i] *= i / 72;
      pcm[pcm.length - 1 - i] *= i / 72;
    }
  } else
    for (let i = 0; i < join; i++) {
      const j = pcm.length - join + i,
        theta = (i * Math.PI) / (2 * join);
      pcm[j] = pcm[j] * Math.cos(theta) + data[i] * Math.sin(theta);
    }
  return loop;
}
const ramp = (x, a, b) => {
  const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
const near = (x, a, b) => 1 - ramp(Math.abs(x), a, b);
const rand = (a, b) => a + (b - a) * Math.random();

// Match both coordinate systems on the apartment roof. A checkpoint changes
// the objective, never the sound. Returning to a street brings its sound back.
export function region(p, away, demo = false) {
  const { x, y, z } = p;
  const roof = away ? ramp(z, 6, 16) : ramp(y, 2.6, 4.38) * ramp(-z, 5.7, 9);
  const market = away || demo ? 0 : ramp(z, 22, 31) * ramp(z, 52, 44);
  const room = away
    ? 0
    : ramp(x, 2.68, 3.82) * ramp(y, 2.2, 2.5) * ramp(-z, 3, 4) * (1 - roof);
  const home = away ? 0 : (demo ? 0.44 : ramp(z, 29, 18)) * (1 - roof);
  const shower = away ? ramp(z, 17, 7) * ramp(z, -21, -11) : 0;
  const cover = away ? ramp(z, 0.45, 1.45) * ramp(z, 5.06, 4.08) : 0;
  const river = away ? near(z + 18.3, 3.2, 11) : 0;
  const trees = away ? ramp(-z, 30, 40) : 0;
  const meadow = away ? ramp(-z, 45, 55) : 0;
  const dawn = away ? ramp(-z, 14, 48) : 0;
  const city = away ? ramp(z, -35, -17) : 1;
  const lane = city * (1 - roof);
  const night = demo ? 0 : away ? 1 : ramp(z, 29, 6);
  const calm = room * 0.44 + shower * 0.46 + river * 0.18;
  return {
    roof,
    market,
    home,
    room,
    cover,
    shower,
    river,
    trees,
    meadow,
    guitar:
      (demo ? 0.215 : 0.16 + 0.075 * market) * (1 - night * 0.88) * (1 - calm),
    piano: 0.188 * night * (1 - dawn) * (1 - calm),
    morning: 0.224 * dawn * (0.77 + 0.23 * meadow),
    traffic:
      (0.122 * lane + 0.058 * roof) *
      (1 - 0.68 * home) *
      (1 - 0.68 * room) *
      (1 - 0.55 * shower),
    voices:
      (demo
        ? 0.025
        : 0.144 * market + 0.036 * home + 0.027 * lane * (1 - shower)) *
      (1 - 0.48 * room) *
      city,
    kitchen: 0.112 * market + (0.078 + 0.055 * room) * home,
    wind: 0.187 * roof + 0.048 * river + 0.064 * meadow + 0.042 * shower,
    rain: 0.226 * shower * (1 - 0.61 * cover),
    current: 0.21 * river,
    leaves: 0.124 * trees * (1 - 0.38 * meadow) + 0.032 * home * (1 - room),
    birds: away ? ramp(-z, 22, 38) * (0.94 - 0.34 * meadow) : 0,
  };
}
const targets = new WeakMap();
export function fade(ctx, param, value, time = 0.34) {
  const previous = targets.get(param);
  if (
    value === previous ||
    (value !== 0 &&
      Math.abs(value - previous) < Math.max(0.00015, Math.abs(value) * 0.005))
  )
    return;
  targets.set(param, value);
  param.setTargetAtTime(value, ctx.currentTime, time);
}
export function landscape(ctx, out) {
  const bus = ctx.createGain();
  bus.gain.value = 0;
  bus.connect(out);
  // Short asymmetric early reflections open up the alley. Sound in the
  // underpass bounces further before the opening onto the river.
  const reflections = ctx.createGain();
  reflections.gain.value = 0;
  for (const [time, side] of [
    [0.037, -0.84],
    [0.061, 0.79],
  ]) {
    const delay = ctx.createDelay(0.1),
      wall = ctx.createBiquadFilter(),
      pan = ctx.createStereoPanner();
    delay.delayTime.value = time;
    wall.frequency.value = 2900;
    pan.pan.value = side;
    bus.connect(delay).connect(wall).connect(pan).connect(reflections);
  }
  reflections.connect(out);
  function channel() {
    const eq = ctx.createBiquadFilter(),
      pan = ctx.createStereoPanner(),
      gain = ctx.createGain();
    eq.type = "lowpass";
    eq.Q.value = -3;
    eq.frequency.value = 10500;
    gain.gain.value = 0;
    eq.connect(pan).connect(gain).connect(bus);
    return { eq, pan, gain };
  }
  const beds = Object.entries({
    traffic,
    voices,
    kitchen,
    wind,
    rain,
    current,
    leaves,
  }).map(([name, url]) => ({ name, url, ...channel() }));
  async function start(b) {
    b.loading = true;
    try {
      const buffer = await decode(b.url);
      const loop = ctx.createBufferSource();
      loop.buffer = buffer;
      loop.loop = true;
      loop.connect(b.eq);
      b.loop = loop;
      loop.start(0, rand(0, buffer.duration));
    } catch (e) {
      b.retryAt = ctx.currentTime + 5;
      console.warn(b.name, e);
    } finally {
      b.loading = false;
    }
  }
  // Only short one-shots allocate nodes. Every phrase owns its final release.
  function note(
    delay,
    duration,
    f,
    end,
    level,
    pan,
    curve = 0,
    attack = 0.006,
  ) {
    const osc = ctx.createOscillator(),
      gain = ctx.createGain(),
      side = ctx.createStereoPanner();
    const t = ctx.currentTime + 0.012 + delay;
    side.pan.value = pan;
    osc.frequency.setValueAtTime(f, t);
    osc.frequency.exponentialRampToValueAtTime(
      Math.sqrt(f * end) * (1 + curve),
      t + duration * 0.46,
    );
    osc.frequency.exponentialRampToValueAtTime(end, t + duration);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(level, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.00001, t + duration);
    osc.connect(gain).connect(side).connect(bus);
    osc.start(t);
    osc.stop(t + duration + 0.005);
  }
  function song(amount, pan) {
    const phrase =
      Math.random() < 0.5
        ? [
            [0, 0.19, 2320, 3190],
            [0.21, 0.24, 3120, 2020],
            [0.46, 0.16, 2420, 3460],
          ]
        : [
            [0, 0.32, 1770, 2090],
            [0.32, 0.2, 2100, 2680],
            [0.51, 0.33, 2120, 1560],
          ];
    const transpose = rand(0.83, 1.21);
    for (const [delay, dur, f, to] of phrase) {
      note(
        delay,
        dur,
        f * transpose,
        to * transpose,
        0.018 * amount,
        pan,
        0.13,
        0.034,
      );
      note(
        delay,
        dur * 0.84,
        f * 2 * transpose,
        to * 2 * transpose,
        0.002 * amount,
        pan,
        0.13,
        0.026,
      );
    }
    if (Math.random() < 0.62)
      for (let j = 0; j < 4; j++)
        note(
          0.94 + j * 0.096,
          0.114,
          3280,
          2550,
          0.007 * amount,
          -pan,
          0.035,
          0.016,
        );
  }
  let joint,
    drop = 0,
    bird = 0,
    foot = 0,
    tick = 0;
  const rumble = channel();
  rumble.eq.frequency.value = 270;
  const noise = ctx.createBufferSource();
  noise.buffer = ctx.createBuffer(1, 48000, 24000);
  const samples = noise.buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = rand(-1, 1);
  noise.loop = true;
  noise.connect(rumble.eq);
  noise.start();
  return (r, p, yaw, train, active, duck) => {
    const t = ctx.currentTime;
    fade(
      ctx,
      bus.gain,
      active ? (duck ? 0.53 : 1) : 0,
      active && !duck ? 0.24 : 0.07,
    );
    if (!active) return;
    fade(
      ctx,
      reflections.gain,
      0.032 +
        0.12 * r.market +
        0.084 * r.home +
        0.19 * r.cover +
        0.07 * r.shower,
      0.24,
    );
    const speed = train?.trainSpeed || 0,
      dz = (train?.trainZ ?? 0) - p.z;
    const pass = train?.search?.pass ?? 0;
    const overhead = Math.sin(Math.PI * pass) ** 2;
    const wheels = overhead + (speed / 9) * near(dz, 6, 23) * ramp(-p.z, 6, 13);
    const side = Math.cos(yaw),
      along = Math.sin(yaw);
    const trackPan =
      overhead > 0
        ? (pass - 0.5) * 1.56 * side
        : (0.79 * (side * (4.67 - p.x) - along * dz)) /
          Math.hypot(4.67 - p.x, dz);
    fade(ctx, rumble.gain.gain, wheels * 0.49, 0.18);
    fade(ctx, rumble.pan.pan, trackPan, 0.1);
    const tie = Math.floor(
      overhead > 0 ? pass * 12 : (train?.trainZ || 0) / 2.64,
    );
    if (tie !== joint && wheels > 0.025) {
      for (const d of [0, 0.084]) {
        note(d, 0.13, 205, 78, 0.048 * wheels, trackPan);
        note(d, 0.071, 866, 540, 0.014 * wheels, trackPan);
      }
    }
    joint = tie;
    if (t < tick) return;
    tick = t + 0.044;
    for (const b of beds) {
      const volume = r[b.name];
      if (volume > 0) b.lastAudible = t;
      if (volume > 0.001 && !b.loop && !b.loading && !(t < b.retryAt)) start(b);
      // Keep the overlap for backtracking. Once the fade is over, remove
      // the looping source so the audio thread can release the decoded PCM.
      if (b.loop && volume === 0 && t - b.lastAudible > 8 && b.gain.gain.value < .0001) {
        b.loop.stop();
        b.loop.disconnect();
        b.loop = null;
      }
      if (!b.loop) continue;
      const local = b.name === "voices" || b.name === "traffic";
      const freq = local
        ? 6800 - 5500 * r.room - 4300 * r.roof
        : b.name === "rain"
          ? 9800 - 7900 * r.cover
          : b.name === "kitchen"
            ? 4100 + 4900 * r.room + 4900 * r.market
            : 10500;
      const pan =
        b.name === "kitchen"
          ? 0.6 * r.home - 0.42 * r.market
          : b.name === "voices"
            ? 0.37 * Math.cos(0.39 * t)
            : b.name === "traffic"
              ? 0.46 * Math.sin(0.27 * t)
              : b.name === "wind"
                ? 0.4 * Math.sin(0.48 * t)
                : b.name === "current"
                  ? -0.38
                  : 0.21;
      fade(ctx, b.gain.gain, volume);
      fade(ctx, b.eq.frequency, freq, 0.18);
      fade(ctx, b.pan.pan, pan * side, 0.16);
    }
    if (t > bird && r.birds > 0.02) {
      song(r.birds, rand(0.24, 0.81) * (Math.random() < 0.5 ? -1 : 1) * side);
      bird = t + rand(1.65, 4.8);
    }
    if (t > drop && r.shower > 0.06) {
      const f = rand(540, 1780);
      note(
        0,
        0.135,
        f,
        f * 1.51,
        r.shower * (0.008 + 0.016 * r.cover),
        rand(-0.83, 0.83),
        0.12,
        0.002,
      );
      drop = t + rand(0.09, 0.59);
    }
    if (t > foot && r.market > 0.12) {
      const a = rand(-0.75, 0.75) * side;
      for (let j = 0; j < 5; j++)
        note(
          j * 0.34,
          0.112,
          rand(168, 220),
          72,
          r.market * 0.018,
          a * (1 - j * 0.32),
        );
      foot = t + rand(2.2, 5.6);
    }
  };
}
