// Transfer the actual browser groom into Blender for editing and offline rendering.
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { readFileSync, writeFileSync } from "node:fs";
import { groom } from "./groom.js";
const bytes = readFileSync("hero.glb");
const { scene } = await new GLTFLoader().parseAsync(
  bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length),
  "",
);
const body = scene.getObjectByName("Body");
groom(body);
const { attributes: a } = body.parent.children.at(-1).geometry;
const bones = body.skeleton.bones.map((b) => b.name);
const header = JSON.stringify({ bones, count: a.position.count }) + "\n";
writeFileSync(
  ".groom.bin",
  Buffer.concat([
    Buffer.from(header),
    // bake.py expects uint16 bone indices and float32 weights, even
    // when the browser uses packed bytes and normalized short weights.
    Buffer.from(a.position.array.buffer),
    Buffer.from(a.color.array.buffer),
    Buffer.from(Uint16Array.from(a.skinIndex.array).buffer),
    Buffer.from(Float32Array.from(a.skinWeight.array,
      value => a.skinWeight.normalized ? value / 65535 : value).buffer),
  ]),
);
