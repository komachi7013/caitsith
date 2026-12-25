import { applyWind } from "./wind.js";
import { extension, alleyLength } from "./housing-layout.js";
import * as T from "three";
import { GLTFLoader } from "../model-loader.js";
import url from "./Yokocho.glb?url";

// Keep the original rear wall in free exploration. In story mode this
// doorway joins the apartment alley to the south gate of the market.
export async function market(scene, solids, wall, glow) {
  const { scene: district } = await new GLTFLoader().loadAsync(url);
  district.position.z = extension;
  district.traverse((o) => {
    if (o.isMesh && o.material.name === "Leaves") applyWind(o.material, "bamboo");
    if (o.isMesh && o.material.name === "Printed linen") {
      o.material.side = T.DoubleSide;
      applyWind(o.material, "noren");
    }
    if (o.isMesh && o.name.startsWith("ServiceCourt"))
      o.position.z += alleyLength;
  });
  district.name = "TsukimiYokocho";
  scene.add(district);
  wall.name = "DemoCafe";
  const shutters = [wall];
  scene.traverse((o) => {
    if (o.name.startsWith("Back_lane_")) shutters.push(o);
  });
  const rear = solids.find((o) => o.z === 9.99);
  const chef = solids.find((o) => o.z === -2.17 && o.x === -2);
  const hit = (x, z, w, d, h = 6, y = h / 2) =>
    solids.push({
      x,
      y,
      z: z + extension + (z > 32 ? alleyLength : 0),
      w,
      d,
      h,
      market: true,
      top: y + h / 2,
      cardboard: h === 0.588,
    });
  hit(0, 43.19, 6, 0.4, 10);
  hit(-1.78, 37.48, 0.94, 1.32, 2.04);
  for (const s of [-1, 1]) {
    hit(s * 2.45, 37.53, 0.55, 11.2, 10);
    hit(s * 4.72, 21, 0.84, 22, 10);
    for (const z of [10.15, 31.86]) {
      hit(s * 4.45, z, 3.59, 0.4, 9);
      hit(s * 2.78, z, 0.36, 0.36, 5);
    }
    for (const z of [29.25, 23.75, 18.25, 12.75]) {
      const food = s === -1 ? z === 23.75 : z === 29.25;
      hit(s * 3.72, z + 1.56, 0.64, z > 21 ? 0.39 : 0.81, z > 21 ? 1.29 : 0.51);
      if (food) hit(s * 4.1, z - 0.56, 0.71, 1.81, 1.1);
      else
        for (let j = -1; j <= 1; j++)
          hit(s * 4.47, z + j * 0.93, 0.44, 0.44, 0.76);
    }
  }
  for (const [x, z] of [
    [1.49, 39.62],
    [1.55, 38.85],
    [-1.51, 35.37],
    [1.99, 27.86],
    [2.12, 13.25],
  ])
    hit(x, z, 0.89, 0.74, 0.588);
  chef.dynamic = true;
  const label = document.createElement("canvas");
  label.width = 1024;
  label.height = 256;
  const c = label.getContext("2d");
  c.fillStyle = "#101227";
  c.fillRect(0, 0, 1024, 256);
  c.textBaseline = "middle";
  c.textAlign = "center";
  c.shadowColor = "#ff1968";
  c.shadowBlur = 22;
  c.fillStyle = "#ffb699";
  c.font = "700 146px 'Hiragino Mincho ProN',serif";
  c.fillText("月 見 横 丁", 512, 97);
  c.fillStyle = "#7ffffc";
  c.font = "600 32px sans-serif";
  c.fillText("T S U K I M I     •     Y O K O C H O", 512, 216);
  const texture = new T.CanvasTexture(label);
  texture.colorSpace = T.SRGBColorSpace;
  const face = new T.MeshBasicMaterial({
    map: texture,
    color: new T.Color(2, 2, 2),
  });
  for (const z of [10.15, 31.86])
    for (const s of [-1, 1]) {
      const panel = new T.Mesh(new T.PlaneGeometry(3.83, 1.01), face);
      panel.position.set(0, 4.35, z + s * 0.261);
      panel.rotation.y = s === 1 ? 0 : Math.PI;
      district.add(panel);
    }
  for (const z of [13.9, 20.9, 27.9])
    for (let i = -5; i <= 5; i++)
      district.add(
        glow(
          i * 0.76,
          3.63 + 0.037 * i * i,
          z,
          i % 3 ? 0xff4317 : 0xffac47,
          1.12,
          0.31,
        ),
      );
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const z = 29.25 - 5.5 * i;
      const color = (i + (s > 0 ? 1 : 0)) % 2 ? 0x47daff : 0xff5224;
      district.add(glow(s * 3.47, 3.75, z + 2.52, color, 3.3, 0.37));
      district.add(glow(s * 3.87, 2.17, z - 1.99, 0xff8623, 1.82, 0.44));
    }
  // Keep the number of punctual lights independent of the street length.
  const contact = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(shadeMap()),
    transparent: true,
    depthWrite: false,
    opacity: 0.91,
  });
  function shadeMap() {
    const a = document.createElement("canvas");
    a.width = a.height = 128;
    const c = a.getContext("2d");
    c.shadowColor = "#000";
    c.fillStyle = "#060411";
    c.shadowBlur = 16;
    c.fillRect(21, 21, 86, 86);
    return a;
  }
  const shadows = [];
  const contactPlane = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  for (const item of solids) {
    if (
      item.top <= 0 ||
      !item.market ||
      item.z <= 10.2 + extension ||
      item.z >= 42 + extension ||
      item.h > 2.1 ||
      item.dynamic
    )
      continue;
    const shade = new T.Object3D();
    shade.position.set(item.x, 0.012, item.z - extension);
    shade.scale.set(item.w * 1.56, 1, item.d * 1.56);
    shade.updateMatrix();
    shadows.push(shade.matrix);
  }
  if (shadows.length) {
    const groundShadows = new T.InstancedMesh(contactPlane, contact, shadows.length);
    shadows.forEach((matrix, i) => groundShadows.setMatrixAt(i, matrix));
    district.add(groundShadows);
  }
  const pools = Array.from({ length: 2 }, () => {
    const lamp = new T.PointLight(0xff9962, 9, 6.8, 1.65);
    scene.add(lamp);
    return lamp;
  });
  // Warm plumes above the two stockpots. Share one small alpha map.
  const steamMap = document.createElement("canvas");
  steamMap.width = steamMap.height = 64;
  const ctx = steamMap.getContext("2d"),
    mist = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  mist.addColorStop(0, "#fff");
  mist.addColorStop(1, "#fff0");
  ctx.fillStyle = mist;
  ctx.fillRect(0, 0, 64, 64);
  const vapor = new T.CanvasTexture(steamMap);
  const steam = Array.from({ length: 14 }, () => {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: vapor,
        transparent: true,
        depthWrite: false,
        color: 0xffe8cb,
      }),
    );
    district.add(sprite);
    return sprite;
  });
  let open;
  return (enabled, sim, p, time = 0) => {
    if (open !== enabled) {
      open = enabled;
      for (const lamp of pools) lamp.visible = open;
      for (const o of shutters) o.visible = !open;
      sim.enable(rear, !open);
      chef.x = open ? -3.17 : -2;
      chef.z = open ? 23.75 + extension : -2.17;
    }
    district.visible = open && p.z > -3;
    if (open) {
      steam.forEach((o, i) => {
        const u = (time * 0.52 + (i % 7) / 7) % 1;
        o.position.set(
          (i < 7 ? -4.1 : 4.1) + Math.sin(i + time * 2) * u * 0.167,
          1.47 + u * 1.06,
          (i < 7 ? 23.75 : 29.25) + 0.055 + Math.cos(i + time) * u * 0.13,
        );
        o.scale.setScalar(0.18 + u * 0.57);
        o.material.opacity = 0.23 * (1 - u);
      });
      const z = T.MathUtils.clamp(p.z - extension, 11.8, 38);
      for (let i = 0; i < 2; i++) {
        const l = pools[i];
        l.position.set(i ? 3 : -3, 2.28, z + extension - 1.16);
        l.color
          .set(i ? 0x44caff : 0xff7b3a)
          .lerp(
            new T.Color(i ? 0xff4c76 : 0x44baff),
            0.5 + 0.5 * Math.cos(z * 0.56),
          );
        l.color.lerp(
          new T.Color(i ? 0xffac66 : 0x6de9ff),
          T.MathUtils.smoothstep(z, 30, 35),
        );
        l.intensity =
          9 *
          T.MathUtils.smoothstep(p.z - extension, 6, 13) *
          (1 - 0.7 * T.MathUtils.smoothstep(z, 31, 38));
      }
    }
  };
}
