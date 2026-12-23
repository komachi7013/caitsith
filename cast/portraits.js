import { texture, lashes } from "./strands.js";
import * as T from "three";
import { mobile } from "../touch.js";
import hairTile from "./maps/locks.jpg";
const fibres = await new T.TextureLoader().loadAsync(hairTile);
fibres.wrapS = T.MirroredRepeatWrapping;
fibres.anisotropy = 4;
// Millimetres in head space, relative to the MakeHuman eye line.
// jaw width, chin length, cheek volume, nose projection, lip width,
// brow lift, skin tone, iris, beard density, freckles
const faces = {
  Resident: [-4, -4, 2, -1, -1, 2, 0xfff3ec, 0x57362a, 0, 0.48],
  Curtains: [-5, -4, 1, 2, -1, 2, 0xf5e7e2, 0x352822, 0.13, 0],
  Pony: [4, 2, 3, 2, 3, 1, 0xf4dcd0, 0x352020, 0, 0.86],
  Crop: [4, -5, 2, -1, 3, 0, 0xe1bfac, 0x35231e, 0.85, 0],
  Waves: [-4, 5, -2, 3, 1, 4, 0xffdfc8, 0x675031, 0.32, 0.36],
  Lob: [-5, 5, -2, 3, -2, 4, 0xffe1db, 0x70452f, 0, 0.15],
  Silver: [5, 2, -2, 4, -1, 1, 0xe1bda9, 0x483528, 0.7, 0.21],
  Bun: [1, -6, 2, -2, 1, 2, 0xe9cebc, 0x33201a, 0, 0.28],
  Cook: [0, 0, 0, 0, 0, 1, 0xffe4cc, 0x36251f, 0.43, 0.15],
};
const eyeTilt = {
  Resident: 0.8,
  Curtains: -1.1,
  Pony: 1.5,
  Crop: -0.8,
  Waves: 1.6,
  Lob: -1,
  Silver: -1.7,
  Bun: 1.8,
  Cook: 0,
};
const market = ["Pony", "Crop", "Waves", "Lob", "Silver", "Bun"];
function shape(mesh, style, origin) {
  const [jaw, chin, cheek, nose, lips, brow] = faces[style];
  const skin = mesh.material.name.includes("skin");
  const g = (mesh.geometry = mesh.geometry.clone());
  const p = g.attributes.position,
    rest = new T.BufferAttribute(new Float32Array(p.count * 3), 3);
  for (let i = 0; i < p.count; i++) {
    const x = (p.getX(i) - origin) * 1000,
      y = (p.getY(i) - 1.625) * 1000,
      z = (p.getZ(i) + 0.016) * 1000;
    rest.setXYZ(i, x, y, z);
    if (y < -155) continue;
    const a = Math.abs(x),
      s = Math.sign(x);
    const spot = (u, v, w, h) =>
      Math.exp(-(((a - u) / w) ** 2 + ((y - v) / h) ** 2));
    const front = T.MathUtils.smoothstep(z, 18, 75);
    const lower = spot(37, -78, 45, 36);
    const malar = spot(45, -29, 21, 18);
    const lip = spot(21, -77, 14, 13);
    const ridge = spot(30, 14, 28, 9);
    const dx =
      s *
      (jaw * lower * Math.min(1, a / 47) * T.MathUtils.smoothstep(a, 12, 38) +
        cheek * malar * 0.52 +
        lips * lip * 0.6);
    const dy =
      eyeTilt[style] * spot(44, 1, 9, 7) -
      chin * spot(0, -111, 51, 22) +
      brow * ridge * (skin ? 0.65 : 1) +
      lip * (style === "Resident" ? 1.45 : 0.3);
    const philtrum = spot(0, -62, 3.4, 7);
    const wing = spot(13, -47, 6, 5);
    const temple = spot(65, 7, 15, 28);
    const dz =
      nose * spot(0, -37, 13, 25) +
      cheek * malar +
      0.38 * jaw * lower +
      (skin
        ? (1.1 + 0.24 * nose) * wing -
          0.83 * philtrum +
          jaw * 0.36 * temple +
          (chin * 0.39 + 0.7) * spot(0, -103, 22, 12)
        : 0);
    p.setXYZ(
      i,
      p.getX(i) + dx * 0.001 * front,
      p.getY(i) + dy * 0.001 * front,
      p.getZ(i) + dz * 0.001 * front,
    );
  }
  if (skin) {
    g.setAttribute("faceCoord", rest);
    g.computeVertexNormals();
  }
}
function complexion(m, density, freckles, age) {
  m.roughness = 0.54;
  m.customProgramCacheKey = () => "complexion";
  m.onBeforeCompile = (s) => {
    s.uniforms.detail = { value: new T.Vector3(density, freckles, age) };
    s.vertexShader =
      "attribute vec3 faceCoord; varying vec3 faceP;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n faceP=faceCoord;",
      );
    s.fragmentShader =
      `
    varying vec3 faceP;
    uniform vec3 detail;
    float grain(vec2 p){
      vec3 k=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
      k+=dot(k,k.yzx+33.33);
      return fract((k.x+k.y)*k.z);
    }
    float zone(vec2 p,vec2 center,vec2 radius){
      vec2 d=(p-center)/radius;
      return exp(-dot(d,d));
    }
    ` +
      s.fragmentShader
        .replace(
          "#include <color_fragment>",
          `
      #include <color_fragment>
      vec2 face=vec2(abs(faceP.x),faceP.y);
      vec2 uvSkin=faceP.xy+faceP.z*vec2(.23,.17);
      float nearSkin=1.-smoothstep(.55,2.8,length(vViewPosition));
      float front=smoothstep(36.,76.,faceP.z)*smoothstep(-150.,-99.,face.y);
      float cheeks=zone(face,vec2(46,-27),vec2(26,18));
      float lip=zone(face,vec2(0,-73),vec2(27,9));
      float socket=zone(face,vec2(32,1),vec2(20,10));
      float arch=4.8-.022*(face.x-31.)*(face.x-31.);
      float lash=zone(face,vec2(31,arch),vec2(14,1.15));
      float fold=zone(face,vec2(31,arch+3.3),vec2(14,1.2));
      vec3 tint=vec3(1.)+vec3(.08,-.09,-.08)*cheeks+vec3(.08,-.14,-.09)*lip;
      float tear=zone(face,vec2(29,-9),vec2(15,4));
      float nostril=zone(face,vec2(10,-49),vec2(4,2.3));
      float crease=zone(vec2(face.x+.37*face.y,face.y),vec2(-1.,-65.),vec2(2.,16.));
      tint*=1.-.095*tear-.33*nostril-(.025+.08*detail.z)*crease;
      tint*=1.-.2*socket-.65*lash-.19*fold;
      float pore=grain(floor(uvSkin*2.6));
      float spots=grain(floor(uvSkin*.92));
      float freckles=smoothstep(.944,1.,spots)*cheeks*detail.y;
      float beard=(1.-smoothstep(-87.,-61.,face.y+face.x*.16))*(1.-lip);
      beard+=zone(face,vec2(11,-64),vec2(16,5));
      float wrinkle=zone(face,vec2(52,-6),vec2(14,9))*(.5+.5*sin(.3*face.x+face.y*2.4));
      tint*=1.-detail.x*beard*(.21+.36*pore*nearSkin)-nearSkin*(.54*freckles+.085*(pore-.5))-.28*detail.z*wrinkle;
      diffuseColor.rgb*=mix(vec3(1.),tint,front);
      diffuseColor.rgb+=vec3(.014,.004,.002)*cheeks*front;
      // Rest-space millimetres keep variations attached during posing.
      float neck=zone(face,vec2(0.,-153.),vec2(65.,57.));
      float hand=smoothstep(126.,184.,face.x)*(1.-smoothstep(-750.,-673.,face.y));
      float wrist=zone(face,vec2(225.,-711.),vec2(60.,31.));
      float skinNoise=(pore-.5)*nearSkin;
      float tissue=sin(uvSkin.x*.18+sin(uvSkin.y*.22))*sin(uvSkin.y*.29);
      diffuseColor.rgb*=1.+(1.-front)*(.075*skinNoise+.026*tissue);
      diffuseColor.rgb*=1.-.11*neck-.045*wrist;
      diffuseColor.rgb*=vec3(1.)+hand*vec3(.044,-.039,-.054);
      float maskSeat=zone(face,vec2(64.,-31.),vec2(22.,51.));
      diffuseColor.rgb*=1.-front*(.17*socket+.26*maskSeat)-.12*neck*smoothstep(-35.,25.,faceP.z);

    `,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `
        #include <normal_fragment_maps>
        vec2 pores=vec2(pore,grain(floor(uvSkin*2.6)+17.))-.5;
        normal=normalize(normal+vec3(pores,0.)*.071*nearSkin*(.75+.25*front));
      `,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `
        #include <roughnessmap_fragment>
        roughnessFactor+=.062*neck+.038*hand+.07*skinNoise;
        roughnessFactor-=front*(.19*lip+.06*zone(face,vec2(0,-34),vec2(14,24)));
      `,
        )
        .replace(
          "#include <opaque_fragment>",
          `
          // Low-cost warm scattering approximation at grazing angles.
          float rimSkin=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
          outgoingLight+=diffuseColor.rgb*vec3(.14,.052,.031)*rimSkin*(.6+.4*hand);
          #include <opaque_fragment>
        `,
        );
  };
}
// Accumulate transmitted light after distance falloff and shadows. Only the
// thin layer needs this extra term. Three supplies both vectors in view space.
function throughLight(shader) {
  const lights = T.ShaderChunk.lights_fragment_begin.replaceAll(
    "RE_Direct( directLight,",
    `hairBack += directLight.color * pow(max(0., -dot(geometryViewDir, directLight.direction)), 4.);
     RE_Direct( directLight,`,
  );
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <lights_fragment_begin>", "vec3 hairBack = vec3(0.);\n" + lights)
    .replace("#include <opaque_fragment>", `
      vec3 filtered = sqrt(max(diffuseColor.rgb,vec3(0.))) * vec3(1.,.74,.48);
      outgoingLight += min(hairBack,vec3(5.)) * filtered * (.009+.32*pow(1.-diffuseColor.a,2.));
      #include <opaque_fragment>`);
}

// Share the original vertex buffers and sway. Only repeat triangles that can
// contribute partially covered pixels, keeping the cap in the depth buffer.
function veil(item, sway) {
  const g = item.geometry, uv = g.attributes.uv, index = g.index.array;
  const triangles = [];
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2];
    if (uv.getX(a) < -1 && (uv.getX(a) < -3.5 ||
        Math.max(uv.getY(a), uv.getY(b), uv.getY(c)) > 0.70))
      triangles.push(a,b,c);
  }
  const tips = new T.BufferGeometry();
  for (const [name, attr] of Object.entries(g.attributes)) tips.setAttribute(name, attr);
  tips.setIndex(triangles);
  const edge = new T.Mesh(tips, item.material.clone());
  edge.name = "FineHair";
  edge.material.name = "HairVeil";
  edge.receiveShadow = item.receiveShadow;
  comb(edge, sway, true);
  item.add(edge);
}
function comb(item, sway, soft = false) {
  // UV V runs root to tip. Use the actual light directions on desktop;
  // the mobile material keeps the same strand masks without a second BRDF.
  if (!mobile) {
    item.material = new T.MeshPhysicalMaterial({
      name: item.material.name,
      color: item.material.color,
      anisotropy: 0.52,
      anisotropyRotation: Math.PI / 2,
    });
  }
  const surface = item.material;
  surface.roughness = 0.69;
  surface.side = T.DoubleSide;
  surface.transparent = soft;
  surface.depthWrite = !soft;
  surface.forceSinglePass = true;
  surface.customProgramCacheKey = () => soft ? "fine-locks" : "combed-locks";
  surface.onBeforeCompile = (s) => {
    s.uniforms.sway = sway;
    s.uniforms.fibres = { value: fibres };
    s.uniforms.filaments = { value: texture };
    s.vertexShader =
      "uniform vec2 sway; varying vec2 strand;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
     strand=uv;
     float loose=1.-smoothstep(-.104,.145,position.y);
     loose*=.86+.14*sin(53.*position.x+position.z*38.);
     float drift = mix(sway.x,sway.y,.5+.43*sin(39.*position.x+52.*position.z));
     transformed.x+=drift*loose*loose;
     transformed.z+=drift*loose*(.22+.19*sin(position.x*77.));
     transformed.y+=abs(drift)*loose*.16;
     // Rest the lower nape on the rib knit, retaining the free ends.
     float nape=(1.-smoothstep(-.088,-.022,position.y))*(1.-smoothstep(-.055,-.012,position.z));
     transformed.z-=nape*max(0.,.114-length(transformed.xz));
   `,
      );
    s.fragmentShader =
      "uniform sampler2D fibres,filaments; varying vec2 strand;\n" +
      s.fragmentShader
        .replace(
          "#include <color_fragment>",
          `
     #include <color_fragment>
     float card=step(strand.x,-1.);
     float wisp=step(strand.x,-3.5);
     float crossUV=-strand.x-2.-2.*wisp;
     vec4 strands=texture2D(filaments,vec2(crossUV,1.-strand.y));
     vec2 path=vec2(mix(strand.x*.41,crossUV,card),strand.y);
     vec3 lockData=texture2D(fibres,path).rgb;
     float density=strands.a*(.55+.45*lockData.g);
     float start=.70+.17*clamp(.52*strands.r+.48*lockData.g,0.,1.);
     float tip=smoothstep(start,1.,strand.y);
     float coverage=mix(step(.29,density),smoothstep(.035,.55,density)*(1.-.82*tip),
                        smoothstep(start,start+.125,strand.y));
     coverage=mix(coverage,.56*strands.a*(1.-.92*tip),wisp);
     coverage=mix(1.,coverage,card);
     ${soft ? "if(coverage<.025 || coverage>=.985) discard; diffuseColor.a=coverage;"
             : "if(coverage<.985) discard;"}
     diffuseColor.rgb*=clamp(.53+.69*lockData.r+.28*lockData.b,.52,1.41);
     diffuseColor.rgb*=.72+.28*smoothstep(.02,.47,1.-strand.y);
     diffuseColor.rgb*=mix(1.,.37+strands.r,card);
     float u=mix(strand.x,crossUV,card)+.019*sin(7.*strand.y+strand.x);
     float ribbon=sin(5.3*u+1.8*strand.y);
     diffuseColor.rgb*=mix(vec3(.84,.79,.75),vec3(1.24,1.19,1.12),.5+.5*ribbon);
     float fine=1.-smoothstep(.006,.06,fwidth(u));
     float fibre=.25*sin(u*59.)+.29*sin(u*167.+sin(113.*u))+.19*sin(u*314.);
     float glint=pow(max(0.,cos(7.*strand.y-2.1+.6*ribbon)),14.);
     diffuseColor.rgb*=(.84+.15*sin(u*18.)+fine*fibre)*(.97+.12*glint);
   `,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `#include <roughnessmap_fragment>
       roughnessFactor=clamp(.74-.16*lockData.r-.11*glint,.44,.79);
      `,
        )
        .replace(
          "#include <opaque_fragment>",
          `// Soft grazing reflection across the combed fibres.
       float edgeHair=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
       outgoingLight+=edgeHair*(.026+.115*glint)*sqrt(max(diffuseColor.rgb,vec3(0.)));
       #include <opaque_fragment>`,
        );
    if (soft) throughLight(s);
  };
}
export function portrait(root, hair, index) {
  const style =
    index == null
      ? { Home: "Resident", Walk: "Curtains", Cook: "Cook" }[root.name]
      : market[index];
  const id =
    index == null
      ? root.name
      : root.getObjectByName("HomeHead")
        ? "Home"
        : "Walk";
  const origin = { Home: 0, Walk: 0.84, Cook: -0.84 }[id];
  const [, , , , , , tone, iris, beard, freckles] = faces[style];
  const obsolete = [];
  let skin, crop;
  root.traverse((o) => {
    if (!o.isMesh) return;
    const name = o.material.name;
    if (
      id === "Home" &&
      o.name.includes("_Head") &&
      /^(Brass|Oxblood)/.test(name)
    ) {
      obsolete.push(o);
      return;
    }
    if (name.includes("skin") || name.startsWith("eyebrow")) {
      shape(o, style, origin);
      const m = (o.material = o.material.clone());
      if (name.includes("skin")) {
        skin = o;
        m.color.set(tone);
        complexion(
          m,
          beard,
          freckles,
          style === "Silver" || id === "Cook" ? 1 : 0.12,
        );
      } else {
        m.alphaTest = 0.26;
        m.transparent = true;
        m.depthWrite = false;
        m.opacity = style === "Silver" ? 0.55 : id === "Home" ? 0.68 : 0.81;
        m.color.set(0xbdaa99);
      }
    }
    if (name === "short01") {
      // Keep the cook's cropped MakeHuman cut under the hachimaki.
      const cut = (o.material = o.material.clone());
      crop = o;
      cut.alphaTest = 0.78;
      cut.roughness = 0.59;
      cut.normalMap = null;
      cut.customProgramCacheKey = () => "cropped-hair";
      cut.onBeforeCompile = (s) => {
        s.uniforms.fibres = { value: fibres };
        s.fragmentShader =
          "uniform sampler2D fibres;\n" +
          s.fragmentShader.replace(
            "#include <color_fragment>",
            `
          #include <color_fragment>
          vec3 locks=texture2D(fibres,vec2(vMapUv.x*6.,fract(vMapUv.y*2.))).rgb;
          float silver = smoothstep(.74,.94,locks.g)*smoothstep(.36,.76,locks.r);
          diffuseColor.rgb*=.51+.91*locks.r+.23*locks.b;
          diffuseColor.rgb+=vec3(.13,.11,.09)*silver;

        `,
          );
      };
    }
    if (name === "Sclera") {
      o.material = o.material.clone();
      o.material.color.set(0xd0bab0);
    }
    if (name === "Umber" && o.name.includes("_Eye")) {
      o.material = o.material.clone();
      o.material.color.set(iris).multiplyScalar(1.45);
      const g = (o.geometry = o.geometry.clone());
      g.computeBoundingBox();
      const center = g.boundingBox.getCenter(new T.Vector3()),
        p = g.attributes.position;
      const color = new T.BufferAttribute(new Float32Array(3 * p.count), 3);
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i) - center.x,
          y = p.getY(i) - center.y;
        const r = Math.hypot(x, y) / 0.0062,
          angle = Math.atan2(y, x);
        const light =
          (1 - 0.76 * T.MathUtils.smoothstep(r, 0.82, 1)) *
          (1 - (0.44 * y) / 0.0062) *
          (0.9 + 0.24 * Math.sin(angle * 9 + 3 * r));
        color.setXYZ(i, light, light * 0.93, light * 0.88);
      }
      g.setAttribute("color", color);
      o.material.vertexColors = true;
    }
  });
  obsolete.forEach((o) => o.removeFromParent());
  root.userData.portrait = style;
  const fringe = lashes(skin);
  if (style === "Cook") {
    // The cropped cut uses MakeHuman's own density map and skeleton. Keep the
    // original depth for solid fibres; blend the remaining texels just once.
    const edge = crop.clone(false);
    edge.name = "FineHair";
    const soft = (edge.material = crop.material.clone());
    soft.name = "HairVeil";
    soft.transparent = true;
    soft.forceSinglePass = true;
    soft.depthWrite = false;
    soft.alphaTest = 0.04;
    soft.customProgramCacheKey = () => "fine-cropped-hair";
    soft.onBeforeCompile = (s) => {
      crop.material.onBeforeCompile(s);
      s.fragmentShader = s.fragmentShader.replace(
        "#include <alphatest_fragment>",
        `#include <alphatest_fragment>
         if(diffuseColor.a>=${crop.material.alphaTest}) discard;`,
      );
      throughLight(s);
    };
    crop.parent.add(edge);
    return fringe;
  }
  const item = hair.getObjectByName(style + "_Locks" + style);
  const sway = { value: new T.Vector2() };
  root.userData.sway = sway;
  veil(item, sway);
  comb(item, sway);
  root.getObjectByName(id + "Head").add(item);
  return fringe;
}
