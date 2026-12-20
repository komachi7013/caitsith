import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { Reflector } from "three/addons/objects/Reflector.js";
import url from "./Underpass.glb?url";
import maskURL from "./maps/runoff.jpg?url&inline";
import { mobile } from "../touch.js";
const [{ scene: lane }, mask] = await Promise.all([
  new GLTFLoader().loadAsync(url),
  new T.TextureLoader().loadAsync(maskURL),
]);
mask.wrapS = mask.wrapT = T.RepeatWrapping;
mask.anisotropy = 4;
export const sheltered = (z) => z >= 0.92 && z <= 4.58;
lane.traverse((o) => {
  if (!o.isMesh) return;
  const m = o.material;
  if (m.map) m.map.anisotropy = 4;
  if (m.name === "Bitumen") {
    m.color.set(0x67697a);
    m.roughness = 0.63;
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
        shader.fragmentShader.replace(
          "#include <color_fragment>",
          `
    #include <color_fragment>
    float streak=texture2D(map,vec2(dot(atLane.xz,vec2(1.71)),atLane.y*.078)).r;
    float edge=1.-smoothstep(.0,.57,atLane.y+streak*.23);
    diffuseColor.rgb*=mix(vec3(.34,.38,.45),vec3(.81+.38*streak),1.-edge);
    `,
        );
    };
  }
});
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
 uniform float time;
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
  vec3 m=texture2D(runoff,p*.183).rgb;
  float outside=smoothstep(1.51,1.97,abs(p.y-2.75));
  float spill=exp(-abs(abs(p.y-2.75)-1.94)*12.);
  float water=smoothstep(.49,.59,m.r+spill*.35+.036*abs(p.x))*(.07+.93*outside);
  vec2 grain=texture2D(runoff,p*.86).gb-.5;
  vec2 bend=impact(p*1.78,1.26)+impact(p*2.24+12.,.93);
  bend*=(outside+spill)*.021;
  // Timed drops from the two drip edges.
  float channel=floor((p.x+2.)*5.);
  vec2 drain=vec2((channel+.5)/5.-2.,p.y>2.75?4.664:.874);
  float age=fract(time*1.14+channel*.61803)/1.14;
  bend+=.029*wave(p-drain,age,.36)*step(abs(drain.x),2.);
  for(int i=0;i<6;i++)bend+=wave(p-paw[i].xy,time-paw[i].z,.54)*.029;
  vec2 uv=vUv.xy/vUv.w+water*bend+grain*mix(vec2(.041,.092),vec2(.001,.003),water);
  vec2 dx=mix(vec2(.007,.017),vec2(.0007,.0013),water);
  vec3 reflected=texture2D(tDiffuse,uv).rgb*.4;
  reflected+=.15*(texture2D(tDiffuse,uv+dx).rgb+texture2D(tDiffuse,uv-dx).rgb+texture2D(tDiffuse,uv+dx*vec2(-1,1)).rgb+texture2D(tDiffuse,uv+dx*vec2(1,-1)).rgb);
  float grazing=pow(1.-abs(normalize(cameraPosition-vec3(p.x,0.,p.y)).y),2.);
  float amount=mix(.09+.17*grazing,.37+.51*grazing,water)*(.27+.73*outside);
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
  scene.add(mirror);
  let last = new T.Vector3(),
    step = 0,
    prev = 0;
  return (t, p) => {
    mirror.visible = p.z < 12 && p.z > -15;
    if (t < prev) for (const v of paw) v.z = -10;
    prev = t;
    if (!mirror.visible) return;
    mirror.material.uniforms.time.value = t;
    if (p.y < 0.06 && p.distanceTo(last) > 0.236) {
      const dir = last
        .clone()
        .sub(p)
        .normalize()
        .multiplyScalar(step % 2 ? 0.088 : -0.088);
      paw[step++ % 6].set(p.x + dir.z, p.z - dir.x, t);
      last.copy(p);
    }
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
    if (!sheltered(z)) drop(x, z, 8, false);
  }
  for (const z of [0.855, 4.644])
    for (let i = 0; i < 95; i++)
      drop(rng() * 4 - 2, z + rng() * 0.038, 6.54, true);
  for (const z of [0.874, 4.664])
    for (let j = 0; j < 20; j++) {
      for (const end of [0, 1]) {
        positions.push((j + 0.5) / 5 - 2, end, z);
        data.push(6.54, 1.14 * 6.54, (j * 0.61803) % 1, -0.145);
      }
    }
  const geom = new T.BufferGeometry();
  geom.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geom.setAttribute("fall", new T.Float32BufferAttribute(data, 4));
  const rain = new T.LineSegments(
    geom,
    new T.ShaderMaterial({
      uniforms: { time: { value: 0 }, strength: { value: 1 } },
      transparent: true,
      depthWrite: false,
      vertexShader: `
 attribute vec4 fall;uniform float time;varying vec4 tint;
 void main(){
 float phase=fract(time*fall.y/fall.x+fall.z);
 float y=max(.0,(1.-phase)*fall.x-position.y*abs(fall.w));
 float drip=max(1.-step(5.,fall.y),1.-step(0.,fall.w));
 float wind=(.076+.039*sin(time*1.72+position.z*.4))*(1.-drip);
 vec3 p=vec3(position.x+(fall.x-y)*wind,y,position.z);
 float warm=exp(-.67*abs(p.z-5.6))+exp(-.73*abs(p.z+6.4));
 float cold=exp(-.91*abs(p.z+3.1));
 float d=distance(cameraPosition,p);
 vec3 light=vec3(.47,.63,.83)+vec3(1.,.42,.09)*warm+vec3(.09,.52,1.)*cold;
 float a=(.18+.15*drip+.09*warm+.08*cold)*smoothstep(.29,1.55,d)*(1.-smoothstep(6.,15.,d));
 tint=vec4(light,a*(1.-position.y*.71));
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
      (1 - T.MathUtils.smoothstep(p.z, 8, 16));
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
  const mud = new T.MeshStandardMaterial({ color: 0x15141b, roughness: 0.82 });
  for (let i = 0; i < 8; i++) {
    const x = 0.47 + 0.058 * i + (i % 2 ? 0.067 : -0.067),
      z = -1.42 - i * 0.234;
    for (const [u, v, r] of [
      [0, 0, 0.032],
      [-0.033, -0.028, 0.012],
      [-0.011, -0.044, 0.013],
      [0.012, -0.043, 0.013],
      [0.033, -0.028, 0.011],
    ]) {
      const mark = new T.Mesh(dot, mud);
      mark.rotation.x = -Math.PI / 2;
      mark.position.set(x + u, 0.006, z + v);
      mark.scale.set(r, r * 0.85, 1);
      tracks.add(mark);
    }
  }
  lane.add(tracks);
  const water = puddles(scene),
    rain = downpour(scene, rng);
  const lamps = [];
  const fixtures = new T.Group();
  lane.add(fixtures);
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
    tracks.visible = p.z < 4 && p.z > -8;
    fixtures.visible = p.z < 17 && p.z > -22;
    water(t, p);
    rain(t, p);
    for (const [l, value] of lamps)
      l.intensity =
        value *
        (1 - T.MathUtils.smoothstep(Math.abs(p.z - l.position.z), 6, 10));
  };
}
