import { Matrix4, Vector3, Quaternion } from "three";

// The reflector retains its world-to-texture matrix. Reuse one sample only
// for sub-step camera motion. Waves, rain and paw ripples still run every draw.
export function reusePlanar(mirror) {
  const draw = mirror.onBeforeRender;
  const view = new Matrix4(), projection = new Matrix4();
  const eye = new Vector3(), orientation = new Quaternion();
  let previous, stamp = -Infinity, skipped = false;
  mirror.onBeforeRender = function (renderer, world, camera, ...rest) {
    const now = performance.now();
    if (camera === previous) {
      if (now - stamp < 50 && view.equals(camera.matrixWorld) && projection.equals(camera.projectionMatrix)) return;
      if (!skipped && now - stamp < 41 &&
          Math.abs(projection.elements[0] - camera.projectionMatrix.elements[0]) < .003 &&
          Math.abs(projection.elements[5] - camera.projectionMatrix.elements[5]) < .003 &&
          eye.distanceToSquared(camera.position) < .0067 &&
          Math.abs(eye.y - camera.position.y) < .009 &&
          Math.abs(orientation.dot(camera.quaternion)) > .99998) {
        skipped = true;
        return;
      }
    }
    // The main render has already updated every world transform.
    const auto = world.matrixWorldAutoUpdate;
    world.matrixWorldAutoUpdate = false;
    try {
      draw.call(this, renderer, world, camera, ...rest);
    } finally {
      world.matrixWorldAutoUpdate = auto;
    }
    previous = camera;
    stamp = now;
    skipped = false;
    view.copy(camera.matrixWorld);
    projection.copy(camera.projectionMatrix);
    eye.copy(camera.position);
    orientation.copy(camera.quaternion);
  };
}
