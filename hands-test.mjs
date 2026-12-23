import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";

export async function reviewPeople(page, out) {
  const n = await page.evaluate(() => {
    const { scene, T, hero } = rigs;
    const studio = hero.root.parent;
    const fish = scene.getObjectByName("OfferedFish");
    studio.add(fish);
    for (const root of humans) {
      const nodes = root.getObjectsByProperty("isBone", true);
      const skin = root
        .getObjectsByProperty("isSkinnedMesh", true)
        .find((o) => o.material.name.includes("skin"));
      const { skinIndex, skinWeight } = skin.geometry.attributes;
      const used = new Set();
      for (let i = 0; i < skinIndex.count; i++) {
        let total = 0;
        for (let j = 0; j < 4; j++) {
          const weight = skinWeight.getComponent(i, j);
          if (weight > 0.001)
            used.add(skin.skeleton.bones[skinIndex.getComponent(i, j)]);
          total += weight;
        }
        if (Math.abs(total - 1) > 0.001) throw Error("Unbound skin");
      }
      const fingers = nodes.filter((b) =>
        /(Wrist|Index|Ring|Middle|Pinky|Thumb)\d?[LR]$/.test(b.name),
      );
      if (fingers.length !== 32 || !fingers.every((b) => used.has(b)))
        throw Error(
          "Unweighted joints: " +
            root.name +
            " " +
            fingers.filter((b) => !used.has(b)).map((b) => b.name),
        );
    }
    window.take = (actor, point, offset) => {
      const { canvas } = rigs;
      for (const c of [rigs.hero, ...rigs.others]) c.root.visible = false;
      for (const h of humans) h.visible = h === actor;
      const camera = new T.PerspectiveCamera(32, 1.6, 0.012, 12);
      camera.position
        .copy(point)
        .add(
          new T.Vector3(...offset).applyAxisAngle(
            new T.Vector3(0, 1, 0),
            actor.rotation.y,
          ),
        );
      camera.lookAt(point);
      canvas.render(studio, camera);
      return canvas.domElement.toDataURL("image/jpeg", 0.93).split(",")[1];
    };
    window.offering = fish;
    return humans.length;
  });
  assert.equal(n, process.env.TOUCH_COATS ? 7 : 9);
  console.log("Weighted hand bones", 32 * n);
  for (const id of [0, 1, 2]) {
    const { shots, range, eyes, contact } = await page.evaluate(
      ({ id, clip }) => {
        const { T, animatePeople, react } = rigs;
        const actor = humans[id],
          name = actor.name;
        const side = id === 2 ? "R" : "L";
        const joint = (n) => actor.getObjectByName(name + n);
        const wrist = joint("Wrist" + side);
        const root = actor.position;
        const shots = {},
          range = [],
          eyes = [],
          contact = [];
        const pos = (b) => b.getWorldPosition(new T.Vector3());
        const v = new T.Vector3();
        const start = 10 * id;
        const event = ["voice", "noise", "food"][id];
        for (let k = 0; k < 270; k++) {
          const t = start + k / 90;
          if (k === 90) react(event, t);
          v.copy(root).add(
            new T.Vector3(
              id === 0 ? 1.03 : 0.68,
              0,
              id === 0 ? 2.7 - Math.min(k / 90, 1) * 1.03 : 1.41,
            ).applyAxisAngle(new T.Vector3(0, 1, 0), actor.rotation.y),
          );
          animatePeople(v, t, 1 / 90);
          range.push(
            joint("Middle2" + side).quaternion.angleTo(new T.Quaternion()),
          );
          eyes.push(joint("Eye1").rotation.y);
          if (id === 2 && k > 120 && k < 168)
            contact.push(pos(joint("Middle1R")).distanceTo(offering.position));
          if (clip ? k % 3 === 0 : [66, 123, 153, 177, 210].includes(k)) {
            const which = String(k / 3).padStart(3, "0");
            const hand = pos(wrist).lerp(pos(joint("Middle2" + side)), 0.72);
            const target = root
              .clone()
              .add(
                new T.Vector3(0, id === 0 ? 0.9 : id === 1 ? 1.33 : 1.12, 0),
              );
            shots[id + "full" + which] = take(
              actor,
              target,
              id === 0 ? [2.28, -0.19, 2.83] : [0.81, -0.38, 2.42],
            );
            shots[id + "hand" + which] = take(
              actor,
              hand,
              id === 2 ? [-0.22, 0.16, 0.56] : [0.41, 0.04, 0.42],
            );
          }
        }
        return { shots, range, eyes, contact };
      },
      { id, clip: !!process.env.HAND_CLIP },
    );
    for (const [key, img] of Object.entries(shots))
      await writeFile(out + "/" + key + ".jpg", Buffer.from(img, "base64"));
    const span = (a) => Math.max(...a) - Math.min(...a);
    console.log(
      id,
      span(range),
      span(eyes),
      contact.length ? Math.max(...contact) : null,
    );
    assert.ok(span(range) > 0.035 && span(eyes) > 0.015);
    if (id === 2) assert.ok(Math.max(...contact) < 0.065);
  }
}
