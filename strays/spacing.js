// Project the snout, shoulders and rump onto the line joining two cats.
// An adult can sit shoulder-to-shoulder, but needs more room nose-to-nose.
function reach(root, x, z) {
  const forward = -(Math.sin(root.rotation.y) * x + Math.cos(root.rotation.y) * z);
  const length = root.scale.z * (forward > 0 ? 0.585 : 0.43);
  const width = root.scale.x * 0.245;
  return Math.hypot(length * forward, width * Math.sqrt(Math.max(0, 1 - forward ** 2)));
}

export function catGap(a, b) {
  const dx = b.position.x - a.position.x, dz = b.position.z - a.position.z;
  const distance = Math.hypot(dx, dz);
  const x = distance ? dx / distance : 1, z = distance ? dz / distance : 0;
  const above = a.position.y > b.position.y ? a : b;
  const below = above === a ? b : a;
  // Start separating on descent before the paws reach the lower cat.
  const overlap = (0.57 * below.scale.y - (above.position.y - below.position.y)) / 0.15;
  if (overlap <= 0) return 0;
  return (reach(a, x, z) + reach(b, -x, -z)) * Math.min(1, overlap);
}
