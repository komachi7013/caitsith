// Sample the playable rig at 30 fps, including the real Rapier jump trajectory.
import { chromium } from "playwright";
import { writeFileSync } from "node:fs";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage();
  await page.goto(process.env.GAME_URL || "http://127.0.0.1:5174");
  const samples = await page.evaluate(async () => {
    const { createHero } = await import("/hero.js");
    const { setup } = await import("/physics.js");
    const { V } = await import("/world.js");
    const cat = await createHero(),
      sim = await setup();
    const bones = [];
    cat.root.traverse((n) => {
      if (n.isBone) bones.push(n);
    });
    const folds = cat.root.getObjectsByProperty("isMesh", true)
      .filter((o) => /^(Upper|Lower)Fold/.test(o.name));
    if (folds.length !== 4) throw Error("Missing eyelid meshes");
    const clips = [],
      dt = 1 / 90;
    for (let i = 0; i < 540; i++) {
      const d = i < 63 || i > 493 ? 0 : 1;
      const speed = i < 183 ? 1 : i < 261 ? 2.35 : i < 344 ? 4.25 : 2;
      // The animation is in-place; use an unobstructed strip of pavement.
      sim.p.z = 5;
      sim.move(new V(0, 0, -d), speed, i === 378, dt);
      cat.animate(
        i * dt,
        sim.motion.speed,
        false,
        0,
        false,
        false,
        false,
        { ...sim.motion, sneak: i < 183 && d === 1 },
        dt,
      );
      cat.root.updateMatrixWorld(true);
      if (i % 3 === 0)
        clips.push({
          height: sim.p.y - 0.006,
          lids: Object.fromEntries(folds.map((o) => [
            o.name, Object.fromEntries(Object.entries(o.morphTargetDictionary)
              .map(([name, i]) => [name, o.morphTargetInfluences[i]])),
          ])),
          matrices: bones.map((b) =>
            b.matrixWorld.toArray().map((x) => +x.toFixed(7)),
          ),
        });
    }
    return { names: bones.map((b) => b.name), clips };
  });
  if (
    samples.clips.some((frame) =>
      frame.matrices.flat().some((x) => !Number.isFinite(x)),
    )
  )
    throw new Error("Invalid pose");
  // The walk-to-jump sequence must never lengthen an individual segment
  // to reach a planted foot. Compare each side to its own standing pose.
  for (const side of ["L","R"]) {
    for (const chain of [["Humerus","Radius","Carpus"],["Femur","Tibia","Hock"]]) {
      const ids = chain.map(name => samples.names.indexOf(name + side));
      for (let i=0; i<2; i++) {
        const lengths = samples.clips.map(({matrices}) => {
          const a = matrices[ids[i]], b = matrices[ids[i+1]];
          return Math.hypot(a[12]-b[12], a[13]-b[13], a[14]-b[14]);
        });
        const frame = lengths.findIndex(length => Math.abs(length-lengths[0]) > .001);
        if (frame >= 0) throw Error(`${chain[i]}${side} stretched at frame ${frame+1}`);
      }
    }
  }
  writeFileSync("poses.json", JSON.stringify(samples));
  console.log(samples.names.length, samples.clips.length);
} finally {
  await browser.close();
}
