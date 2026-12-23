import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Local +Y is the mounting normal. Keep the washers and caps in a single
// draw call even when fitted to a moving pressure plate or winch drum.
const zinc = new T.MeshStandardMaterial({
  color: 0x9da8ab,
  metalness: 0.63,
  roughness: 0.38,
});
const washer = new T.CylinderGeometry(1.28, 1.28, 0.23, 16).translate(
  0,
  0.105,
  0,
);
const cap = new T.CylinderGeometry(0.9, 1, 0.68, 6).translate(0, 0.53, 0);
const fastener = mergeGeometries([washer, cap]);
export function bolts(parent, locations, r) {
  const batch = new T.InstancedMesh(fastener, zinc, locations.length);
  const up = new T.Vector3(0, 1, 0);
  for (const [i, [x, y, z, a = 0, b = 1, c = 0]] of locations.entries()) {
    batch.setMatrixAt(
      i,
      new T.Matrix4().compose(
        new T.Vector3(x, y, z),
        new T.Quaternion().setFromUnitVectors(
          up,
          new T.Vector3(a, b, c).normalize(),
        ),
        new T.Vector3(r, r, r),
      ),
    );
  }
  batch.name = "MountingBolts";
  parent.add(batch);
}
