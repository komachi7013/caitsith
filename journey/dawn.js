import { reusePlanar } from "../planar-reuse.js";
import { airTime, slipstream, plantGLSL } from "../street/wind.js";
import { riverbank } from "./botany.js";
import * as T from "three";
import { GLTFLoader } from "../model-loader.js";
import { Reflector } from "three/addons/objects/Reflector.js";
import url from "./Dawn.glb?url";
import { mobile } from "../touch.js";
const { sin, cos } = Math;
const smooth = T.MathUtils.smoothstep;
const breeze = { value: 0 };
function wind(m, canopy = false) {
  m.side = T.DoubleSide;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { airTime, slipstream });
    s.vertexShader =
      plantGLSL +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `
 #include <begin_vertex>
 #ifdef USE_INSTANCING
 vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
 float flex=max(0.,position.y)*.29;
 transformed+=localBend(bendPlant(instanceMatrix[3].xyz, max(0.,position.y), flex, 0.));
 #else
 vec3 p=position;
 float flex=.115*uv.y;
 transformed+=bendPlant(p,uv.y,flex,0.);
 #endif
 bladeHeight=flex;
 morningPoint=p;
 `,
      );
    const vars = "varying float bladeHeight; varying vec3 morningPoint;\n";
    s.vertexShader = vars + s.vertexShader;
    s.fragmentShader =
      vars +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        `
 #include <color_fragment>
 // Light transmitted through leaf tips, subdued in the forest.
 float field=smoothstep(44.,52.,-morningPoint.z);
 float backlight=max(0.,dot(normalize(morningPoint-cameraPosition),normalize(vec3(.19,.14,-1.))));
 float tip=smoothstep(.008,.11,bladeHeight);
 diffuseColor.rgb*=mix(.64,1.06,tip);
 diffuseColor.rgb+=vec3(.36,.205,.042)*tip*pow(backlight,6.)*(.16+.84*field);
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
 float bank=abs(p.y);
 float shore=smoothstep(3.6,5.12,bank);
 // Slow near the bank, with eddies trailing the two nearest piers.
 float px=p.x-clamp(round(p.x/4.67),0.,1.)*4.67;
 float wakeWidth=.71+.24*max(px,0.);
 float wakeDist=abs(p.y-1.4)-wakeWidth;
 float eddy=smoothstep(-.28,1.,px)*exp(-.62*abs(px)-3.6*abs(wakeDist));
 float a=noise(p*vec2(1.45,5.3)-vec2(t,.18*t));
 float b=noise(p*vec2(3.1,14.)+vec2(-t*3.,.54*t)+a);
 float c=noise(p*vec2(6.3,32.)-vec2(t*5.,0.)+b);
 vec2 n=vec2(a+b-1.,b+c-1.);
 float wake=sin(25.*p.y+a*4.+t*3.)*exp(-abs(bank-4.6)*2.)
   +eddy*2.7*sin(wakeDist*19.-t*4.+b);
 n*=.64+.36*noise(p*vec2(.39,1.72)-vec2(t*.49,0.))-.21*shore;
 n.y+=.14*wake;
 vec2 uv=vUv.xy/vUv.w+n*vec2(.015,.046)+vec2(.0,.008*wake);
 vec3 sky=texture2D(tDiffuse,uv).rgb;
 sky+=texture2D(tDiffuse,uv+vec2(.001,.004)).rgb;
 sky+=texture2D(tDiffuse,uv-vec2(.001,.004)).rgb;
 vec3 toEye=normalize(cameraPosition-vec3(p.x,-2.24,-18.-p.y));
 vec3 waveN=normalize(vec3(n.x*.105,1.,n.y*.17+.04*wake));
 float fresnel=.02+.98*pow(1.-clamp(dot(toEye,waveN),0.,1.),5.);
 vec3 river=vec3(.008,.036,.049)*(.74+.47*b)*(1.-fresnel)
   +sky*(.052+.275*fresnel)*vec3(.87,.97,1.);
 river*=1.-.41*shore;
 float foam=smoothstep(.61,.91,c*.53+b*.47+.14*eddy);
 float sparkle=pow(max(0.,dot(reflect(-toEye,waveN),normalize(vec3(.19,.17,-1.)))),96.);
 river+=vec3(.24,.31,.34)*foam*(.072+.45*abs(wake)+.31*eddy);
 river+=vec3(.84,.48,.26)*sparkle*.58;
 river+=vec3(.46,.26,.17)*smoothstep(.81,.98,c)*smoothstep(.41,.73,a)*fresnel;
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
  reusePlanar(water);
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
  const water = river(scene);
  const plants = new T.Group();
  scene.add(plants);
  riverbank(plants, hillside);
  const woodland = [],
    station = [];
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
    l.userData.powerAtNight = power;
    fixtures.add(l);
  }
  let chooseGrass;
  async function load(finish) {
    const { scene: valley } = await new GLTFLoader().loadAsync(url);
    chooseGrass = populate(valley, plants, woodland, station, rng);
    finish(valley);
    finish(plants);
    scene.add(valley);
  }
  function update(t, p) {
    breeze.value = t;
    water.visible = p.z < -11 && p.z > -32;
    plants.visible = p.z < -18;
    const weight =
      T.MathUtils.smoothstep(-p.z, 5, 7) *
      (1 - T.MathUtils.smoothstep(-p.z, 37, 39));
    for (const light of fixtures.children)
      light.intensity = weight * light.userData.powerAtNight;
    for (const o of woodland) o.visible = p.z < -3;
    for (const o of station) o.visible = p.z < 14;
  }
  function detail(camera, height) {
    if (plants.visible) chooseGrass?.(camera, height);
  }
  return { load, update, detail };
}
function populate(valley, plants, woodland, station, rng) {
  const templates = {};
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
    if (m.name === "Abutment" || m.name === "Riveted steel") {
      m.onBeforeCompile = (shader) => {
        shader.vertexShader =
          "varying vec3 bankPoint;\n" +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\nbankPoint = position;",
          );
        shader.fragmentShader =
          "varying vec3 bankPoint;\n" +
          shader.fragmentShader
            .replace(
              "#include <color_fragment>",
              `
          #include <color_fragment>
          vec2 bankUV=vec2(bankPoint.x+bankPoint.z,bankPoint.y*.12);
          float stain=texture2D(map,bankUV*.68).r;
          float waterline=1.-smoothstep(-2.21,-1.63,bankPoint.y+.32*stain);
          diffuseColor.rgb*=mix(vec3(.86+.35*stain),vec3(.28,.43,.29),waterline);
          `,
            )
            .replace(
              "#include <roughnessmap_fragment>",
              `
          #include <roughnessmap_fragment>
          roughnessFactor=mix(roughnessFactor,.26,waterline);`,
            );
      };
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
  function scatter(parts, count, place, bed = false) {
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
      // Keep both narrow station passages clear of the meadow scatter.
      if (
        !bed &&
        dummy.position.z > -36.45 &&
        Math.abs(dummy.position.x) < 2.84
      )
        dummy.position.x = Math.sign(dummy.position.x) * 3.28;
      dummy.updateMatrix();
      for (const mesh of meshes) {
        mesh.setMatrixAt(i, dummy.matrix);
        if (color) mesh.setColorAt(i, color);
      }
    }
    if (parts[0] === bladePart) partition(meshes[0]);
  }
  // Partition the grass by location, keeping every original transform and
  // colour. Three can now reject off-screen patches in the main, shadow
  // and water reflection passes independently.
  const patches = [];
  function partition(mesh) {
    const cells = new Map();
    const matrix = new T.Matrix4(),
      color = new T.Color();
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      const x = Math.floor(matrix.elements[12] / 9);
      const z = Math.floor(matrix.elements[14] / 10);
      const key = x + ":" + z;
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(i);
    }
    mesh.removeFromParent();
    for (const ids of cells.values()) {
      const tile = new T.InstancedMesh(
        mesh.geometry,
        mesh.material,
        ids.length,
      );
      tile.receiveShadow = mesh.receiveShadow;
      ids.forEach((i, j) => {
        mesh.getMatrixAt(i, matrix);
        mesh.getColorAt(i, color);
        tile.setMatrixAt(j, matrix);
        tile.setColorAt(j, color);
      });
      tile.computeBoundingSphere();
      tile.boundingSphere.radius += 0.65; // wind displacement beyond rest bounds
      tile.name = "Meadow blades";
      patches.push(tile);
      plants.add(tile);
    }
    mesh.dispose();
  }
  const blade = new T.BufferGeometry();
  // Curved taper and self-shade on the distant grass, without giving
  // every blade the cost of a full textured clump.
  const vertices = [],
    colors = [],
    indices = [];
  for (let j = 0; j <= 4; j++) {
    const t = j / 4;
    const width = 0.0105 * (1 - t * t) + 0.0002;
    for (const side of [-1, 1]) {
      vertices.push(
        side * width + 0.032 * t * t,
        0.55 * t - 0.033 * t * t,
        0.18 * t * t + 0.004 * side * t,
      );
      colors.push(0.32 + 0.86 * t, 0.37 + 0.69 * t, 0.27 + 0.55 * t);
    }
    const i = j * 2;
    if (j) indices.push(i - 2, i - 1, i, i, i - 1, i + 1);
  }
  blade.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  blade.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  blade.setIndex(indices);
  blade.computeVertexNormals();
  const bladePart = {
    geometry: blade,
    material: new T.MeshLambertMaterial({
      vertexColors: true,
      emissive: 0x090b02,
    }),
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
    // Correlated patches of long and short grass break up the even scatter.
    const tuft =
      0.5 + 0.28 * sin(2.17 * x + 0.8 * z) + 0.22 * cos(z * 2.51 - x);
    dummy.scale.setScalar(h * (0.75 + 0.54 * tuft));
    return tint.setHSL(
      0.154 + 0.042 * rng() + 0.044 * tuft,
      0.49,
      0.26 + 0.21 * rng() + 0.035 * cos(z + x),
    );
  }
  scatter([bladePart], mobile ? 21000 : 46000, (i) => {
    const c = pasture(i, i % 3 !== 0);
    if (i % 3 === 0) dummy.scale.x *= 1.72;
    else if (Math.abs(dummy.position.x) < 2.2) dummy.scale.y *= 0.68;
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
    dummy.scale.multiplyScalar(1.16);
  });
  scatter(templates.Fern, mobile ? 42 : 81, (i) => {
    const z = -33.3 - rng() * 14.2,
      x = (i % 2 ? 1 : -1) * (1.23 + rng() * 2.64);
    dummy.position.set(x, -0.018, z);
    dummy.rotation.y = rng() * 6.28;
    dummy.scale.setScalar(0.41 + rng() * 0.85);
  });
  // Use the same botanical meshes in the station planter and on the hillside.
  scatter(
    templates.Wildflower,
    24,
    (i) => {
      dummy.position.set(
        0.44 * sin(i * 4.09),
        0.59,
        -34.7 + 0.98 * cos(i * 1.81),
      );
      dummy.rotation.y = i * 2.4;
      dummy.scale.setScalar(0.55 + 0.19 * sin(i * 2.13));
    },
    true,
  );
  scatter(
    templates.Fern,
    12,
    (i) => {
      dummy.position.set(
        0.32 * cos(i * 3.41),
        0.59,
        -34.7 + 0.91 * sin(i * 1.34),
      );
      dummy.rotation.y = i * 2.36;
      dummy.scale.setScalar(0.4);
    },
    true,
  );
  // Use only the root, midpoint and tip when the curved blade's chord
  // error (~12 mm at unit scale) projects below half a pixel. Keep the
  // same normals, wind, colours and plant count at both levels.
  const distant = blade.clone();
  distant.setIndex([0, 1, 4, 4, 1, 5, 4, 5, 8, 8, 5, 9]);
  return (camera, height) => {
    const focal = (height * camera.projectionMatrix.elements[5]) / 2;
    for (const tile of patches) {
      const sphere = tile.boundingSphere;
      const near = sphere.center.distanceTo(camera.position) - sphere.radius;
      const threshold = tile.geometry === blade ? 0.42 : 0.49;
      tile.geometry =
        near > Math.max(18, (focal * 0.021) / threshold) ? distant : blade;
    }
  };
}
