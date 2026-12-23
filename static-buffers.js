// Share immutable backing arrays only. BufferAttributes, GPU lifetimes,
// skeletons and morph influences stay independent for each animal.
export function shareRestData(roots) {
  const buckets = new Map();
  const visited = new Set();
  let saved = 0;
  function pool(attr) {
    if (!attr || attr.isInterleavedBufferAttribute || visited.has(attr)) return;
    visited.add(attr);
    const a = attr.array;
    if (a.byteLength < 2048 || a.byteLength !== a.buffer.byteLength) return;
    const words = new Uint32Array(a.buffer, 0, a.byteLength >>> 2);
    const key = [
      a.constructor.name,
      a.length,
      words[0],
      words[words.length >> 1],
      words.at(-1),
    ].join("/");
    const group = buckets.get(key);
    if (!group) {
      buckets.set(key, [a]);
      return;
    }
    candidates: for (const other of group) {
      const ref = new Uint32Array(other.buffer, 0, words.length);
      for (let i = 0; i < words.length; i++)
        if (ref[i] !== words[i]) continue candidates;
      const end = words.byteLength;
      if (end !== a.byteLength) {
        const tail = new Uint8Array(other.buffer, end);
        if (new Uint8Array(a.buffer, end).some((v, i) => v !== tail[i]))
          continue;
      }
      attr.array = other;
      saved += a.byteLength;
      return;
    }
    group.push(a);
  }
  for (const root of roots)
    root.traverse((o) => {
      if (!o.isSkinnedMesh) return;
      pool(o.geometry.index);
      for (const list of Object.values(o.geometry.morphAttributes))
        for (const attr of list) pool(attr);
      for (const level of o.geometry.userData.distanceIndices || []) pool(level.index);
      for (const a of Object.values(o.geometry.attributes)) pool(a);
    });
  return saved;
}
