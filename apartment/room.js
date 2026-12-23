import { indoorPots } from "../journey/botany.js";
import * as T from "three";
import { GLTFLoader } from "../model-loader.js";
import url from "./Apartment.glb?url";

export async function loadRoom(scene, solid, light, glow) {
  // Physics and saved cup state exist before the furniture is requested.
  const cup = new T.Group();
  cup.name = "TeaCup";
  const start = new T.Vector3(5.12, 2.9313, -4.578);
  let hourHand, minuteHand, furniture;
  const scars = new T.Group();
  scene.add(scars);
  const thread = new T.MeshStandardMaterial({ color: 0xbaac80 });
  for (let k = 0; k < 8; k++) {
    const z = ((k % 4) - 1.5) * 0.014 + (k < 4 ? -0.075 : 0.075);
    const line = new T.CatmullRomCurve3([
      new T.Vector3(0, 0.175, z + 0.01),
      new T.Vector3(-0.002, 0.257, z),
      new T.Vector3(0, 0.29 + 0.018 * (k % 4), z - 0.013),
    ]);
    scars.add(new T.Mesh(new T.TubeGeometry(line, 9, 0.0026, 5), thread));
  }
  function reset() {
    scars.visible = false;
    cup.position.copy(start);
    cup.quaternion.identity();
  }
  reset();
  // Landing surfaces follow the cabinet tops and the separate cushions.
  for (let i = 0; i < 3; i++) {
    const h = 0.61 + 0.59 * i;
    solid(null, 3.89 + 1.25 * i, 2.5 + h / 2, -7.51, 1.24, h, 0.8);
  }
  solid(null, 7.25, 3.21, -7.48, 0.46, 1.42, 0.74);
  solid(null, 3.46, 3.15, -6.5, 0.36, 1.3, 0.36);
  solid(null, 5.27, 2.68, -4.1, 1.48, 0.36, 1.13);
  solid(null, 4.782, 3.11, -3.813, 0.32, 0.5, 0.32);
  solid(null, 6.89, 2.755, -5.68, 0.81, 0.51, 1.872);
  solid(null, 7.31, 2.985, -5.68, 0.36, 0.97, 2.24);
  for (const z of [-4.64, -6.72]) solid(null, 6.99, 2.86, z, 0.96, 0.72, 0.2);
  for (const z of [-5.01, -6.316]) solid(null, 7, 3.22, z, 0.27, 0.43, 0.45);
  // Downlight through the bottom of the shade. Cache the static furniture pass.
  const pendant = new T.SpotLight(0xffcd91, 7.7, 5, 1.08, 0.54, 1.6);
  pendant.position.set(5.21, 4.57, -5.55);
  pendant.target.position.set(5.31, 2.5, -5.55);
  pendant.castShadow = true;
  pendant.shadow.mapSize.set(1024, 1024);
  pendant.shadow.normalBias = 0.009;
  pendant.shadow.bias = -0.00024;
  pendant.shadow.camera.near = 0.08;
  pendant.shadow.camera.far = 5;
  pendant.shadow.autoUpdate = false;
  pendant.shadow.needsUpdate = true;
  async function load(finish) {
    const room = (await new GLTFLoader().loadAsync(url)).scene;
    indoorPots(room);
    const source = room.getObjectByName("TeaCup");
    if (cup.position.equals(start)) cup.position.copy(source.position);
    start.copy(source.position);
    cup.add(...source.children.slice());
    source.parent.add(cup);
    source.removeFromParent();
    hourHand = room.getObjectByName("HourHand");
    minuteHand = room.getObjectByName("MinuteHand");
    room.traverse((obj) => {
      if (!obj.isMesh) return;
      obj.castShadow =
        !obj.name.startsWith("Mug") && !obj.name.startsWith("Lamps");
      obj.receiveShadow = true;
      if (obj.material.map) obj.material.map.anisotropy = 4;
    });
    finish(room);
    furniture = room;
    scene.add(room);
    pendant.shadow.needsUpdate = true;
  }
  scene.add(pendant, pendant.target);
  light(5.21, 4.64, -5.55, 0xffbd8a, 2.5, 4.6);
  light(3.45, 3.64, -6.5, 0xffa34b, 2.35, 2.7);
  glow(3.46, 3.64, -6.5, 0xffba73, 1.52, 0.29);
  glow(5.21, 4.8, -5.55, 0xffcd86, 2.4, 0.24);
  // Soft occlusion around furniture feet, in floor space.
  const c = document.createElement("canvas");
  c.width = c.height = 768;
  const ctx = c.getContext("2d");
  ctx.filter = "blur(17px)";
  function shadow(x, z, w, d, alpha) {
    ctx.fillStyle = "rgba(21,8,11," + alpha + ")";
    ctx.fillRect(
      (x - 3.07 - w / 2) * 170.67,
      (z + 7.93 - d / 2) * 165,
      w * 170.67,
      d * 165,
    );
  }
  shadow(6.99, -5.68, 1.06, 2.38, 0.8);
  shadow(5.66, -7.53, 3.97, 0.914, 0.78);
  shadow(5.27, -4.1, 1.44, 1.09, 0.46);
  shadow(3.46, -6.5, 0.32, 0.32, 0.85);
  shadow(7.51, -5.61, 0.23, 4.65, 0.63);
  shadow(5.26, -3.29, 4.5, 0.21, 0.6);
  const floor = new T.Mesh(
    new T.PlaneGeometry(4.5, 4.65),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(c),
      transparent: true,
      depthWrite: false,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(5.32, 2.508, -5.605);
  scene.add(floor);
  function setTime(hours) {
    if (!hourHand) return;
    // Clock faces -Z, so positive rotation about Z runs clockwise.
    hourHand.rotation.z = ((hours % 12) * Math.PI) / 6;
    minuteHand.rotation.z = (hours % 1) * Math.PI * 2;
  }
  // Beyond the market the facade hides 203, but its furniture was still
  // submitted in both the main view and wet road reflection. Keep the
  // light slots, collision proxies and state of the cup independent.
  function setView(eye, player) {
    if (!furniture) return;
    const visible = Math.min(eye.z, player.z) < 30;
    if (visible && !furniture.visible) pendant.shadow.needsUpdate = true;
    furniture.visible = floor.visible = visible;
  }
  return { cup, reset, scars, setTime, load, setView };
}
