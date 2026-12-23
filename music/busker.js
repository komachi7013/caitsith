import song from "./after-rain.mp3?url";
import nocturne from "./nocturne.mp3?url";
import daybreak from "./daybreak.mp3?url";
import { decode, fade } from "./landscape.js";

// The busker's performance is the transport for both 32-bar arrangements.
// Entering a district changes the orchestration, never the beat.
export function busker(button) {
  const track = new Audio();
  track.preload = "none";
  track.src = song;
  track.loop = true;
  let enabled = true,
    ctx,
    master,
    guitar,
    filter,
    stems;
  function show() {
    button.setAttribute("aria-pressed", String(enabled));
    button.title = enabled ? "BGMを止める (N)" : "BGMを流す (N)";
    button.querySelector(".off").style.display = enabled ? "none" : "";
  }
  function play() {
    if (!ctx || !enabled || document.hidden || !track.paused) return;
    track.play().catch((error) => {
      if (error.name === "AbortError") return;
      enabled = false;
      show();
      console.warn("BGM", error);
    });
  }
  function stop(s) {
    if (!s.source) return;
    const now = ctx.currentTime;
    s.level.gain.setTargetAtTime(0, now, 0.017);
    s.source.stop(now + 0.13);
    s.source = null;
  }
  function sync(s) {
    const now = ctx.currentTime,
      beat = track.currentTime;
    if (s.source) {
      const delta = now - s.origin - beat;
      if (Math.abs(delta - 96 * Math.round(delta / 96)) < 0.115) return;
      stop(s);
    }
    const source = ctx.createBufferSource(),
      level = ctx.createGain();
    source.buffer = s.buffer;
    source.loop = true;
    source.loopEnd = Math.min(96, s.buffer.duration);
    level.gain.value = 0;
    source.connect(level).connect(master);
    source.onended = () => {
      source.disconnect();
      level.disconnect();
    };
    source.start(now, beat % 96);
    Object.assign(s, { source, level, origin: now - beat });
  }
  track.addEventListener("pause", () => stems?.forEach(stop));
  document.addEventListener("visibilitychange", () =>
    document.hidden ? track.pause() : play(),
  );
  show();
  return {
    start(audio) {
      if (!ctx) {
        ctx = audio;
        master = ctx.createGain();
        master.gain.value = 0;
        master.connect(ctx.destination);
        guitar = ctx.createGain();
        guitar.gain.value = 0;
        filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.Q.value = -3;
        ctx
          .createMediaElementSource(track)
          .connect(filter)
          .connect(guitar)
          .connect(master);
        stems = [
          { name: "piano", url: nocturne },
          { name: "morning", url: daybreak },
        ];
      }
      play();
    },
    toggle() {
      enabled = !enabled;
      show();
      if (!enabled) track.pause();
      else play();
    },
    listen(r, quiet, active, menu) {
      if (!ctx) return;
      fade(
        ctx,
        master.gain,
        !active || !enabled ? 0 : menu ? 0.24 : quiet ? 0.53 : 1,
        quiet ? 0.05 : 0.24,
      );
      if (!active || !enabled || track.paused || track.readyState < 2) return;
      let fallback = 0;
      for (const s of stems) {
        const amount = r[s.name];
        if (amount > 0) s.lastAudible = ctx.currentTime;
        if (!amount && s.buffer && !s.source && ctx.currentTime - s.lastAudible > 12) {
          s.buffer = null;
          s.loading = false;
        }
        if (amount > 0 && !s.loading && !(ctx.currentTime < s.retryAt)) {
          s.loading = true;
          decode(s.url)
            .then((b) => (s.buffer = b))
            .catch((e) => {
              s.retryAt = ctx.currentTime + 5;
              s.loading = false;
              console.warn(s.name, e);
            });
        }
        if (!s.buffer) {
          fallback += amount;
          continue;
        }
        if (amount > 0) sync(s);
        if (s.source) {
          fade(ctx, s.level.gain, amount, 0.52);
          if (!amount && s.level.gain.value < 0.0001) stop(s);
        }
      }
      fade(ctx, guitar.gain, r.guitar + fallback, 0.54);
      fade(
        ctx,
        filter.frequency,
        14500 - 10900 * r.room - 6500 * r.shower - 4700 * r.roof,
        0.29,
      );
    },
  };
}
