import { MeshoptSimplifier } from "meshoptimizer/simplifier";

// Extra index lists reuse the authored vertices. Nothing is evaluated on
// the player’s CPU, and the original primitive remains the default.
export const hasDetail = name => /^(Neighbors|Masks|Hair|Wardrobe|Hachi|Mugi|Sumi)\.glb$/.test(name);

export function appendDetail(doc, bin) {
  const chunks = [bin];
  let offset = bin.length;
  function data(accessor, Type, width) {
    const v=doc.bufferViews[accessor.bufferView];
    if (v.byteStride || accessor.sparse) return;
    return new Type(bin.buffer,bin.byteOffset+(v.byteOffset||0)+(accessor.byteOffset||0),accessor.count*width);
  }
  for(const mesh of doc.meshes) for(const p of mesh.primitives) {
    if(p.indices===undefined || (p.mode??4)!==4)continue;
    const ia=doc.accessors[p.indices],pa=doc.accessors[p.attributes.POSITION];
    if(ia.count<1800 || pa.componentType!==5126 || ![5123,5125].includes(ia.componentType)) continue;
    const idx=data(ia, ia.componentType===5123?Uint16Array:Uint32Array,1);
    const pos=data(pa,Float32Array,3);
    if (!pos || !idx) continue;
    const levels=[];
    let last=idx.length;
    for(const [ratio,epsilon] of [[.22,.0015],[.07,.004]]){
      const [out,error]=MeshoptSimplifier.simplify(idx,pos,3,Math.floor(idx.length*ratio/3)*3,epsilon,["ErrorAbsolute"]);
      if(!out.length || out.length>last*.85)continue;
      last=out.length;
      const padding=(-offset)&3;
      chunks.push(Buffer.alloc(padding),Buffer.from(out.buffer,out.byteOffset,out.byteLength));
      offset+=padding;
      const bufferView=doc.bufferViews.length;
      doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:out.byteLength,target:34963});
      offset+=out.byteLength;
      levels.push({accessor:doc.accessors.length,error});
      doc.accessors.push({bufferView,componentType:ia.componentType,count:out.length,type:"SCALAR"});
    }
    if(levels.length) p.extras={...p.extras,distanceIndices:levels};
  }
  return Buffer.concat(chunks);
}
export const detailReady=MeshoptSimplifier.ready;
