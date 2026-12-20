import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { Reflector } from "three/addons/objects/Reflector.js";
import url from "./Dawn.glb?url";
import { mobile } from "../touch.js";
const { scene: valley } = await new GLTFLoader().loadAsync(url);
const { sin, cos } = Math;
const smooth = T.MathUtils.smoothstep;
const breeze = { value: 0 };
function wind(m, canopy = false) {
  m.side = T.DoubleSide;
  m.onBeforeCompile = (s) => {
    s.uniforms.breeze = breeze;
    s.vertexShader =
      "uniform float breeze;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `
 #include <begin_vertex>
 #ifdef USE_INSTANCING
 vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
 float flex=max(0.,position.y)*.29;
 #else
 vec3 p=position;
 float flex=.115*uv.y;
 #endif
 float gust=sin(p.x*.82+p.z*.77+breeze*1.84)+.41*sin(breeze*3.13+p.z*2.21);
 transformed.x+=gust*flex;
 transformed.z+=flex*.44*cos(breeze*1.6+p.x);
 `,
      );
  };
  if (canopy) {
    m.transparent = false;
    m.alphaTest = 0.48;
    m.depthWrite = true;
    m.emissiveMap = m.map;
    m.emissive.set(0x53582e);
  }
}
function river(scene) {
  const shader = Reflector.ReflectorShader;
  const water = new Reflector(new T.PlaneGeometry(112, 10.35, 1, 1), {
    textureWidth: mobile ? 384 : 896,
    textureHeight: mobile ? 224 : 512,
    multisample: 0,
    clipBias: 0.001,
    shader: {
      ...shader,
      vertexShader: shader.vertexShader
        .replace("void main", "varying vec2 flow;void main")
        .replace("vUv =", "flow=position.xy;vUv ="),
      fragmentShader: `
 varying vec2 flow; varying vec4 vUv;uniform sampler2D tDiffuse;
 uniform float time;
 float hash(vec2 p){return fract(sin(dot(p,vec2(31.75,87.43)))*21594.823);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
 vec2 p=flow;
 float t=time*.67;
 float a=noise(p*vec2(1.45,5.3)-vec2(t,.18*t));
 float b=noise(p*vec2(3.1,14.)+vec2(-t*3.,.54*t)+a);
 float c=noise(p*vec2(6.3,32.)-vec2(t*5.,0.)+b);
 vec2 n=vec2(a+b-1.,b+c-1.);
 float wake=sin(25.*p.y+a*4.+t*3.)*exp(-abs(abs(p.y)-4.6)*2.);
 vec2 uv=vUv.xy/vUv.w+n*vec2(.015,.046)+vec2(.0,.008*wake);
 vec3 sky=texture2D(tDiffuse,uv).rgb;
 sky+=texture2D(tDiffuse,uv+vec2(.001,.004)).rgb;
 sky+=texture2D(tDiffuse,uv-vec2(.001,.004)).rgb;
 float fresnel=pow(1.-abs(normalize(cameraPosition-vec3(p.x,-2.24,-18.-p.y)).y),2.);
 vec3 river=vec3(.007,.032,.049)*(.74+.47*b)+sky*(.089+.201*fresnel)*vec3(.82,.96,1.);
 river+=vec3(.166,.223,.259)*smoothstep(.736,.923,c*.6+b*.4)*(.43+.57*abs(wake));
 gl_FragColor=vec4(river,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    },
  });
  water.material.uniforms.time = breeze;
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -2.24, -18);
  const draw = water.onBeforeRender;
  water.onBeforeRender = function (renderer, ...args) {
    if (!renderer.extensions.has("EXT_color_buffer_float"))
      water.getRenderTarget().texture.type = T.UnsignedByteType;
    // Hide the second reflector during this pass, including when viewed from the lane.
    const wet = scene.getObjectByName("AsphaltReflection"),
      visible = wet?.visible;
    if (wet) wet.visible = false;
    try {
      draw.call(this, renderer, ...args);
    } finally {
      if (wet) wet.visible = visible;
    }
  };
  water.name = "TsukimiWater";
  scene.add(water);
  return water;
}
function hillside(x, z) {
  return (
    -0.013 +
    Math.min(1, Math.max(0, (Math.abs(x) - 3.51) / 6, (-z - 59) / 7)) *
      (0.39 +
        0.46 * sin(x * 0.36 + z * 0.17) +
        0.49 * cos(z * 0.39) +
        0.34 * sin(x * 0.57 - z * 0.18))
  );
}
export function morning(scene, hit, halo, rng) {
  scene.add(valley);
  const water = river(scene);
  const plants = new T.Group();
  scene.add(plants);
  const templates = {},
    woodland = [],
    station = [];
  valley.traverse((o) => {
    if (!o.isMesh) return;
    const type = o.name.split("_")[0];
    const m = o.material;
    if (m.map) m.map.anisotropy = 4;
    if (["Wildflower", "Foxtail", "Fern"].includes(type)) {
      (templates[type] ??= []).push(o);
      o.visible = false;
    } else if (["Grove", "Valley"].includes(type)) woodland.push(o);
    else station.push(o);
    if (m.name === "Leaf spray") wind(m, true);
    if (m.name === "Pane") {
      m.transparent = true;
      m.opacity = 0.26;
      m.depthWrite = false;
    }
    if (m.name === "Backlit") m.emissiveIntensity = 0.79;
    if (m.name === "Pasture" || m.name === "Trail") m.roughness = 1;
    if (m.name === "Bark") m.color.set(0xffd6aa);
    if (m.name === "Leaf spray" || m.name === "Bark" || m.name === "Cedar")
      o.castShadow = true;
    if (
      type === "Grove" ||
      type === "Valley" ||
      type === "Komorebi" ||
      type === "Tsukimi"
    )
      o.receiveShadow = true;
    if (m.name === "Pasture") {
      m.color.set(0x9bb54e);
      m.emissive.set(0x343c0f);
    }
    if (m.name === "Trail" || m.name === "Pasture" || m.name === "Bark") {
      m.onBeforeCompile = (s) => {
        s.uniforms.breeze = breeze;
        s.vertexShader =
          "varying vec3 woods;\n" +
          s.vertexShader.replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\nwoods=position;",
          );
        s.fragmentShader =
          "varying vec3 woods;uniform float breeze;\n" +
          s.fragmentShader.replace(
            "#include <color_fragment>",
            `
 #include <color_fragment>
 vec2 st=woods.xz+vec2(-.31,1.8)*woods.y;
 float woodland=smoothstep(-49.,-43.,woods.z);
 float shade=texture2D(map,st*.113+.003*sin(breeze*.76)).r+.62*texture2D(map,st*.31).g;
 diffuseColor.rgb*=mix(vec3(1.21,1.04,.83),mix(vec3(.32,.41,.46),vec3(1.32,1.14,.78),smoothstep(.12,.34,shade)),woodland);
 `,
          );
      };
    }
  });
  const dummy = new T.Object3D();
  function scatter(parts, count, place) {
    const meshes = parts.map((o) => {
      const m = o.material.clone();
      wind(m);
      const mesh = new T.InstancedMesh(o.geometry, m, count);
      mesh.receiveShadow = true;
      plants.add(mesh);
      return mesh;
    });
    for (let i = 0; i < count; i++) {
      dummy.scale.setScalar(1);
      dummy.rotation.set(0, 0, 0);
      const color = place(i);
      dummy.updateMatrix();
      for (const mesh of meshes) {
        mesh.setMatrixAt(i, dummy.matrix);
        if (color) mesh.setColorAt(i, color);
      }
    }
  }
  const blade = new T.BufferGeometry();
  blade.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [
        -0.015, 0, 0, 0.015, 0, 0, -0.012, 0.31, 0.052, 0.012, 0.31, 0.052, 0,
        0.55, 0.159,
      ],
      3,
    ),
  );
  blade.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);
  blade.computeVertexNormals();
  const bladePart = {
    geometry: blade,
    material: new T.MeshLambertMaterial({ emissive: 0x161a04 }),
  };
  const tint = new T.Color();
  function pasture(i, near) {
    const z = -33 - rng() * (near ? 28 : 48);
    const edge = 0.72 + 0.24 * sin(z * 0.71) + 0.15 * cos(z * 1.86);
    const x = (i % 2 ? 1 : -1) * (edge + rng() * (near ? 4.98 : 19));
    dummy.position.set(x, hillside(x, z) - 0.024, z);
    dummy.rotation.y = rng() * 6.28;
    const h =
      (0.46 + rng() * 0.67) * Math.min(1, 0.32 + (Math.abs(x) - edge) * 0.83);
    dummy.scale.setScalar(h);
    return tint.setHSL(
      0.18 + 0.046 * rng() + 0.018 * cos(x),
      0.49,
      0.26 + 0.21 * rng() + 0.035 * cos(z + x),
    );
  }
  scatter([bladePart], mobile ? 21000 : 46000, (i) => {
    const c = pasture(i, i % 3 !== 0);
    if (i % 3 === 0) dummy.scale.x *= 1.85;
    dummy.rotation.x = 0.37 * rng() - 0.2;
    return c;
  });
  scatter(templates.Wildflower, mobile ? 240 : 530, (i) => {
    pasture(i, true);
    dummy.scale.multiplyScalar(0.68 + rng() * 0.54);
    dummy.rotation.z = 0.53 * rng() - 0.265;
  });
  scatter(templates.Foxtail, mobile ? 330 : 840, (i) => {
    pasture(i, i % 2 === 0);
    dummy.scale.multiplyScalar(1.43);
  });
  scatter(templates.Fern, mobile ? 74 : 151, (i) => {
    const z = -33.3 - rng() * 14.2,
      x = (i % 2 ? 1 : -1) * (1.23 + rng() * 2.64);
    dummy.position.set(x, -0.018, z);
    dummy.rotation.y = rng() * 6.28;
    dummy.scale.setScalar(0.41 + rng() * 0.85);
  });
  // Retain a protected walking strip at the rail edge and across both bridge thresholds.
  for (const s of [-1, 1]) {
    for (const [x, z, d] of [
      [1.46, -18, 10],
      [2.96, -28, 10],
      [3.46, -46, 26],
    ]) {
      const perimeter = hit(x * s, 0.75, z, 0.14, 2.5, d);
      perimeter.bridgeRail = z === -18;
      perimeter.cameraPass = !perimeter.bridgeRail;
    }
    for (const [x, z, w] of [
      [1.94, -13.04, 1.16],
      [2.2, -22.96, 1.68],
      [3.22, -33, 0.68],
    ])
      hit(s * x, 1, z, w, 3, 0.22).cameraPass = true;
    for (const z of [-23.78, -26.6, -29.4, -32.22])
      hit(s * 2.703, 1.55, z, 0.21, 3.1, 0.21);
    for (const z of [-13, -23]) {
      hit(s * 1.47, 1.69, z, 0.322, 3.39, 0.369).cameraMargin = 0.22;
      halo(s * 1.47, 2.42, z + 0.31, 0xffa252, 1.21);
      halo(s * 1.47, 1.69, z, 0xffab42, 0.73);
    }
  }
  // Protect the lintels and seat backs if the cat jumps on the platform.
  hit(0, 2.66, -23.502, 2.31, 0.61, 0.08);
  hit(0.36, 2.58, -29.29, 2.266, 0.59, 0.08);
  hit(-1.812, 1.343, -32.265, 1.72, 0.426, 0.07);
  hit(-2.15, 1.331, -38.885, 1.906, 0.456, 0.07);
  hit(0, 1, -58.4, 7, 3, 0.3).cameraPass = true;
  hit(-2.34, 1.4, -27.8, 1.53, 2.8, 5.86);
  hit(1.31, 0.25, -31.31, 2.16, 0.5, 0.57);
  hit(1.31, 0.75, -31.55, 2.16, 0.5, 0.1);
  hit(-1.8, 0.78, -32.4, 0.2, 1.56, 0.24);
  hit(-2.15, 0.79, -39, 0.18, 1.58, 0.19);
  hit(0, 0.3, -45.3, 7, 0.6, 0.62);
  const fixtures = new T.Group();
  scene.add(fixtures);
  for (const [x, y, z, color, power, r] of [
    [-1.22, 1.8, -13, 0xffbc6a, 5, 5],
    [1.22, 1.9, -18, 0xffb369, 6, 5],
    [-0.4, 2.59, -24.55, 0xffd497, 10, 6],
    [-2.18, 2.31, -27.9, 0xffbd66, 12, 5],
    [0, 2.64, -30.45, 0xbdeaff, 9, 6],
  ]) {
    const l = new T.PointLight(color, power, r);
    l.position.set(x, y, z);
    fixtures.add(l);
  }
  return (t, p) => {
    breeze.value = t;
    water.visible = p.z < -11 && p.z > -32;
    plants.visible = p.z < -18;
    fixtures.visible = p.z < -5 && p.z > -39;
    for (const o of woodland) o.visible = p.z < -3;
    for (const o of station) o.visible = p.z < 14;
  };
}
