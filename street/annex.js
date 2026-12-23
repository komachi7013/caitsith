import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import timber from "./maps/timber.jpg";
import enamel from "./maps/enamel.jpg";

// Keep the step centres within the normal assisted jump range.
export function annex(block, hit) {
  const batches = new Map();
  const box = (mat,x,y,z,w,h,d) => {
    if (!batches.has(mat)) batches.set(mat,[]);
    batches.get(mat).push(new T.BoxGeometry(w,h,d).translate(x,y,z));
  };
  const x = 1.86;
  for (const [z,h] of [[21.6,.53],[20.2,1.06]]) {
    hit(x,z,1.24,1.34,h);
    for (let i=0;i<h/.53;i++) {
      const y = i*.53;
      box("wood",x,y+.265,z,1.18,.51,1.28);
      for (const s of [-1,1]) {
        for (const dy of [.05,.48]) {
          box("rail",x,y+dy,z+s*.65,1.24,.09,.04);
          box("rail",x+s*.6,y+dy,z,.04,.09,1.26);
        }
        box("rail",x+s*.51,y+.265,z+.65,.09,.35,.04);
        box("iron",x+s*.51,y+.26,z+.673,.065,.082,.008);
      }
      for(let j=-2;j<=2;j++) box("rail",x+j*.234,y+.525,z,.228,.01,1.26);
      box("paint",x,y+.26,z+.648,.38,.18,.02);
      for (const s of [-1,1]) box("iron",x+s*.084,y+.26,z+.662,.022,.12,.01);
    }
  }
  for(let i=0;i<4;i++){
    const z=18.8-1.4*i;
    hit(x,z,1.32,1.4,1.61);
    box("iron",x,.765,z,1.28,1.53,1.399);
    box("roof",x,1.557,z,1.32,.09,1.398);
    box("paint",x-.655,1.525,z,.026,.025,1.398);
    for(let j=-3;j<=3;j++) {
      box("roof",x+j*.18,1.602,z,.023,.016,1.399);
      box("panel",x-.645,.78,z+j*.193,.018,1.34,.186);
    }
    box("iron",x-.66,.78,z+.66,.045,1.51,.046);
    box("rail",x-.675,.86,z+.49,.035,.18,.027);
  }
  // Recessed sliding hatch and amber sill, facing the oncoming player.
  hit(x,13.78,1.34,.18,3.06,0);
  box("panel",x,1.51,13.78,1.34,3.02,.17);
  box("light",x,2.09,13.87,.95,.86,.018);
  box("iron",x,2.02,13.89,.83,.72,.018);
  for(const s of [-1,1]) {
    box("rail",x+s*.51,2.07,13.9,.07,1,.065);
    box("paint",x,2.08+s*.45,13.91,1.1,.07,.12);
  }
  box("roof",x,2.99,13.82,1.48,.095,.61);
  const colors={wood:0xa47752,rail:0xbf9466,iron:0x202936,panel:0x497472,roof:0x477584,paint:0xffc26d,light:0xffdfa1};
  const loader = new T.TextureLoader();
  const maps=[timber,enamel].map(url=>{
    const map=loader.load(url);
    map.colorSpace=T.SRGBColorSpace;
    return map;
  });
  for(const [key,parts] of batches) {
    const wood=key==="wood" || key==="rail";
    const mat=key==="light" ? new T.MeshBasicMaterial({color:colors[key]}) :
      new T.MeshStandardMaterial({color:colors[key],map:maps[wood?0:1],
        roughness:wood?.8:.43,metalness:wood?0:.33});
    const mesh=new T.Mesh(mergeGeometries(parts),mat);
    mesh.name="AsanagiStore_"+key;
    mesh.receiveShadow=mesh.castShadow=true;
    block.add(mesh);
    for(const part of parts) part.dispose();
  }
}
