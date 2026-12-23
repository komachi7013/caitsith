import { streetPlants } from "../journey/botany.js";
import * as T from "three";
import { GLTFLoader } from "../model-loader.js";
import url from "./Details.glb?url";
import { laneCenter } from "./housing-layout.js";
import { shift } from "./skyline.js";
import roofs from "./roofs.json";

// The meshes are batched by block and material in Blender. The two maps have
// different origins; the roof transition reuses the same vertex buffers.
export async function scenery(street, outer, rooms) {
  const source = (await new GLTFLoader().loadAsync(url)).scene;
  const blocks = new Map();
  for (const mesh of [...source.children]) {
    const name = mesh.name.split("_")[0];
    if (!blocks.has(name)) {
      const group = new T.Group();
      group.name = "Scenery_" + name;
      blocks.set(name, group);
    }
    if (mesh.material.name === "Hillside leaves") {
      mesh.material.transparent = false;
      mesh.material.alphaTest = 0.42;
      mesh.material.side = T.DoubleSide;
      mesh.material.color.set(0x536b61);
    }
    if (mesh.material.map) mesh.material.map.anisotropy = 4;
    blocks.get(name).add(mesh);
  }
  streetPlants(blocks, roofs);
  // The service pipes end at 110 mm above the road, over an 84 mm kerb.
  const sockets = new T.InstancedMesh(
    new T.CylinderGeometry(.032, .044, .061, 16),
    new T.MeshStandardMaterial({ color: 0x655342, metalness: .65, roughness: .55 }), 5);
  sockets.name = "Kerb pipe collars";
  [65.21, 67.9, 70.59, 73.28, 65.21].forEach((z,i) =>
    sockets.setMatrixAt(i,new T.Matrix4().makeTranslation(i === 4 ? -2.24 : 2.24, .112, z+.67)));
  blocks.get("Court").add(sockets);
  const zones = [];
  function place(
    name,
    scene,
    low,
    high,
    offset = 0,
    mode = "all",
    copy = false,
  ) {
    const source = blocks.get(name);
    const block = copy ? source.clone() : source;
    block.position.z = offset;
    block.visible = false;
    scene.add(block);
    zones.push({ block, scene, low, high, mode });
  }
  place("Parcel", street, 49, 80, 0, "story");
  place("Court", street, 46, 80, 0, "story");
  place("Wash", street, 32, 78, laneCenter, "story");
  place("Wash", street, -25, 25, 0, "demo", true);
  place("Shutter", street, 35, 80, 0, "story");
  place("Arcade", street, -3, 68, 0, "story");
  place("Tenement", street, -18, 40, 0, "story");
  place("Flat", street, -23, 14);
  for (const [i, r] of roofs.entries()) {
    place("Roof" + i, outer, r.edge - 24, r.front + 24);
    if (i < 4) place("Roof" + i, street, -20, 10, -shift, "story", true);
  }
  place("Highrise", outer, -23, 61);
  place("Highrise", street, -22, 16, -shift, "story", true);
  place("Tank", outer, 5, 59);
  place("Tank", street, -20, 10, -shift, "story", true);
  place("Flood", outer, -18, 24);
  place("FreightLane", outer, -28, 21);
  place("River", outer, -43, 5);
  place("Station", outer, -52, 0);
  place("Trailside", outer, -66, -12);
  place("Hills", outer, -100, -16);
  const secrets = [0, 3, 5].map((id) => {
    const group = blocks.get("Room" + id);
    group.visible = false;
    rooms.add(group);
    return { id, group };
  });
  return {
    enter(id) {
      for (const item of secrets) item.group.visible = item.id === id;
    },
    update(world, z, story) {
      const mode = story ? "story" : "demo";
      for (const zone of zones) {
        zone.block.visible =
          zone.scene === world &&
          z >= zone.low &&
          z <= zone.high &&
          (zone.mode === "all" || zone.mode === mode);
      }
    },
  };
}
