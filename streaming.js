// Independent jobs: a failed railcar request never rebuilds the forest.
// Gameplay and collision geometry are synchronous, only visuals are streamed.
export function routeAssets(lane, valley, train, finish, early) {
  const jobs = [
    { load: lane, prefetch: 7, required: 11 },
    { load: valley, prefetch: 10, required: 13, canStart: early?.canPrefetchValley },
    { load: train, prefetch: 13, required: 17 },
  ];
  // The first three chapters share a street. Load by distance as well as
  // stage: free exploration and backtracking can cross the same gates.
  if (early)
    jobs.push(
      {
        load: early.housing,
        zone: (stage, z) =>
          stage < 0 ? 0 : stage >= 11 || z < 47 ? 2 : z < 60 ? 1 : 0,
      },
      {
        load: early.room,
        zone: (stage, z) =>
          stage < 0
            ? z < 3
              ? 2
              : 1
            : stage >= 11
              ? 0
              : z < 31
                ? 2
                : z < 46
                  ? 1
                  : 0,
      },
      {
        load: early.skyline,
        zone: (stage, z) =>
          stage < 0 ? 0 : stage >= 11 || z < 23 ? 2 : z < 35 ? 1 : 0,
      },
    );
  function prepare(
    stage,
    now = performance.now(),
    z = Infinity,
    restoring = false,
  ) {
    let ready = true;
    for (const job of jobs) {
      if (job.done) continue;
      const demand = job.zone
        ? job.zone(stage, z)
        : stage >= job.required
          ? 2
          : stage >= job.prefetch
            ? 1
            : 0;
      if (!demand || (restoring && !job.zone && demand === 1)) continue;
      // Never block a required scene (including a direct save or fast travel).
      if (demand === 1 && job.canStart && !job.canStart()) continue;
      if (demand === 2) ready = false;
      if (job.pending || now < job.retry) continue;
      job.pending = job
        .load(finish)
        .then(() => {
          job.done = true;
        })
        .catch((error) => {
          job.pending = null;
          job.retry = performance.now() + 4000;
          console.warn("Retrying scenery", job.required, error);
        });
    }
    return ready;
  }
  // A failed request must not disable the title. The in-game gate will
  // retry only missing scenery, and the player can choose another mode.
  prepare.resume = async (stage) => {
    if (stage < 2) return;
    prepare(stage, performance.now(), stage >= 7 ? 0 : 45, true);
    await Promise.all(
      jobs
        .filter((job) => job.zone || stage >= job.required)
        .map((job) => job.pending),
    );
  };
  return prepare;
}

// Release GPU buffers from the previous map. Keep the CPU copies for
// instant revisits and exclude cloned buildings, cats and shared maps.
function resources(scene) {
  const set = new Set();
  scene.traverse((o) => {
    if (o.geometry) set.add(o.geometry);
    if (o.isInstancedMesh) set.add(o);
    if (o.isReflector) set.add(o.getRenderTarget());
    if (!o.material) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      for (const key in m) {
        const t = m[key];
        if (t?.isTexture && !t.isRenderTargetTexture) set.add(t);
      }
    }
  });
  return set;
}
export function releaseMap(previous, next) {
  const unused = resources(previous);
  for (const entry of resources(next)) unused.delete(entry);
  for (const entry of unused) entry.dispose();
}
