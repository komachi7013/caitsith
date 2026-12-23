// The simulation always runs at 90 Hz. Adjust only GPU buffers, in discrete
// steps with a longer recovery window so a single shader compile or tab
// switch cannot trigger repeated HDR reallocations.
export function resolution(mobile) {
  const scales = mobile ? [1, 0.9, 0.8] : [1, 0.9, 0.8, 0.7];
  let level = 0,
    elapsed = 0,
    frames = 0,
    fast = 0;
  function reset() {
    frames = elapsed = fast = 0;
  }
  function sample(ms) {
    if (ms <= 0 || ms > 250) {
      reset();
      return false;
    }
    elapsed += ms;
    frames++;
    if (elapsed < (mobile ? 1600 : 1200)) return false;
    const average = elapsed / frames;
    elapsed = frames = 0;
    fast = average < 17.2 ? fast + 1 : 0;
    if (average > (mobile ? 20 : 18.2) && level < scales.length - 1) level++;
    else if (level && fast >= 8) level--;
    else return false;
    reset();
    return true;
  }
  function ratio(w, h, dpr) {
    // Keep very large Retina desktops from allocating a full 5K HDR pass.
    const base = mobile
      ? Math.min(1.25, 1000 / Math.max(w, h))
      : Math.min(dpr, 1.6, Math.sqrt(3200000 / (w * h)));
    return Math.max(base * scales[level], Math.min(base, mobile ? 0.8 : 1));
  }
  return { sample, ratio, reset };
}

// A 120 Hz phone otherwise runs two expensive HDR passes per 60 Hz frame.
// Only skip an early callback; elapsed time stays in the simulation accumulator.
export function phoneCadence() {
  let deadline = -Infinity;
  const interval = 1000 / 60;
  return (now) => {
    if (now < deadline - 2) return false;
    deadline = (now - deadline > interval - 2 ? now : deadline) + interval;
    return true;
  };
}
