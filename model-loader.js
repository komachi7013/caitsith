import { GLTFLoader as Loader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

// Development uses the original Blender exports. Production and offline
// bundles share the same decoder, without external worker or WASM requests.
export class GLTFLoader extends Loader {
  async loadAsync(url,progress){
    const model=await super.loadAsync(url,progress);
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
