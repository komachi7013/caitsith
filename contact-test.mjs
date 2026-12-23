// Called at deterministic story checkpoints in chapter-test.mjs.
// Compare the IK target (not the elevated ankle during swing) with
// opaque scene geometry sampled across the pad.
import assert from "node:assert/strict";

const checkpoints = new Set(
  "box lane gate rack avenue fish market homes midstep gallery stair balcony inside reaction latch entry lip2 release deck landing pier girders rain boxes bridge platform station forest hill seated".split(
    " ",
  ),
);

export async function checkContacts(page, name) {
  if (!checkpoints.has(name)) return;
  const report = await page.evaluate(() => {
    const { hero, others, T } = play,
      scene = hero.root.parent;
    scene.updateMatrixWorld(true);
    const mesh = scene.getObjectByName("Contact footprints");
    const { drawRange, attributes } = mesh.geometry;
    const surfaces = scene.userData.receivers;
    const quads = drawRange.count / 6;
    if (!quads || quads >= attributes.position.count / 4)
      throw Error("Empty or saturated contact buffer");
    for (let i = 0; i < quads * 4; i++) {
      const v = new T.Vector3().fromBufferAttribute(attributes.position, i);
      if (
        !surfaces.some(
          (b) =>
            !b.disabled &&
            Math.abs(b.x - v.x) <= b.w * 0.5 + 0.0001 &&
            Math.abs(b.z - v.z) <= b.d * 0.5 + 0.0001 &&
            Math.abs(v.y - (b.surface ? b.surface(v.z) : b.top)) < 0.009,
        )
      )
        throw Error("Unsupported shadow corner " + v.toArray());
    }
    const ray = new T.Raycaster(),
      objects = [];
    const ignore = new Set([hero, ...others].map((c) => c.root));
    scene.traverseVisible((o) => {
      if (
        !o.isMesh ||
        o.isSkinnedMesh ||
        // Soft vegetation and loose litter are not load-bearing.
        /^(Botany_|Grove_Moss|Kerb_)/.test(o.name) ||
        o.material.transparent ||
        (o.isInstancedMesh && o.count > 120)
      )
        return;
      for (let a = o; a; a = a.parent) if (ignore.has(a)) return;
      const geo = o.isInstancedMesh ? o : o.geometry;
      if (!geo.boundingBox) geo.computeBoundingBox();
      const box = geo.boundingBox.clone().applyMatrix4(o.matrixWorld);
      if (box.distanceToPoint(hero.root.position) < 7) objects.push([o, box]);
    });
    const down = new T.Vector3(0, -1, 0);
    function cast(v, target) {
      ray.set(v.clone().addScaledVector(down, -0.065), down);
      ray.far = 0.45;
      const hit = ray
        .intersectObjects(
          objects
            .filter(([, box]) => ray.ray.intersectsBox(box))
            .map(([o]) => o),
          false,
        )
        .find((h) => {
          if (!h.face) return false;
          const transform = h.object.matrixWorld.clone();
          if (h.instanceId != null) {
            const m = new T.Matrix4();
            h.object.getMatrixAt(h.instanceId, m);
            transform.multiply(m);
          }
          return h.face.normal.clone().transformDirection(transform).y > 0.48;
        });
      if (hit && hit.point.y - target > 0.009)
        console.log(
          "HIGH",
          hit.object.name,
          hit.object.material.name,
          hit.point
            .toArray()
            .map((x) => x.toFixed(3))
            .join(","),
        );
      return hit?.point.y ?? -Infinity;
    }
    const actors = [hero, ...others]
      .filter(
        (c) =>
          c.root.visible &&
          c.root.parent === scene &&
          c.root.position.distanceTo(hero.root.position) < 6,
      )
      .map((c) => {
        const { scale, quaternion } = c.root;
        const pads = c.feet.map((f, i) => {
          const target = c.footFloor[i];
          if (target == null) return null;
          const v = f.getWorldPosition(new T.Vector3());
          const height = Math.max(
            ...[
              [0, 0],
              [0, -0.074],
              [0, i % 2 ? 0.058 : 0.072],
              [0.035, -0.039],
              [-0.035, -0.039],
            ].map(([x, z]) =>
              cast(
                new T.Vector3(x, 0, z)
                  .multiply(scale)
                  .applyQuaternion(quaternion)
                  .add(v),
                target,
              ),
            ),
          );
          return Number.isFinite(height)
            ? Math.round(1000 * (height - target))
            : "gap";
        });
        return { name: c.root.name || "hero", pads };
      });
    return { quads, actors };
  });
  console.log("CONTACT", name, JSON.stringify(report));
  const pads = report.actors[0].pads;
  if (
    [
      "lane",
      "market",
      "midstep",
      "reaction",
      "latch",
      "entry",
      "lip2",
      "pier",
      "rain",
      "boxes",
      "station",
    ].includes(name)
  ) {
    assert.ok(
      pads.filter(Number.isFinite).length >= 3,
      name + " missing support",
    );
    assert.ok(
      pads.every((v) => v === null || Math.abs(v) <= 9),
      name + " pad offsets (mm) " + pads,
    );
  }
}
