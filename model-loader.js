import { GLTFLoader as Loader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { mobile } from "./touch.js";

// A connection can drop after HTTP 200, while Three reads the response body.
// Keep mobile downloads sequential and retry interrupted transfers only.
let mobileQueue = Promise.resolve();
async function loadModel(load, url) {
  if (!/^https?:/.test(url)) return load(url);
  for (let attempt = 0; ; attempt++) {
    try {
      return await load(url);
    } catch (error) {
      if (attempt >= 2 || !(error instanceof TypeError) ||
          !/load failed|failed to fetch|network|terminated/i.test(error.message)) throw error;
      await new Promise(resolve => setTimeout(resolve, 300 * (attempt + 1)));
      const retry = new URL(url);
      retry.searchParams.set("retry", String(attempt + 1));
      url = retry.href;
    }
  }
}

// Development uses the original Blender exports. Production and offline
// bundles share the same decoder, without external worker or WASM requests.
export class GLTFLoader extends Loader {
  async loadAsync(url,progress){
    const start = () => loadModel(src => super.loadAsync(src, progress), url);
    const serial = mobile && /^https?:/.test(url);
    const task = serial ? mobileQueue.then(start) : start();
    if (serial) mobileQueue = task.then(() => {}, () => {});
    const model = await task;
    const pending=[];
    const seen=new Set();
    model.scene.traverse(({geometry})=>{
      const levels=geometry?.userData.distanceIndices;
      if(!levels || seen.has(geometry))return;
      seen.add(geometry);
      for(const level of levels)pending.push(model.parser.getDependency("accessor",level.accessor)
        .then(index=>{level.index=index;}));
    });
    await Promise.all(pending);
    return model;
  }
  constructor(manager) {
    super(manager);
    this.setMeshoptDecoder(MeshoptDecoder);
  }
}
