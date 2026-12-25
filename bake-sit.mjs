// Run after BAKE_SIT=1 POSTURE=1 FRAMES=<directory> node character-test.mjs.
// Sculpt in the posed frame, keeping the original topology and rig intact.
import {readFileSync,writeFileSync} from "node:fs";
import {BufferGeometry, BufferAttribute, MathUtils} from "three";
const smooth=MathUtils.smoothstep;
const bell=(v,w)=>Math.exp(-((v/w)**2));
const directory=process.argv[2];
function sculpt(rest, pose, indices, stanceWidth, loaf=false){
  const n=rest.length/3;
  if(pose.length!==rest.length) throw Error('Capture does not match mesh');
  const links=Array.from({length:n},()=>[]);
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2];
    links[a].push(b);links[b].push(c);links[c].push(a);
  }
  const strength=new Float32Array(n);
  let shape=pose.slice(),next=shape.slice();
  for(let i=0;i<n;i++){
    const k=i*3,x=pose[k],y=pose[k+1],z=pose[k+2],h=rest[k+1],d=rest[k+2];
    const side=Math.tanh(x*21);
    const torso=smooth(h,d < 0 ? .087 : .045,.175)*(1-smooth(d,.286,.35))*(1-smooth(-d,.318,.402));
    if(loaf){
      // Relax folded elbows and hocks, keeping the toe pads and face intact.
      const mask=smooth(h,.042,.116)*(1-smooth(d,.29,.356))*(1-smooth(-d,.30,.397));
      const fore=smooth(-d,.072,.16)*(1-smooth(-d,.29,.345));
      const fold=fore*smooth(h,.043,.11)*(1-smooth(h,.205,.33));
      shape[k]+=side*.012*fold;
      shape[k+1]-=.034*fold*smooth(y,.006,.072);
      shape[k+2]-=.014*fold;
      strength[i]=Math.max(mask,fold);
      const flank=bell(z-.106,.196)*bell(y-.103,.12);
      shape[k]+=mask*side*.016*flank;
      shape[k+1]-=mask*.029*flank;
      continue;
    }
    const bib=bell(y-.339,.096)*smooth(-z,.036,.184);
    const ruff=bell(y-.466,.085)*smooth(-z,.042,.185);
    const haunch=bell(z-.118,.168)*bell(y-.122,.145)*smooth(d,-.030,.116);
    const flank=bell(z-.142,.162)*bell(y-.263,.139);
    const upper=bell(y-.249,.067)*smooth(-d,.055,.18);
    const wrist=bell(y-.142,.094)*smooth(-d,.078,.163);
    // Carry the weight of the flank over the folded hock. Let the
    // forearm narrow below the brisket and preserve the carpal pads.
    const apron=bell(z-.007,.111)*bell(y-.196,.156)*smooth(d,-.16,.059);
    const hock=bell(y-.084,.074)*smooth(d,.048,.165)*smooth(h,.024,.081)*(1-smooth(d,.30,.34));
    shape[k]+=side*.012*hock;
    shape[k+1]-=.012*hock;
    shape[k]+=torso*side*(.006*upper+.002*bib+.006*ruff+.012*haunch+.024*flank+.013*apron);
    shape[k+1]+=torso*(-.005*flank-.012*bib-.003*upper-.019*haunch-.029*apron);
    shape[k+2]+=torso*(-.002*bib-.006*upper+.036*flank*smooth(z,.06,.182)
      -.025*haunch*(1-smooth(z,-.052,.154))-.003*wrist-.006*apron);
    // Blend the upper arm into the side of the ribs, taper towards the wrist.
    const sleeve=bell(y-.197,.097)*smooth(-d,.075,.195)*smooth(h,.046,.115);
    const forearm=smooth(-d,.082,.183)*bell(h-.122,.071)*smooth(h,.039,.078);
    const toes=1-smooth(h,.028,.071);
    if(d<0){
      shape[k]-=.13*toes*(x-stanceWidth*Math.sign(x));
      shape[k+2]-=.12*toes*(d+.262);
    }
    shape[k]+=side*.011*sleeve+.54*forearm*(x-(stanceWidth+.004)*Math.sign(x));
    shape[k+2]+=forearm*(.32*(d+.242)-.003);
    shape[k+2]+=.006*sleeve-.022*apron-.021*haunch;
    shape[k+1]-=.027*sleeve+.020*apron;
    // Distribute compression along the underside of the neck. The
    // shortest part of the folded neck otherwise doubles back under
    // the chin. Stay behind the jaw, clear of the whisker pads.
    const throat=smooth(h,.21,.27)*smooth(-d,.239,.324)*(1-smooth(-d,.388,.46))
      *(1-smooth(h,.358,.451))*(1-smooth(Math.abs(x),.051,.132));
    const t=(-d-.30)/.15;
    shape[k+1]+=throat*(.373+.110*t-shape[k+1]);
    shape[k+2]+=throat*(-.221-.034*t+.003*bell(t-.56,.36)+2.7*x*x-shape[k+2]);
    // Sculpt in seated coordinates. The knee projects forward beneath
    // the ribs, the lower thigh spreads laterally into the folded hock.
    // Use bind coordinates to exclude the tail, paws and opposite limb.
    const lateral=smooth(Math.abs(x),.041,.116);
    const folded=lateral*smooth(d,.025,.151)*(1-smooth(d,.285,.355))*smooth(h,.089,.203);
    const knee=folded*bell(y-.163,.090)*bell(z-.004,.113);
    const hip=folded*bell(y-.201,.142)*bell(z-.192,.119);
    const base=folded*bell(y-.084,.061)*bell(z-.139,.16);
    shape[k]+=side*(.020*knee+.012*hip+.018*base);
    shape[k+2]+=.021*hip-.027*knee;
    shape[k+1]-=(.012*hip+.013*base)*smooth(y,.036,.115);
    const arm=lateral*smooth(-d,.108,.191)*smooth(h,.132,.229);
    const elbow=arm*bell(y-.239,.083)*bell(z+.115,.081);
    const hollow=lateral*torso*bell(y-.283,.109)*bell(z+.049,.048);
    shape[k]+=side*(.012*elbow-.009*hollow);
    shape[k+2]-=.009*elbow;
    strength[i]=Math.max(torso,.74*hock,throat);
  }
  // Relax sharp bends across the surface, never across opposing limbs.
  for(let t=0;t<100;t++){
    for(let i=0;i<n;i++){
      if(!strength[i])continue;
      const row=links[i],k=i*3;
      for(let c=0;c<3;c++){
        let sum=0;
        for(const j of row)sum+=shape[j*3+c];
        next[k+c]=shape[k+c]+strength[i]*.55*(sum/row.length-shape[k+c]);
      }
    }
    [shape,next]=[next,shape];
  }
  // Spread the underside across the bearing surface rather than
  // leaving the outer thigh suspended above a narrow ankle.
  for(let i=0;i<n;i++){
    const k=3*i,x=shape[k],y=shape[k+1],z=shape[k+2];
    if(loaf){
      const pad=smooth(rest[k+1],.041,.102)*(1-smooth(rest[k+1],.18,.29))*smooth(-rest[k+2],.09,.16);
      // Round the outside of the tucked elbow where the forearm turns back.
      const outside=smooth(Math.abs(x),.069,.139)*smooth(-rest[k+2],.105,.194)
        *(1-smooth(rest[k+1],.208,.32))*(1-smooth(y,.062,.143));
      shape[k]-=Math.sign(x)*outside*.025;
      shape[k+2]-=outside*.019;
      // Leave space under a broad rib cage for the upturned wrists.
      const clearance=(stanceWidth-.059)*smooth(rest[k+1],.16,.25)
        *bell(z+.099,.11)*(1-smooth(y,.022,.105));
      shape[k+1]=clearance+Math.max(.002,y-.012*pad*(1-smooth(y,.014,.088)))+.013*outside;
      continue;
    }
    // Preserve a softly rounded wrist around the carpal pad.
    if(rest[k+2]<-.105){
      const wrist=bell(rest[k+1]-.078,.028)*smooth(rest[k+1],.04,.065);
      shape[k]+=wrist*.14*(x-.047*Math.sign(x));
      shape[k+2]+=wrist*.010*smooth(rest[k+2],-.245,-.184);
    }
    const load=strength[i]*smooth(rest[k+1],.084,.191)
      *smooth(rest[k+2],-.105,.077)*(1-smooth(y,.074,.237));
    const side=Math.tanh(x*23);
    shape[k]+=side*load*(.008-.041*(1-smooth(y,.036,.15)));

    shape[k+1]-=load*(.025+.013*bell(z-.014,.105))*smooth(y,.008,.112);
    // Round the lower edge toward the toes, following the folded shank.
    shape[k+2]-=.007*load*bell(z-.026,.10);
    const skirt=bell(z-.105,.135)*smooth(rest[k+1],.12,.225)*(1-smooth(y,.046,.147));
    shape[k]+=.023*side*skirt;
    shape[k+1]-=.021*skirt;
    shape[k+1]=Math.max(shape[k+1],Math.min(pose[k+1],.006));
  }
  const geo=new BufferGeometry();
  geo.setAttribute('position',new BufferAttribute(shape,3));
  geo.setIndex(new BufferAttribute(indices,1));
  geo.computeVertexNormals();
  const normals=geo.attributes.normal.array;
  const delta=new Int8Array(n*4),normal=new Int8Array(n*4);
  for(let i=0;i<n;i++){
    const k=i*3;
    for(let j=0;j<3;j++){
      delta[4*i+j]=Math.round(MathUtils.clamp((shape[k+j]-pose[k+j])/.1,-1,1)*127);
      normal[4*i+j]=Math.round(normals[k+j]*127);
    }
    normal[4*i+3]=Math.round(strength[i]*127);
  }
  if(loaf)return {_LOAFOFFSET:delta,_LOAFNORMAL:normal};
  return {_SITOFFSET:delta,_SITNORMAL:normal};
}
for(const [i,path] of ['hero.glb','strays/Sumi.glb','strays/Mugi.glb','strays/Hachi.glb'].entries()){
  if(process.env.QUICK && i>0)break;
  if(process.env.STRAYS_ONLY && !i)continue;
  const input=readFileSync(path),end=20+input.readUInt32LE(12);
  const gltf=JSON.parse(input.toString('utf8',20,end));
  const mesh=gltf.meshes.find(m=>m.name.startsWith('Body')).primitives[0];
  const data=input.subarray(end+8);
  const attr=(idx,T,size)=>{
    const a=gltf.accessors[idx],v=gltf.bufferViews[a.bufferView];
    return new T(data.buffer,data.byteOffset+(v.byteOffset||0)+(a.byteOffset||0),a.count*size);
  };
  const rest=attr(mesh.attributes.POSITION,Float32Array,3);
  const idx=attr(mesh.indices,gltf.accessors[mesh.indices].componentType===5123?Uint16Array:Uint32Array,1);
  const file=readFileSync(directory+'/'+i+'.bin');
  const {stanceWidth}=JSON.parse(readFileSync(directory+'/'+i+'.json','utf8'));
  const arrays=sculpt(rest,new Float32Array(file.buffer,file.byteOffset,file.length/4),idx,stanceWidth);
  const loaf=readFileSync(directory+'/'+i+'-loaf.bin');
  Object.assign(arrays,sculpt(rest,new Float32Array(loaf.buffer,loaf.byteOffset,loaf.length/4),idx,stanceWidth,true));
  const chunks=[data];
  for(const [key,value] of Object.entries(arrays)){
    const existing=mesh.attributes[key];
    if(existing!==undefined){
      const view=gltf.bufferViews[gltf.accessors[existing].bufferView];
      if(view.byteLength!==value.length)throw Error('Mismatched corrective size');
      data.set(value,view.byteOffset);
      continue;
    }
    const bufferView=gltf.bufferViews.push({buffer:0,byteOffset:gltf.buffers[0].byteLength,byteLength:value.length,target:34962})-1;
    mesh.attributes[key]=gltf.accessors.push({componentType:5120,normalized:true,type:'VEC4',count:value.length/4,bufferView})-1;
    gltf.buffers[0].byteLength+=value.length;
    chunks.push(Buffer.from(value.buffer));
  }
  const json=Buffer.from(JSON.stringify(gltf));
  const padded=Buffer.alloc((json.length+3)&~3,32);json.copy(padded);
  const output=Buffer.concat([input.subarray(0,20),padded,input.subarray(end,end+8),...chunks]);
  output.writeUInt32LE(output.length,8);
  output.writeUInt32LE(padded.length,12);
  output.writeUInt32LE(output.length-padded.length-28,padded.length+20);
  writeFileSync(path,output);
}
