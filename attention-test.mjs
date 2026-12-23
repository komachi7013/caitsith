import assert from "node:assert/strict";
import { Group } from "three";
import { attention } from "./attention.js";
import { writeFile } from "node:fs/promises";

const adult = new Group(),
  kitten = new Group(),
  rival = new Group();
kitten.scale.setScalar(0.62);
kitten.position.set(-0.6, 0, -1.25);
rival.position.set(0.6, 0, -1.25);
const track = attention(adult);
const dt = 1 / 90;
const first = track([kitten], dt);
assert.ok(first.yaw > 0 && first.pitch < 0);
assert.ok(track([rival, kitten], dt).yaw > 0);
kitten.visible = false;
assert.ok(track([rival, kitten], dt).yaw < 0);
rival.position.z = 1;
assert.equal(track([rival], dt).yaw, 0);
kitten.visible = true;
kitten.rotation.y = Math.PI;
assert.ok(attention(kitten)([adult], dt).pitch > 0);
for (let i = 0; i < 100; i++) track(null, dt);
assert.ok(track(null, dt).interest < 0.001);

// An impulse is directional. The ear leads the eye, then the skull.
// With no stimulus all four temperaments should settle at centre.
for (const tempo of [1,1.07,.86,1.19]) {
  const listen = attention(adult,tempo);
  const can = new Group();
  can.position.set(-.8,.08,-1.1);
  listen.hear(can.position,3,1.3);
  const first = listen(null,dt);
  assert.ok(first.ear > 0 && first.interest === 0 && !first.head);
  for(let i=0;i<6;i++)listen(null,dt);
  assert.ok(first.interest > .3 && !first.head);
  for(let i=0;i<30;i++)listen(null,dt);
  assert.ok(first.head > .3 && first.lift < 0);
  can.position.x = .8;
  for(let i=0;i<25;i++)listen(null,dt);
  assert.ok(first.head < -.3);
  for(let i=0;i<200;i++)listen(null,dt);
  assert.ok(!first.head && Math.abs(first.ear)<.001);
  can.position.z = 1;
  listen.hear(can.position,3,1);
  for(let i=0;i<40;i++)listen(null,dt);
  assert.ok(first.ear<-.5 && !first.head);
  listen.hear(kitten.position,3,1);
  for(let i=0;i<40;i++)listen(null,dt,false);
  assert.ok(!first.head && first.interest<.001);
}
export async function reviewAttention(page, out) {
  for (let id = 0; id < 4; id++) {
    const clip = !!process.env.ATTENTION_CLIP;
    const { frames, samples } = await page.evaluate(
      ({ id, clip }) => {
        const { hero, others, T } = rigs;
        const cat = [hero, ...others][id],
          r = cat.root;
        r.position.set(0, 0, 0);
        r.rotation.y = 0;
        // Pose helpers usually force gaze=0; omit it here to exercise
        // genuine idle motion with no active target.
        const skull = r.getObjectByName("Skull");
        const q = new T.Quaternion();
        const local = new T.Matrix4();
        let reference;
        for (let k=0;k<1080;k++) {
          cat.animate(k/90,0,false,0,false,false,false,{air:0,sneak:false,chilly:k>360},1/90);
          // Remove each cat's nonuniform body scale before decomposing.
          skull.updateWorldMatrix(true,false);
          local.copy(r.matrixWorld).invert().multiply(skull.matrixWorld);
          q.setFromRotationMatrix(local).normalize();
          if (k===180) reference=q.clone();
          if (reference && q.angleTo(reference)>.01)
            throw Error("Unprompted idle head swing: "+id);
        }
        const target = new T.Group();
        target.scale.setScalar(id === 3 ? 1 : 0.62);
        r.parent.add(target);
        studioFloor.visible = false;
        const eye = r
          .getObjectsByProperty("isMesh", true)
          .find((o) => /^EyeL/.test(o.name));
        const shader = { uniforms: {}, vertexShader: "", fragmentShader: "" };
        eye.material.onBeforeCompile(shader);
        const { gaze, aperture } = shader.uniforms;
        const frames = {},
          samples = {};
        const size = r.scale.y;
        for (let k = -90; k < 360; k++) {
          const t = k / 90;
          target.position.set(t < 1.5 ? -0.68 : 0.68, 0, -1.42);
          const blink =
            Math.sin(Math.PI * T.MathUtils.clamp((t - 2.8) / 0.84, 0, 1)) ** 2;
          const m = {
            air: 0,
            sneak: false,
            turn: 0,
            blink,
            gaze: t >= 2.5 ? 0 : undefined,
          };
          cat.animate(
            t,
            0,
            false,
            0,
            false,
            false,
            false,
            m,
            1 / 90,
            t < 0.5 ? null : [target],
          );
          if ([54, 126, 153, 290].includes(k))
            samples[k] = [gaze.value.x, gaze.value.y, aperture.value];
          if (
            k >= 0 &&
            (clip ? k % 3 === 0 : [0, 54, 108, 153, 216, 291, 351].includes(k))
          )
            frames[k] = frame(id, 0, 0.548 * size, -1.18 * size, 0.51 * size);
        }
        target.removeFromParent();
        return { frames, samples };
      },
      { id, clip },
    );
    console.log(id, samples);
    for (const [k, data] of Object.entries(frames))
      await writeFile(
        out + "/" + id + "-" + String(k / 3).padStart(3, "0") + ".jpg",
        Buffer.from(data, "base64"),
      );
    assert.ok(samples[54][0] < -0.04 && samples[153][0] > 0.04);
    assert.ok(samples[54][1] * (id === 3 ? 1 : -1) > 0.01);
    assert.ok(Math.abs(samples[126][0]) < Math.abs(samples[54][0]));
    assert.ok(samples[290][2] < 0.01);
  }
}
