import * as T from "three";

// One draw call per active world, with a fixed ring shared by all four cats.
export function pawprints(scene, rainAt) {
  const capacity = 96;
  const geometry = new T.PlaneGeometry(.113,.125).rotateX(-Math.PI/2);
  const stamps = new T.InstancedBufferAttribute(new Float32Array(capacity*2),2);
  geometry.setAttribute("stamp",stamps);
  const clock = { value: 0 };
  const material = new T.ShaderMaterial({
    uniforms:{clock}, transparent:true, depthWrite:false,
    vertexShader:`
      attribute vec2 stamp;
      uniform float clock;
      varying vec2 coord;
      varying float strength;
      void main(){
        coord=uv-.5;
        strength=stamp.y*(1.-smoothstep(.3,9.,clock-stamp.x));
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 coord;
      varying float strength;
      float pad(vec2 p, vec2 r){
        float d=length(p/r);
        float w=max(.06,fwidth(d)*.55);
        return 1.-smoothstep(1.-w,1.+w,d);
      }
      void main(){
        vec2 p=vec2(abs(coord.x),coord.y);
        float sole=max(pad(p-vec2(.087,-.151),vec2(.142,.115)),
                       pad(p-vec2(0.,-.09),vec2(.162,.139)));
        float toes=max(pad(p-vec2(.091,.194),vec2(.067,.102)),
                       pad(p-vec2(.247,.082),vec2(.061,.086)));
        float wet=max(sole,toes);
        if(wet*strength<.01) discard;
        float sheen=smoothstep(.05,.83,1.-wet);
        gl_FragColor=vec4(mix(vec3(.002,.004,.008),vec3(.22,.34,.48),sheen),wet*strength);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new T.InstancedMesh(geometry,material,capacity);
  mesh.name = "WetPawprints";
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  mesh.visible = false;
  mesh.count = 0;
  scene.add(mesh);
  const matrix = new T.Matrix4(), size = new T.Vector3();
  const point = new T.Vector3();
  let moisture = new WeakMap(), cursor = 0, last = -Infinity;
  scene.userData.footfall = (root, index, x, y, z, landing) => {
    if (!root.visible || Math.abs(y) > .018 || Math.abs(root.position.y)>.08) return;
    const now = clock.value;
    let feet = moisture.get(root);
    if (!feet) {
      feet = Array.from({length:4},()=>({time:-Infinity, water:0}));
      moisture.set(root,feet);
    }
    const foot = feet[index];
    point.set(x,y,z);
    const pool = scene.userData.puddleAt?.(point);
    const rain = rainAt?.(point);
    if (pool || rain) scene.userData.ripple?.(x,z);
    const amount = pool || rain ? 1 : Math.max(0,foot.water-(now-foot.time)*.09);
    foot.time = now;
    foot.water = pool || rain ? 1 : amount*.73;
    if (pool || amount < .1 || (rainAt && (z < -13 || z > 6.5))) return;
    const width = root.scale.x * (index%2 ? 1 : .9) * (landing ? 1.08 : 1);
    matrix.makeRotationY(root.rotation.y);
    matrix.scale(size.set(width,1,root.scale.z));
    matrix.setPosition(x,Math.max(.003,y+.003),z);
    mesh.setMatrixAt(cursor,matrix);
    stamps.setXY(cursor,now,amount*(rain ? .49 : .89));
    stamps.needsUpdate = mesh.instanceMatrix.needsUpdate = true;
    mesh.count = Math.min(capacity,mesh.count+1);
    cursor = (cursor+1)%capacity;
    mesh.visible = true;
    last = now;
  };
  return {
    tick(dt) {
      clock.value += dt;
      if (clock.value-last >= 9) mesh.visible = false;
    },
    reset() {
      mesh.count = cursor = 0;
      mesh.visible = false;
      moisture = new WeakMap();
    },
  };
}
