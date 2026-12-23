import { localSupports } from "./footing.js";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import timber from "./street/maps/timber.jpg";
import { setup } from "./physics.js";

// Independent local coordinates keep the outer world and its checkpoints intact.
export async function hideaways(finishSurfaces) {
  const scene = new T.Scene(),
    solids = [];
  const slab = (x, y, z, w, h, d) =>
    solids.push({ x, y, z, w, h, d, top: y + h / 2 });
  slab(0, -0.1, 0, 5, 0.2, 6);
  for (const s of [-1, 1]) {
    slab(s * 2.53, 1.6, 0, 0.12, 3.4, 6);
    slab(0, 1.6, 3.03 * s, 5, 3.4, 0.12);
  }
  slab(0, 0.265, -0.42, 1.42, 0.53, 1.18);
  slab(0, 0.55, -1.99, 2.1, 1.1, 1.44);
  for (const side of [-1, 1]) slab(side * 2.13, 1.16, -0.83, 0.86, 2.32, 3.98);
  slab(0, 1.5, -2.44, 0.88, 0.8, 0.49);
  const sim = await setup(solids);
  scene.userData.localSupports = localSupports(solids);
  const floor = new T.TextureLoader().load(timber);
  floor.colorSpace = T.SRGBColorSpace;
  const rooms = new Map();
  function build(id) {
    const office = id === 2, sewing = id === 0,
      garden = id === 3;
    const group = new T.Group();
    const colors = office ? [0x214946,0x497b72,0xffe3b5] : sewing
      ? [0x492622, 0xb65642, 0xedd4a1]
      : garden
        ? [0x163435, 0x47997f, 0xaee7da]
        : [0x273348, 0xaa7835, 0xfbe1b5];
    const batches = new Map();
    function part(geo, x, y, z, color, rx = 0, ry = 0, rz = 0) {
      geo.rotateX(rx);
      geo.rotateY(ry);
      geo.rotateZ(rz);
      geo.translate(x, y, z);
      if (!batches.has(color)) batches.set(color, []);
      batches.get(color).push(geo);
    }
    const box = (x, y, z, w, h, d, c, rz = 0) =>
      part(new T.BoxGeometry(w, h, d), x, y, z, c, 0, 0, rz);
    const disk = (x, y, z, r, h, c, rx = 0) =>
      part(new T.CylinderGeometry(r, r, h, 18), x, y, z, c, rx);
    const brass = 0xd1a263,
      dark = 0x251c21,
      lamp = 0xffdc94;
    const wood = 0x96624b;
    for (let j = -9; j <= 9; j++) box(j * 0.264, -0.04, 0, 0.26, 0.08, 6, wood);
    for (const side of [-1, 1]) {
      box(side * 2.52, 1.8, 0, 0.1, 3.6, 6, colors[0]);
      box(side * 2.12, 0.65, -0.82, 0.76, 1.3, 4, colors[0]);
      box(side * 2.12, 1.32, -0.82, 0.8, 0.05, 4, wood);
      for (let i = 0; i < 5; i++) {
        const z = -2.4 + i * 0.78;
        for (let j = 0; j < 3; j++) {
          box(side * 1.74, 0.24 + 0.41 * j, z, 0.05, 0.385, 0.747, wood);
          box(side * 1.69, 0.24 + 0.41 * j, z, 0.06, 0.04, 0.21, brass);
        }
        disk(side * 2.08, 1.51, z, 0.176, 0.34, colors[1]);
        for (const y of [1.38, 1.66])
          disk(side * 2.08, y, z, 0.188, 0.029, brass);
        if (garden)
          for (let j = 0; j < 8; j++) {
            const a = j * 2.4 + i;
            const leaf = new T.SphereGeometry(1, 7, 5).scale(
              0.075,
              0.37,
              0.047,
            );
            part(
              leaf,
              side * 2.08 + 0.17 * Math.cos(a),
              1.9,
              z + 0.17 * Math.sin(a),
              [0x407e41, 0x92b962, 0x206558][j % 3],
              0.75,
              a,
            );
          }
        else if (sewing)
          for (let j = 0; j < 12; j++)
            disk(
              side * 2.08,
              1.39 + 0.022 * j,
              z,
              0.18,
              0.009,
              [0xa91e3b, 0x3c7894, 0xffbd63, 0xeeebd4, 0x588060][i],
            );
        else
          for (let j = 0; j < 6; j++)
            box(
              side * 2.06,
              1.78,
              z - 0.3 + j * 0.104,
              0.38,
              0.77 - (j % 3) * 0.07,
              0.094,
              [colors[1], colors[0], 0x643637][j % 3],
            );
      }
      box(side * 1.93, 2.66, -2.58, 0.024, 1.45, 0.024, dark);
      disk(side * 1.93, 2.15, -2.58, 0.186, 0.41, lamp);
      for (const y of [1.93, 2.36])
        disk(side * 1.93, y, -2.58, 0.2, 0.05, brass);
    }
    // A one-sided wall keeps the doorway camera clear when following from outside.
    part(new T.PlaneGeometry(5.1, 3.7), 0, 1.8, 3, colors[0], 0, Math.PI);
    for (const s of [-1, 1]) {
      if (garden) {
        for (let i = 0; i < 16; i++) {
          const z = 1.14 - i * 0.25;
          const h = 0.28 + 0.48 * Math.sin(i * 4) ** 2;
          disk(s * 1.85, 1.34 - h / 2, z, 0.009, h, 0x417136);
          for (let j = 0; j < 6; j++) {
            part(
              new T.SphereGeometry(1, 8, 5).scale(0.085, 0.13, 0.04),
              s * (1.84 + 0.11 * Math.sin(j * 3.8)),
              1.32 - (h * j) / 6,
              z,
              [0x416d39, 0x689851, 0x234a3a][j % 3],
              0,
              j * 0.4,
              j,
            );
          }
        }
      } else if (sewing) {
        for (let i = 0; i < 6; i++) {
          const x = s * (1.05 + i * 0.085);
          box(
            x,
            2.25,
            -2.73 + 0.04 * (i % 2),
            0.1,
            2.06,
            0.05,
            i % 2 ? 0x912339 : 0xba4856,
          );
          box(x, 1.42, -2.66, 0.1, 0.05, 0.04, brass);
        }
        for (let i = 0; i < 4; i++)
          box(
            s * 2.09,
            1.38 + 0.075 * i,
            1.09,
            0.58,
            0.072,
            0.14,
            [0xa93543, 0xeeb169, 0x577299, 0xf7dab3][i],
            0.01 * i,
          );
      } else {
        for (let i = 0; i < 5; i++) {
          const z = 0.69 - 0.78 * i;
          box(s * 1.69, 0.67, z, 0.06, 1.26, 0.74, colors[0]);
          box(s * 1.65, 1.04, z, 0.04, 0.16, 0.29, colors[2]);
          box(s * 1.64, 0.62, z + 0.22, 0.06, 0.22, 0.05, brass);
          for (let j = 0; j < 3; j++)
            box(s * 1.65, 0.23 + j * 0.064, z, 0.03, 0.023, 0.41, dark);
        }
      }
    }
    box(0, 1.7, -3.06, 5.3, 3.6, 0.1, colors[0]);
    box(
      0,
      2.2,
      -2.97,
      3.14,
      2.04,
      0.075,
      garden ? 0x304381 : sewing ? 0x8d4b53 : 0xffb273,
    );
    for (let j = 0; j < 21; j++) {
      const height = 0.4 + (0.5 + 0.5 * Math.sin(j * 4.17)) * 1.06;
      box(
        -1.5 + j * 0.15,
        1.15 + height / 2,
        -2.9,
        0.15,
        height,
        0.04,
        colors[0],
      );
      for (let k = 0; k < 4; k++)
        if ((j + k) % 3 && k * 0.24 + 0.3 < height)
          box(
            -1.5 + j * 0.15,
            1.34 + k * 0.24,
            -2.86,
            0.066,
            0.078,
            0.016,
            lamp,
          );
    }
    disk(0.86, 2.84, -2.87, 0.223, 0.021, lamp, Math.PI / 2);
    for (let j = -3; j <= 3; j++)
      box(j * 0.52, 2.2, -2.8, 0.038, 2.09, 0.049, dark);
    for (let j = -1; j <= 1; j++)
      box(0, 2.2 + j, -2.8, 3.21, 0.05, 0.053, dark);
    for (const [z, y, w, d] of [
      [-0.42, 0.53, 1.42, 1.18],
      [-1.99, 1.1, 2.1, 1.44],
    ]) {
      box(0, y / 2, z, w - 0.05, y, d - 0.03, wood);
      box(0, y - 0.026, z, w, 0.052, d, colors[1]);
      box(0, y - 0.058, z + d / 2, 0.95 * w, 0.016, 0.02, brass);
      for (const side of [-1, 1])
        box(side * w * 0.39, y * 0.45, z + d / 2, 0.06, y * 0.88, 0.03, brass);
    }
    for (let j = 0; j < 11; j++)
      box(
        0,
        0.006,
        0.33 + j * 0.222,
        1.4,
        0.009,
        0.222,
        j % 4 === 0 ? colors[2] : colors[1],
      );
    if (office) {
      // Open transom above the ledger cabinet. Its base matches the solid
      // behind the desk shared by the three collectible rooms.
      box(0,1.5,-2.44,.88,.8,.49,wood);
      for (let j=0;j<3;j++) {
        box(0,1.25+.25*j,-2.18,.83,.22,.04,colors[0]);
        box(0,1.25+.25*j,-2.15,.19,.04,.03,brass);
      }
      box(0,2.46,-2.59,1.22,1.13,.07,lamp);
      box(0,2.44,-2.53,1.06,.94,.06,dark);
      for (const side of [-1,1]) {
        box(.64*side,2.45,-2.46,.075,1.23,.18,wood);
        box(0,2.45+side*.56,-2.46,1.35,.07,.18,brass);
        for(let j=0;j<4;j++)
          box(.76*side,1.13+j*.054,-2.38,.37,.051,.46,j%2?colors[2]:colors[1]);
      }
    } else if (garden) {
      disk(0, 1.2, -2.39, 0.21, 0.2, colors[1]);
      disk(0, 1.51, -2.39, 0.024, 0.53, 0x71b356);
      for (let j = 0; j < 9; j++)
        part(
          new T.SphereGeometry(1, 8, 6).scale(0.07, 0.17, 0.052),
          0.13 * Math.cos(j * 0.698),
          1.79 + 0.13 * Math.sin(j * 0.698),
          -2.39,
          0xf4b2dd,
          0,
          0,
          j * 0.698 - Math.PI / 2,
        );
      disk(0, 1.79, -2.34, 0.092, 0.08, lamp, Math.PI / 2);
    } else if (sewing) {
      box(0, 1.17, -2.4, 0.86, 0.12, 0.4, dark);
      box(0.23, 1.45, -2.4, 0.17, 0.52, 0.21, dark);
      box(0, 1.67, -2.4, 0.67, 0.14, 0.21, dark);
      disk(-0.27, 1.48, -2.4, 0.013, 0.31, brass);
      part(
        new T.TorusGeometry(0.177, 0.022, 6, 22),
        0.38,
        1.62,
        -2.4,
        brass,
        0,
        0.58,
      );
      disk(0.1, 1.82, -2.4, 0.06, 0.17, colors[1]);
    } else {
      box(0, 1.46, -2.46, 0.87, 0.7, 0.38, wood);
      disk(0, 1.54, -2.24, 0.265, 0.04, brass, Math.PI / 2);
      disk(0, 1.54, -2.21, 0.237, 0.04, colors[2], Math.PI / 2);
      box(0, 1.636, -2.174, 0.015, 0.19, 0.013, dark);
      box(0.046, 1.469, -2.174, 0.017, 0.17, 0.013, dark, 0.57);
      for (let i = 0; i < 12; i++)
        box(
          0.202 * Math.cos((i * Math.PI) / 6),
          1.54 + 0.202 * Math.sin((i * Math.PI) / 6),
          -2.185,
          0.016,
          0.017,
          0.013,
          dark,
        );
    }
    for (const [color, arr] of batches) {
      const mesh = new T.Mesh(
        mergeGeometries(arr),
        new T.MeshStandardMaterial({
          color,
          name: color === wood ? "oak" : color === brass ? "Brass" : "",
          metalness: color === brass ? 0.72 : 0,
          map: color === wood ? floor : null,
          emissive: color === lamp ? 0xffad52 : 0,
          emissiveIntensity: 2,
          roughness: color === brass ? 0.36 : 0.72,
        }),
      );
      group.add(mesh);
      for (const geo of arr) geo.dispose();
    }
    group.add(
      new T.HemisphereLight(garden ? 0xb9dcff : 0xffdfc1, 0xa8939a, 1.56),
    );
    const key = new T.PointLight(garden ? 0x8ad7ff : 0xffbb76, 13, 7);
    key.position.set(-1.35, 2.6, 0.9);
    group.add(key);
    const glow = new T.PointLight(0xffca77, 3, 3.6);
    glow.position.set(0, 2.11, -1.87);
    group.add(glow);
    const prize = new T.Mesh(
      new T.OctahedronGeometry(0.071),
      new T.MeshBasicMaterial({ color: 0x85ffdb }),
    );
    prize.position.set(0, 1.49, -1.85);
    group.add(prize);
    finishSurfaces(group);
    scene.add(group);
    return { group, prize, glow };
  }
  const shadow = new T.Mesh(
    new T.CircleGeometry(0.38, 24),
    new T.MeshBasicMaterial({
      color: 0x120d1b,
      opacity: 0.43,
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  scene.add(shadow);
  const target = new T.Vector3();
  let current;
  return {
    scene,
    sim,
    load(id) {
      if (!rooms.has(id)) rooms.set(id, build(id));
      current = rooms.get(id);
      for (const r of rooms.values()) r.group.visible = r === current;
      sim.reset();
      sim.p.set(0, 0.025, 2);
      sim.checkpoint();
    },
    draw(camera, angle, high, clock, done) {
      const p = sim.p;
      current.prize.visible = current !== rooms.get(2) && !done;
      current.prize.rotation.y = clock * 2;
      current.glow.intensity = done ? 6 + Math.sin(clock * 3) : 3;
      let y = 0.015;
      for (const s of solids)
        if (
          s.top <= p.y + 0.03 &&
          Math.abs(s.x - p.x) < s.w / 2 &&
          Math.abs(s.z - p.z) < s.d / 2
        )
          y = Math.max(s.top + 0.01, y);
      shadow.position.set(p.x, y, p.z);
      shadow.material.opacity = 0.42 * Math.exp(-Math.max(0, p.y - y) * 4);
      const tilt = T.MathUtils.clamp(high + 0.18, 0.15, 1.12);
      target.set(p.x, p.y + 0.37, p.z);
      camera.position.set(
        p.x + Math.sin(angle) * 2.25 * Math.cos(tilt),
        target.y + 2.25 * Math.sin(tilt),
        p.z + Math.cos(angle) * 2.25 * Math.cos(tilt),
      );
      camera.position.x = T.MathUtils.clamp(camera.position.x, -2.31, 2.31);
      camera.position.z = Math.max(-2.72, camera.position.z);
      if (camera.position.z < 1.32)
        camera.position.x = T.MathUtils.clamp(camera.position.x, -1.55, 1.55);
      if (camera.position.z < -1.2 && Math.abs(camera.position.x) < 1.2)
        camera.position.y = Math.max(camera.position.y, 1.26);
      camera.lookAt(target);
    },
  };
}
