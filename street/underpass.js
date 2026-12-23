import { reusePlanar } from "../planar-reuse.js";
import { applyWind, airTime, windGLSL } from "./wind.js";
import * as T from "three";
import { GLTFLoader } from "../model-loader.js";
import { Reflector } from "three/addons/objects/Reflector.js";
import url from "./Underpass.glb?url";
import maskURL from "./maps/runoff.jpg?url&inline";
import { mobile } from "../touch.js";
const lane = new T.Group();
const mask = await new T.TextureLoader().loadAsync(maskURL);
mask.wrapS = mask.wrapT = T.RepeatWrapping;
mask.anisotropy = 4;
export const sheltered = (z) => z >= 0.92 && z <= 4.58;
// The asphalt BRDF and the mirror share the same waterline and roof edges.
const rainMask = `
 float exposureAt(vec2 p){
   float awning=smoothstep(-.31,-.18,p.x)*(1.-smoothstep(1.04,1.14,abs(p.y+7.96)));
   return smoothstep(1.69,1.93,abs(p.y-2.75))*(1.-awning);
 }
 vec3 runoffAt(vec2 p){
   vec2 offset=texture2D(runoff,p*.057).gb;
   return texture2D(runoff,p*.183+offset*.175).rgb;
 }
`;
export async function loadLane(finish) {
  const {scene: model} = await new GLTFLoader().loadAsync(url);
  model.traverse(finishLane);
  finish(model);
  lane.add(model);
}
function finishLane(o) {
  if (!o.isMesh) return;
  // Kerb litter in the shipped GLB starts 12 mm above the asphalt.
  if (o.name.startsWith("Kerb_")) {
    o.geometry.computeBoundingBox();
    o.position.y -= Math.max(0, o.geometry.boundingBox.min.y);
  }
  const m = o.material;
  if (m.name.startsWith("Canopy linen")) {
    m.side = T.DoubleSide;
    applyWind(m, "awning");
  }
  if (m.map) m.map.anisotropy = 4;
  if (m.name === "Bitumen") {
    m.color.set(0x67697a);
    m.roughness = 0.74;
    m.onBeforeCompile = (shader) => {
      shader.uniforms.runoff = { value: mask };
      shader.vertexShader =
        "varying vec2 roadXZ;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nroadXZ=(modelMatrix*vec4(position,1.)).xz;",
        );
      shader.fragmentShader =
        "varying vec2 roadXZ; uniform sampler2D runoff;\n" +
        rainMask +
        shader.fragmentShader
          .replace(
            "#include <color_fragment>",
            `
          #include <color_fragment>
          vec3 grit=runoffAt(roadXZ);
          float film=(.18+.82*exposureAt(roadXZ))*smoothstep(.19,.61,grit.r+.13*grit.b);
          diffuseColor.rgb*=mix(vec3(1.08),vec3(.44,.49,.56),film);
        `,
          )
          .replace(
            "#include <roughnessmap_fragment>",
            `
          #include <roughnessmap_fragment>
          roughnessFactor=mix(roughnessFactor,.18+.25*grit.g,film);
        `,
          );
    };
  }
  if (
    m.name === "Runoff concrete" ||
    m.name === "Weathered steel" ||
    m.name === "Packing pine"
  ) {
    m.onBeforeCompile = (shader) => {
      shader.vertexShader =
        "varying vec3 atLane;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\natLane=position;",
        );
      shader.fragmentShader =
        "varying vec3 atLane;\n" +
        shader.fragmentShader
          .replace(
            "#include <color_fragment>",
            `
    #include <color_fragment>
    float streak=texture2D(map,vec2(dot(atLane.xz,vec2(1.71)),atLane.y*.078)).r;
    float edge=1.-smoothstep(.0,.57,atLane.y+streak*.23);
    float wash=smoothstep(.29,.68,streak+.22*texture2D(map,vec2(dot(atLane.xz,vec2(3.2)),atLane.y*.11)).g);
    diffuseColor.rgb*=mix(vec3(.35,.4,.46),vec3(.69+.41*wash),1.-edge);
    `,
          )
          .replace(
            "#include <roughnessmap_fragment>",
            `
    #include <roughnessmap_fragment>
    roughnessFactor=clamp(roughnessFactor+.12*wash-.18*edge-.09,.24,.9);
    `,
          );
    };
  }
}
// The same plane covers the full service lane. Mask.r gives basin depth,
// gb stores high-frequency aggregate. Dry islands keep the lit GLB asphalt.
function puddles(scene) {
  const base = Reflector.ReflectorShader;
  const mirror = new Reflector(new T.PlaneGeometry(4.92, 19.98), {
    textureWidth: mobile ? 384 : 768,
    textureHeight: mobile ? 240 : 480,
    multisample: 0,
    clipBias: 0.0001,
    shader: {
      ...base,
      vertexShader: base.vertexShader
        .replace("void main", "varying vec2 ground;void main")
        .replace("vUv =", "ground=vec2(position.x,-position.y-3.);vUv ="),
      fragmentShader: `
 uniform sampler2D tDiffuse, runoff;
 ${rainMask}
 uniform float time,signal,echo,flood;
 uniform vec3 paw[6];
 varying vec4 vUv;
 varying vec2 ground;
 float hash(vec2 p){return fract(sin(dot(p,vec2(17.965,45.17)))*43131.31);}
 vec2 wave(vec2 d,float t,float speed){
  float l=length(d),r=l-t*speed;
  return d/(l+.001)*sin(175.*r)*exp(-abs(r)*43.)*max(0.,1.-t*1.44);
 }
 vec2 impact(vec2 st,float rate){
  vec2 cell=floor(st);
  float n=hash(cell);
  vec2 d=fract(st)-.22-.56*vec2(hash(cell+13.),hash(cell+41.));
  return wave(d*.56,fract(time*rate+n)/rate,.28);
 }
 void main(){
  vec2 p=ground;
  vec3 m=runoffAt(p);
  float outside=exposureAt(p);
  float spill=exp(-abs(abs(p.y-2.75)-1.895)*12.);
  vec2 grain=texture2D(runoff,p*.86).gb-.5;
  float level=m.r+spill*.38+.034*abs(p.x)+grain.x*.12;
  float water=smoothstep(.435,.61,level)*(.09+.91*outside);
  float rim=outside*exp(-abs(level-.526)*56.);
  float basin=smoothstep(2.1,2.56,-p.y)*(1.-smoothstep(5.45,6.05,-p.y));
  float pools=1.-smoothstep(.72,1.,length(vec2((abs(p.x)-.73)/.59,(p.y+.64)/1.07))+.22*(m.r-.5));
  float gutter=(1.-smoothstep(.094,.124,abs(p.x-.5)))*smoothstep(8.85,9.24,-p.y);
  water=mix(water,.04+.94*flood,basin);
  water=max(water,max(pools,gutter));
  vec2 bend=impact(p*1.78,1.26)+impact(p*2.24+12.,.93);
  bend*=(outside+spill)*.021;
  // Timed drops from the two drip edges.
  float channel=floor((p.x+2.)*5.);
  vec2 drain=vec2((channel+.5)/5.-2.,p.y>2.75?4.645:.855);
  float age=fract(time*1.14+channel*.61803)/1.14;
  bend+=.029*wave(p-drain,age,.36)*step(abs(drain.x),2.);
  float hem=floor((p.y+8.96)*6.);
  vec2 seam=vec2(-.24,(hem+.5)/6.-8.96);
  if(hem>=0.&&hem<12.)bend+=.024*wave(p-seam,fract(time*1.6+hem*.61803)/1.6,.29);
  for(int i=0;i<6;i++)bend+=wave(p-paw[i].xy,time-paw[i].z,.54)*.029;
  vec2 clue=p-vec2(signal*.74,-.52);
  float pulse=abs(signal)*(1.-smoothstep(.06,.66,abs(length(clue)-fract(echo*.8)*.66)));
  bend+=.036*wave(clue,mod(echo,1.25),.48)*abs(signal);
  bend.x+=basin*.005*sin(21.*p.y+time*6.)*flood;
  vec2 uv=vUv.xy/vUv.w+water*bend+grain*mix(vec2(.035,.142),vec2(.003,.009),water);
  vec2 dx=mix(vec2(.005,.027),vec2(.001,.0025),water);
  vec3 reflected=texture2D(tDiffuse,uv).rgb*.4;
  reflected+=.15*(texture2D(tDiffuse,uv+dx).rgb+texture2D(tDiffuse,uv-dx).rgb+texture2D(tDiffuse,uv+dx*vec2(-1,1)).rgb+texture2D(tDiffuse,uv+dx*vec2(1,-1)).rgb);
  float grazing=pow(1.-abs(normalize(cameraPosition-vec3(p.x,0.,p.y)).y),5.);
  float amount=mix(.065+.23*grazing,.33+.56*grazing,water)*(.32+.68*outside);
  amount*=1.-.54*length(grain)*(1.-water);
  reflected+=rim*(.025+.11*grazing)*(.5+grain.y)*vec3(.66,.81,1.)*(1.-basin);
  reflected+=vec3(.06,.25,.4)*pools*(.21+.43*pulse)+vec3(.11,.29,.48)*basin*flood*.21;
  reflected+=vec3(.32,.62,.89)*gutter*(.22+.12*sin(13.*p.y+time*4.));
  float ring=1.-smoothstep(.008,.032,abs(length(clue)-fract(echo*.8)*.54));
  reflected+=vec3(.24,.67,.94)*abs(signal)*pools*ring*(1.-fract(echo*.8));
  // A reflected silhouette stays legible even with the low-resolution mobile
  // mirror. Distort it in water space, in phase with the expanding ripple.
  if(abs(signal)>.5&&pools>.01){
    vec2 q=(clue+bend*.68+grain*.017)*vec2(1.,.64);
    q.x+=.014*sin(time*3.+q.y*4.);
    float flick=.024*sin(echo*5.);
    float head=length((q-vec2(0.,.045))*vec2(.87,1.))-.143;
    float shoulder=length((q+vec2(.018,.29))*vec2(1.,.64))-.184;
    float ear=max(abs(abs(q.x)-.124-.21*(q.y-.12))-.06+.37*(q.y-.12),abs(q.y-.186)-.083-flick);
    float sdf=min(shoulder,min(head,ear));
    float edge=smoothstep(-.019,.004,sdf)*(1.-smoothstep(.004,.028,sdf));
    float eyes=1.-smoothstep(.008,.017,length((vec2(abs(q.x),q.y)-vec2(.07,.064))*vec2(.74,1.6)));
    vec3 shadow=vec3(.005,.009,.019)+vec3(.21,.74,.55)*eyes*smoothstep(.03,.19,echo);
    reflected=mix(reflected,shadow,pools*(1.-smoothstep(-.008,.015,sdf))*.94)+edge*vec3(.035,.086,.11);
  }
  amount=max(amount,max(.95*pools,.79*gutter));
  gl_FragColor=vec4(reflected*vec3(.84,.92,1.)+length(bend)*water*1.46,amount);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`,
    },
  });
  mirror.name = "AsphaltReflection";
  mirror.rotation.x = -Math.PI / 2;
  mirror.position.set(0, 0.002, -3);
  mirror.material.transparent = true;
  mirror.material.depthWrite = false;
  mirror.renderOrder = -1;
  const paw = Array.from({ length: 6 }, () => new T.Vector3(0, 0, -10));
  Object.assign(mirror.material.uniforms, {
    time: { value: 0 },
    signal: { value: 0 },
    echo: { value: 0 },
    flood: { value: 1 },
    runoff: { value: mask },
    paw: { value: paw },
  });
  const render = mirror.onBeforeRender;
  mirror.onBeforeRender = function (renderer, ...args) {
    if (!renderer.extensions.has("EXT_color_buffer_float"))
      mirror.getRenderTarget().texture.type = T.UnsignedByteType;
    const water = scene.getObjectByName("TsukimiWater"),
      visible = water?.visible;
    if (water) water.visible = false;
    try {
      render.call(this, renderer, ...args);
    } finally {
      if (water) water.visible = visible;
    }
  };
  reusePlanar(mirror);
  scene.add(mirror);
  let step = 0, prev = 0;
  // Match the two search pools and the flooded section of the rain shader.
  scene.userData.puddleAt = ({x,z}) =>
    Math.hypot((Math.abs(x)-.73)/.59,(z+.64)/1.07) < .86 ||
    (z < -2.3 && z > -5.75 && mirror.material.uniforms.flood.value > .5) ||
    (z < -9.15 && Math.abs(x-.5)<.1);
  scene.userData.ripple = (x,z) => {
    if (mirror.visible) paw[step++ % paw.length].set(x,z,prev);
  };
  return (t, p) => {
    mirror.visible = p.z < 12 && p.z > -15;
    if (t < prev) for (const v of paw) v.z = -10;
    prev = t;
    if (!mirror.visible) return;
    mirror.material.uniforms.time.value = t;
  };
}
function downpour(scene, rng) {
  const data = [],
    positions = [];
  function drop(x, z, height, drip) {
    const speed = drip ? 3.8 + rng() : 6.2 + rng() * 3.7,
      phase = rng(),
      size = 0.058 + rng() * 0.151;
    for (const end of [0, 1]) {
      positions.push(x, end, z);
      data.push(height, speed, phase, drip ? 0.078 : size);
    }
  }
  for (let i = 0; i < (mobile ? 1250 : 3500); i++) {
    const x = rng() * 8 - 4,
      z = rng() * 28 - 17;
    if (!sheltered(z) && !(x > -0.42 && z < -6.84 && z > -9.08))
      drop(x, z, 8, false);
  }
  for (const z of [0.855, 4.644])
    for (let i = 0; i < 95; i++)
      drop(rng() * 4 - 2, z + (rng() - 0.5) * 0.026, 6.438, true);
  // Impact time is phase zero, shared with the mirror shader. The second
  // group of segments fans out from each impact in short ballistic arcs.
  function timed(x, z, h, rate, j) {
    for (let ray = 0; ray <= 4; ray++)
      for (const end of [0, 1]) {
        positions.push(x, end, z);
        data.push(h, rate * h, (j * 0.61803) % 1, ray || -0.145);
      }
  }
  for (const z of [0.855, 4.645])
    for (let j = 0; j < 20; j++) timed((j + 0.5) / 5 - 2, z, 6.438, 1.14, j);
  for (let j = 0; j < 12; j++) timed(-0.24, (j + 0.5) / 6 - 8.96, 1.54, 1.6, j);
  // First sparse drops on the landing above the heavier underpass rain.
  for (let i = 0; i < 156; i++)
    drop(((i * 2.749) % 6) - 3, 11 + ((i * 1.273) % 5), 10, false);
  const geom = new T.BufferGeometry();
  geom.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geom.setAttribute("fall", new T.Float32BufferAttribute(data, 4));
  const rain = new T.LineSegments(
    geom,
    new T.ShaderMaterial({
      uniforms: { airTime, time: { value: 0 }, strength: { value: 1 } },
      transparent: true,
      depthWrite: false,
      vertexShader: `
 ${windGLSL}
 attribute vec4 fall;uniform float time;varying vec4 tint;
 void main(){
 float phase=fract(time*fall.y/fall.x+fall.z);
 float spray=step(.9,fall.w);
 float drip=max(1.-step(5.,fall.y),1.-step(0.,fall.w));
 float y=max(.0,(1.-mix(phase,phase*phase,drip))*fall.x-position.y*abs(fall.w));
 vec2 drift=airflow(position.xz,.045*(fall.x-y),0.)*(1.-drip);
 vec3 p=vec3(position.x+y*.125*(-drift.x),y,position.z-y*.125*drift.y);
 float fade=.48+.68*fract(fall.z*17.);
 if(spray>.5){
   float t=phase*fall.x/fall.y+.013*position.y;
   float angle=fall.z*35.+fall.w*2.4;
   p=position+vec3(cos(angle)*t*.46,0.,sin(angle)*t*.46);
   p.y=.006+max(0.,t*(.93-.045*fall.w-4.9*t));
   fade=1.55*(1.-smoothstep(.06,.165,t));
 }
 float warm=exp(-.67*abs(p.z-5.6))+exp(-.73*abs(p.z+6.4));
 float cold=exp(-.91*abs(p.z+3.1));
 float d=distance(cameraPosition,p);
 vec3 light=vec3(.47,.63,.83)+vec3(1.,.42,.09)*warm+vec3(.09,.52,1.)*cold;
 float a=(.18+.15*drip+.09*warm+.08*cold)*smoothstep(.29,1.55,d)*(1.-smoothstep(6.,15.,d));
 tint=vec4(light,a*fade*(1.-position.y*.71));
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
      fragmentShader: `varying vec4 tint;uniform float strength;
 void main(){gl_FragColor=vec4(tint.rgb,tint.a*strength);
 #include <colorspace_fragment>
 }`,
    }),
  );
  rain.frustumCulled = false;
  scene.add(rain);
  return (t, p) => {
    const u = rain.material.uniforms;
    u.time.value = t;
    u.strength.value =
      T.MathUtils.smoothstep(p.z, -21, -11) *
      (1 - T.MathUtils.smoothstep(p.z, 8, 18));
    rain.visible = u.strength.value > 0.001;
  };
}
export function underpass(scene, hit, halo, rng) {
  scene.add(lane);
  for (const s of [-1, 1]) {
    for (const z of [4.28, 1.22]) hit(s * 2.155, 2.64, z, 0.68, 5.28, 0.764);
    hit(s * 2.36, 1, -3, 0.21, 2, 20).cameraPass = true;
  }
  hit(-1.96, 3.9, -2.29, 1.16, 7.8, 7.04);
  hit(1.92, 1.97, -1.53, 1.48, 3.94, 4.68);
  for (const [x, z] of [
    [-1.923, 5.65],
    [1.944, -6.42],
    [-1.958, -11.825],
  ])
    hit(x, 1.8, z, 0.25, 3.6, 0.25);
  hit(2.31, 1.6, -8.48, 0.38, 3.2, 9.22);
  hit(-2.33, 3.08, -9.47, 0.36, 6.16, 7.32);
  hit(0, 3.71, 4.28, 4.28, 0.78, 0.36);
  hit(0, 3.71, 1.22, 4.28, 0.78, 0.36);
  // Paw marks sheltered by the vent before the last scent is washed away.
  const tracks = new T.Group();
  const dot = new T.CircleGeometry(1, 10);
  const mud = new T.MeshStandardMaterial({
    color: 0x88654c,
    emissive: 0x2d1f12,
    roughness: 0.82,
  });
  for (let i = 0; i < 8; i++) {
    const x = -0.45 + 0.075 * i + (i % 2 ? 0.067 : -0.067),
      z = -3.02 - i * 0.372;
    for (const [u, v, r] of [
      [0, 0, 0.032],
      [-0.033, -0.028, 0.012],
      [-0.011, -0.044, 0.013],
      [0.012, -0.043, 0.013],
      [0.033, -0.028, 0.011],
    ]) {
      const mark = new T.Mesh(dot, mud);
      mark.rotation.x = -Math.PI / 2;
      mark.position.set(x + u * 1.42, 0.009, z + v * 1.42);
      mark.scale.set(r * 1.42, r * 1.17, 1);
      tracks.add(mark);
    }
  }
  lane.add(tracks);
  const water = puddles(scene),
    rain = downpour(scene, rng);
  const lamps = [];
  const fixtures = new T.Group();
  scene.add(fixtures);
  for (const [x, y, z, c, intensity, r] of [
    [-0.21, 2.87, 2.65, 0xffb45f, 13, 5.8],
    [0.83, 2.18, -3, 0x49bfff, 8, 4.8],
    [-1.53, 2.41, -6.89, 0xff4838, 6, 4.5],
    [-1.18, 3.24, 5.65, 0xffab4a, 16, 6],
    [1.21, 3.31, -6.42, 0xffb568, 14, 5.8],
    [-1.22, 3.28, -11.82, 0xffa55e, 9, 5],
    [0, 3.71, 4.93, 0x9bcaff, 3, 3],
  ]) {
    const l = new T.PointLight(c, intensity, r);
    l.position.set(x, y, z);
    fixtures.add(l);
    lamps.push([l, intensity]);
    halo(x, y + 0.14, z, c, 1.27);
  }
  return (t, p) => {
    lane.visible = p.z < 54 && p.z > -30;
    const level =
      scene.getObjectByName("AsphaltReflection").material.uniforms.flood.value;
    tracks.visible = p.z < 4 && p.z > -9 && level < 0.8;
    if (tracks.visible)
      for (const mark of tracks.children)
        mark.visible = level < (0.8 * (-mark.position.z - 2.6)) / 3.1;
    water(t, p);
    rain(t, p);
    for (const [l, value] of lamps)
      l.intensity =
        value *
        (1 - T.MathUtils.smoothstep(Math.abs(p.z - l.position.z), 6, 10));
  };
}
