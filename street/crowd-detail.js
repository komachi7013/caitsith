// Keep a single geometry per source. Three caches morph textures by geometry,
// so even a shallow clone would allocate another full pose texture on the GPU.
export function crowdDetail(actors) {
  const entries = new Map();
  const groups = [];
  for (const actor of actors) {
    const parts = new Set();
    actor.traverse(({isMesh, geometry: g}) => {
      const levels = g?.userData.distanceIndices;
      if (!isMesh || !levels?.length || g.groups.length || g.drawRange.count !== Infinity) return;
      if (!entries.has(g)) entries.set(g, {g, original: g.index, levels});
      parts.add(entries.get(g));
    });
    if (parts.size) groups.push({actor, parts});
  }
  let active = false;
  return (camera, height, enabled = true) => {
    if (!enabled && !active) return;
    active = enabled;
    const focal = height * .5 * camera.projectionMatrix.elements[5];
    for (const item of entries.values()) item.distance = Infinity;
    // Instanced outfits can share a primitive. The closest wearer wins.
    if (enabled) for (const {actor, parts} of groups) {
      if (!actor.visible) continue;
      const distance = camera.position.distanceTo(actor.position) - 1.25;
      for (const item of parts) item.distance = Math.min(item.distance, distance);
    }
    for (const {g, original, levels, distance} of entries.values()) {
      let next = original;
      if (distance > 2.5 && Number.isFinite(distance)) {
        for (const {index, error} of levels) {
          if (error * focal < distance * (g.index === index ? .8 : .65)) next = index;
        }
      }
      if (g.index !== next) g.setIndex(next);
    }
  };
}
