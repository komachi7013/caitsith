import { Vector3, MathUtils } from "three";

// Project the soft torso shadow away from nearby fixtures. Keep the toes
// anchored independently and let the real sun shadow take over at the station.
const rigs = new WeakMap();
const source = new Vector3();
function collect(scene) {
  const fixtures = [];
  scene.traverse(o => {
    if (o.isPointLight || o.isSpotLight || o.isDirectionalLight) fixtures.push(o);
  });
  rigs.set(scene,fixtures);
  return fixtures;
}

export function shadeBody(scene, cat, shadow, height, floor) {
  const p = cat.root.position;
  const s = cat.root.scale.x;
  let x = 0, z = 0, total = .55;
  for (const lamp of rigs.get(scene) ?? collect(scene)) {
    if (!lamp.visible || lamp.intensity <= 0) continue;
    let parent = lamp.parent;
    while (parent && parent.visible && parent !== scene) parent = parent.parent;
    if (parent !== scene) continue;
    let weight;
    if (lamp.isDirectionalLight) {
      source.subVectors(lamp.position,lamp.target.position).normalize();
      weight = .38*lamp.intensity;
    } else {
      source.setFromMatrixPosition(lamp.matrixWorld).sub(p);
      const distance = source.length();
      if (source.y < .1 || (lamp.distance && distance >= lamp.distance)) continue;
      const cutoff = lamp.distance ? 1-(distance/lamp.distance)**4 : 1;
      weight = lamp.intensity*cutoff*cutoff / Math.max(1,distance**lamp.decay);
      source.multiplyScalar(1/distance);
    }
    x -= source.x*weight;
    z -= source.z*weight;
    total += weight;
  }
  const reach = (1-MathUtils.smoothstep(height,.02,.52))*
    (1-(scene.userData.dawn || 0)/.44);
  // Fade near ledges where a planar projection could hang in free space.
  const distance = Math.max(0,reach)*(floor>.12 ? .14 : .33)*s/total;
  const dx = distance*x, dz = distance*z;
  shadow.position.x += dx;
  shadow.position.z += dz;
  const yaw = cat.root.rotation.y;
  shadow.scale.x += Math.abs(dx*Math.cos(yaw)-dz*Math.sin(yaw));
  shadow.scale.z += Math.abs(dx*Math.sin(yaw)+dz*Math.cos(yaw));
  shadow.material.opacity *= .83+.17*Math.min(1,total*.38);
}
