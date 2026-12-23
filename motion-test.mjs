// Run with MOTION=1 FAST=1 node chapter-test.mjs.
import assert from "node:assert/strict";

const samples = [];
export async function checkMotion(page, name) {
  if (name === "lip2") {
    const result = await page.evaluate(() => {
      const { hero, T, crossing, sim, airTime } = play;
      const scene = hero.root.parent;
      const line = scene.getObjectByName("Roof clothesline");
      const clips = line.children[0],
        pose = new T.Matrix4();
      const t0 = airTime.value;
      let gap = 0,
        min = Infinity,
        max = -Infinity;
      try {
        for (let n = 0; n < 60; n++) {
          crossing.step(t0 + n * 0.1, sim.p, 0, sim);
          if (!line.visible) throw Error("missing wind cue");
          for (let i = 0; i < 4; i++) {
            const p = scene.getObjectByName("Roof towel " + i).geometry
              .attributes.position;
            for (let j = 0; j < 2; j++) {
              clips.getMatrixAt(2 * i + j, pose);
              const v = new T.Vector3().fromBufferAttribute(p, 1 + j * 10);
              gap = Math.max(
                gap,
                v.distanceTo(new T.Vector3().setFromMatrixPosition(pose)),
              );
            }
            const x = p.getX(6) - p.getX(p.count - 7);
            min = Math.min(min, x);
            max = Math.max(max, x);
          }
        }
      } finally {
        crossing.step(t0, sim.p, 0, sim);
      }
      return { gap, travel: max - min };
    });
    console.log("cloth", result);
    assert.ok(result.gap < 0.001 && result.travel > 0.4);
  }
  if (
    !["arrival", "platform", "cab", "station", "dwell", "fork", "forest"].includes(name)
  )
    return;
  const result = await page.evaluate(() => {
    const { hero, T } = play,
      train = hero.root.parent.getObjectByName("FirstLightExpress");
    const wheels = train.children.filter((o) => o.name.startsWith("Axle_"));
    const z = train.position.z,
      matrix = new T.Matrix4();
    let error = 0;
    const pivots = new Set();
    for (const wheel of wheels) {
      for (let i = 0; i < wheel.count; i++) {
        wheel.getMatrixAt(i, matrix);
        const e = matrix.elements;
        const angle = (z + 28.16) / 0.337;
        error = Math.max(
          error,
          Math.abs(e[5] - Math.cos(angle)),
          Math.abs(e[6] - Math.sin(angle)),
          Math.abs(e[13] - 0.337 - 0.085),
        );
        pivots.add(e[14]);
      }
    }
    return {
      z,
      error,
      count: pivots.size,
      phase: wheels[0].instanceMatrix.version,
    };
  });
  console.log("wheel", name, result);
  assert.equal(result.count, 8);
  assert.ok(result.error < 0.00001);
  samples.push(result);
  if (name === "forest") {
    assert.ok(samples.some((o) => o.z < -28.17));
    assert.ok(samples.some((o) => o.z > -28.15));
    assert.ok(
      samples.some(
        (o, i) => i && o.z === -28.16 && samples[i - 1].phase === o.phase,
      ),
      "no stationary pair",
    );
  }
}
