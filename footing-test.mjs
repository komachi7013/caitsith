// Run with FOOTING=1 node character-test.mjs. Measure deformed skin as
// well as the bone centres so toes crossing the stair nosing are covered.
import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
export async function checkFooting(page, out) {
  for (let id = 0; id < 4; id++) {
    const report = await page.evaluate(
      ({ id, movie }) => {
        const { T, hero, others, canvas } = rigs,
          cats = [hero, ...others],
          cat = cats[id],
          r = cat.root,
          studio = r.parent;
        for (const c of cats) c.root.visible = c === cat;
        for (const h of humans) h.visible = false;
        r.userData.curlUp = false;
        r.rotation.set(0, 0, 0);
        const scale = r.scale.y;
        const slab = [{ x: 0, z: 0, w: 12, d: 12, top: 0 }];
        studio.userData.localSupports = () => slab;
        const shade = new T.Mesh(
          new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
          new T.MeshBasicMaterial({ transparent: true, depthWrite: false }),
        );
        const tex = document.createElement("canvas");
        tex.width = tex.height = 64;
        const ctx = tex.getContext("2d"),
          grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
        grad.addColorStop(0, "#0c0915");
        grad.addColorStop(1, "#0c091500");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 64, 64);
        shade.material.map = new T.CanvasTexture(tex);
        const pads = cat.feet.map(() => {
          const mesh = shade.clone();
          mesh.material = shade.material.clone();
          mesh.scale.set(0.15 * scale, 1, 0.19 * scale);
          studio.add(mesh);
          return mesh;
        });
        const view = new T.OrthographicCamera(
          -1.1,
          1.1,
          0.6875,
          -0.6875,
          0.01,
          30,
        );
        const stairs = new T.Group();
        studio.add(stairs);
        for (let i = 0; i < 24; i++) {
          const h = 1.3 + i * 0.125;
          const step = new T.Mesh(
            new T.BoxGeometry(4, h, 0.245),
            new T.MeshStandardMaterial({ color: i % 2 ? 0x826959 : 0x9b8270 }),
          );
          step.position.set(0, h / 2 - 1.3, -(i - 0.5) * 0.245);
          stairs.add(step);
        }
        const body = r
          .getObjectsByProperty("isMesh", true)
          .find((o) => o.name.startsWith("Body"));
        const p = body.geometry.attributes.position,
          points = [[], [], [], []],
          v = new T.Vector3();
        for (let i = 0; i < p.count; i++)
          if (p.getY(i) < 0.024 && Math.abs(p.getX(i)) > 0.032)
            points[(p.getZ(i) < 0 ? 1 : 0) + (p.getX(i) > 0 ? 2 : 0)].push(i);
        const shots = {},
          stats = {};
        for (const mode of ["walk", "stairs", "down", "drop"]) {
          const down = mode === "down",
            climb = mode === "stairs" || down,
            leap = mode === "drop";
          r.rotation.y = down ? Math.PI : 0;
          const deck = (z) => 0.125 * Math.max(0, Math.ceil(-z / 0.245));
          studioFloor.visible = !climb;
          stairs.visible = climb;
          let old,
            slip = [],
            min = 1,
            peak = 0,
            front = -1,
            hind = -1,
            contacts = 0;
          for (let k = -45; k <= 126; k++) {
            const u = Math.min(1, Math.max(0, (k - 24) / 54)),
              air = leap && k > 24 && k < 78;
            const speed =
              k < 0 ? 0 : leap ? (air ? 2 : 0) : Math.min(1, k / 18) * 1.08;
            const travel = ((Math.max(0, k - 9) * 1.08) / 90) * scale;
            const z = leap ? -1.2 * u : down ? -2.45 + travel : -travel;
            const h = climb
              ? Math.max(0, 0.5 - z / 0.245) * 0.125
              : leap
                ? 2.16 * u * (1 - u)
                : 0;
            r.position.set(0, 0.007 + h, z);
            const age = (k - 78) / 90;
            const m = {
              air: air ? (k - 24) / 90 : 0,
              vy: air ? 3.6 * (1 - 2 * u) : 0,
              flightPhase: u,
              deck: climb ? deck : null,
              load: leap && k <= 24 ? Math.max(0, (k - 15) / 9) : 0,
              impact:
                leap && age >= 0 && age < 0.205
                  ? Math.sin((Math.PI * age) / 0.205) ** 1.5
                  : 0,
              followThrough:
                leap && age >= 0 ? Math.max(0, 1 - age / 0.095) ** 2 : 0,
            };
            const feet = pose(id, speed, m, k + 45);
            if (k < 0) continue;
            for (let j = 0; j < 4; j++) {
              const f = feet[j],
                floor = climb ? deck(f[2]) : 0;
              const y = f[1] - 0.03 * scale - floor;
              if (!air && y < 0.012) contacts++;
              if (
                old &&
                Math.abs(y) < 0.012 &&
                Math.abs(old[j][1] - 0.03 * scale - floor) < 0.012 &&
                k > 26 &&
                k < 120
              )
                slip.push(Math.hypot(f[2] - old[j][2], f[0] - old[j][0]));
              if (leap && age >= 0 && y < 0.012) {
                if (j % 2 && front < 0) front = k - 78;
                if (!(j % 2) && hind < 0) hind = k - 78;
              }
              for (const i of points[j]) {
                body.getVertexPosition(i, v);
                v.applyMatrix4(body.matrixWorld);
                min = Math.min(min, v.y - (climb ? deck(v.z) : 0));
              }
              peak = Math.max(peak, y);
            }
            old = feet;
            if (
              movie ? k % 3 === 0 && k < 126 : [56, 78, 82, 87, 97].includes(k)
            ) {
              const y = (climb ? h : 0) + 0.43 * scale + (leap ? 0.15 : 0);
              view.zoom = 1 / (scale + (leap ? 0.32 : 0));
              view.updateProjectionMatrix();
              view.position.set(3, y + 0.42, z + 0.22);
              view.lookAt(0, y, z + 0.09);
              feet.forEach(([x, y, z], i) => {
                const floor = cat.footFloor?.[i] ?? (climb ? deck(z) : 0);
                pads[i].position.set(x, floor + 0.003, z);
                pads[i].material.opacity =
                  0.76 * Math.exp(-Math.max(0, y - floor - 0.03 * scale) * 28);
              });
              canvas.render(studio, view);
              shots[mode + k] = canvas.domElement
                .toDataURL("image/jpeg", 0.88)
                .split(",")[1];
            }
          }
          stats[mode] = {
            contacts,
            min,
            front,
            hind,
            peak,
            slip: slip.reduce((a, b) => a + b, 0) / Math.max(1, slip.length),
            n: slip.length,
          };
        }
        studio.remove(stairs, ...pads);
        delete studio.userData.localSupports;
        return { shots, stats };
      },
      { id, movie: !!process.env.MOVIE },
    );
    console.log(id, JSON.stringify(report.stats));
    for (const [mode, metric] of Object.entries(report.stats)) {
      assert.ok(
        metric.min > -0.006,
        "toe penetration " + id + " " + mode + " " + metric.min,
      );
      assert.ok(
        metric.contacts > 110 && metric.n > 35,
        "missing stance " + id + " " + mode,
      );
    }
    assert.ok(report.stats.walk.slip < 0.001);
    assert.equal(report.stats.drop.front, 0);
    assert.ok(report.stats.drop.hind >= 3 && report.stats.drop.hind <= 12);
    for (const [name, data] of Object.entries(report.shots))
      await writeFile(
        out + "/" + id + name + ".jpg",
        Buffer.from(data, "base64"),
      );
  }
}
