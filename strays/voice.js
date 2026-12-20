// Voice pitch, throat resonance and amplitude are controlled independently.
// A low, pulsed harmonic bed imitates alternating breaths in a purr.
export function vocalize(ctx, hz, len, pan = 0, output = ctx.destination) {
  const purring = hz < 100;
  const now = ctx.currentTime;
  const source = ctx.createOscillator(),
    filter = ctx.createBiquadFilter(),
    volume = ctx.createGain(),
    place = ctx.createStereoPanner();
  place.pan.value = pan;
  source.setPeriodicWave(
    ctx.createPeriodicWave(
      new Float32Array(9),
      new Float32Array(
        purring
          ? [0, 0.28, 0.82, 0.59, 0.3, 0.18, 0.14, 0.1, 0.07]
          : [0, 0.55, 0.46, 0.39, 0.24, 0.14, 0.091, 0.058, 0.022],
      ),
    ),
  );
  const freq = source.frequency;
  freq.setValueAtTime(hz * (purring ? 0.5 : 0.74), now);
  if (!purring) {
    for (const [t, k] of [
      [0.11, 0.98],
      [0.33, 1.17],
      [0.44, 1.14],
      [0.52, 1.16],
      [0.84, 0.86],
      [1, 0.66],
    ])
      freq.exponentialRampToValueAtTime(hz * k, now + t * len);
  }
  filter.type = purring ? "lowpass" : "bandpass";
  filter.frequency.setValueAtTime(purring ? 204 : hz * 2, now);
  filter.frequency.linearRampToValueAtTime(
    purring ? 142 : hz * 3.87,
    now + len * 0.41,
  );
  filter.frequency.linearRampToValueAtTime(
    purring ? 190 : hz * 1.65,
    now + len,
  );
  filter.Q.value = purring ? 0.45 : 1.25;
  const envelope = new Float32Array(240);
  for (let j = 0; j < 240; j++) {
    const u = j / 239;
    envelope[j] =
      Math.sin(Math.PI * u) ** 0.65 *
      (purring
        ? 0.103 * (0.63 + 0.36 * Math.cos(u * 13))
        : 0.133 * (1 - 0.37 * u));
  }
  volume.gain.setValueCurveAtTime(envelope, now, len);
  source.connect(filter).connect(volume).connect(place).connect(output);
  source.start(now);
  source.stop(now + len);
}
