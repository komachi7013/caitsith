import * as T from "three";

// The carved surfaces are sampled in head space, so grain and glaze
// stay registered through every turn without a second texture atlas.
function finish(m, style) {
  const finishType = ["Cook", "Waves", "Crop"].includes(style) ? "wood" :
    ["Resident","Lob","Bun"].includes(style) ? "ceramic" : "brushed";
  m.customProgramCacheKey = () => "festival-" + finishType;
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      "varying vec3 craft;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\ncraft=position*1000.;",
      );
    s.fragmentShader =
      `
    varying vec3 craft;
    float hashMask(vec2 p){
      vec3 a=fract(p.xyx*vec3(.1099,.1031,.129));
      a+=dot(a,a.yzx+19.19);
      return fract((a.x+a.y)*a.z);
    }
    float craze(vec2 uv){
      vec2 id=floor(uv), f=fract(uv);
      vec2 best=vec2(8.);
      for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
        vec2 v=vec2(i,j);
        vec2 q=v+.16+.68*vec2(hashMask(id+v),hashMask(id+v+9.))-f;
        float d=dot(q,q);
        best=vec2(min(d,best.x),min(best.y,max(best.x,d)));
      }
      return 1.-smoothstep(.005,.054,best.y-best.x);
    }
    ` +
      s.fragmentShader
        .replace(
          "#include <color_fragment>",
          `
    #include <color_fragment>
    vec2 mm=craft.xy+craft.z*vec2(.21,.06);
    float closeUp=1.-smoothstep(.75,2.1,length(vViewPosition));
    float grit=hashMask(floor(mm*4.));
    ${
      finishType === "wood"
        ? `
    float knots=length((mm-vec2(-12.,58.))*vec2(.6,1.));
    float fibre=mm.x+4.*sin(mm.y*.046)+2.*sin(knots*.23)+.3*sin(mm.y*.66);
    diffuseColor.rgb*=.92+.08*sin(fibre*1.45)+closeUp*(.10*sin(fibre*6.)+.19*(grit-.5));
    `
        : finishType === "ceramic"
          ? `
    if(closeUp>.01)diffuseColor.rgb*=1.-closeUp*(.18*craze(mm/6.+.05*sin(mm.yx))+.06*grit);
    `
          : `
    diffuseColor.rgb*=.94+.06*sin(.08*mm.x+.09*mm.y)+.12*(grit-.5)*closeUp;
    `
    }
    `,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `#include <roughnessmap_fragment>
          float rub=smoothstep(57.,87.,abs(craft.x));
          float brushed=.5+.5*sin(.46*mm.x+.07*mm.y+sin(.32*mm.y));
          roughnessFactor=clamp(roughnessFactor+closeUp*(.08*(grit-.5)+.072*brushed-.065*rub),.18,.8);
          diffuseColor.rgb*=1.-.075*rub*brushed;
          `,
        )
        .replace(
          "#include <opaque_fragment>",
          `
    vec3 rayMask=reflect(-normalize(vViewPosition),normal);
    float strip=exp(-85.*pow(abs(rayMask.x+.43),2.))*smoothstep(-.35,.4,rayMask.y);
    float edge=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
    outgoingLight+=(strip*vec3(.5,.75,.84)+edge*vec3(.19,.11,.09))*${finishType === "wood" ? ".12" : ".38"};
    #include <opaque_fragment>`,
        );
  };
}
const springs = new WeakMap();
export function wearMask(head, style, library) {
  const pieces = library.children.filter((o) => o.name.startsWith(style));
  if (!pieces.length || !head)
    throw new Error("Missing festival mask or head for " + style);
  const drops = [];
  for (const obj of pieces) {
    const m = obj.material;
    m.side = T.DoubleSide;
    if (m.name === "Gilt") {
      m.emissive.setHex(0x744108);
      m.emissiveIntensity = 0.44;
    }
    if (m.name.endsWith("Finish")) finish(m, style);
    if (/Left_|Right_/.test(obj.name)) drops.push(obj);
    head.add(obj);
  }
  springs.set(head, {
    drops,
    x: 0,
    z: 0,
    vx: 0,
    vz: 0,
    last: null,
    length: style === "Pony" ? 1.32 : style === "Resident" ? 1 : 0.89,
  });
}
export function maskMotion(head, dt, now, beat, stride, focus) {
  const spring = springs.get(head);
  if (!spring) return null;
  const { drops } = spring;
  const yaw = head.rotation.y;
  const turn = T.MathUtils.clamp(
    (yaw - (spring.last ?? yaw)) / Math.max(0.008, dt),
    -4,
    4,
  );
  spring.last = yaw;
  // Damped pendulum relative to the head. The knot itself never moves.
  const x = -0.78 * head.rotation.x + 0.09 * stride * Math.sin(2 * beat);
  const z = -head.rotation.z + 0.12 * stride * Math.sin(beat) - 0.065 * turn;
  for (let left = Math.min(dt, 0.08); left > 0; left -= 0.008) {
    const h = Math.min(left, 0.008);
    for (const [axis, target] of [
      ["x", x],
      ["z", z],
    ]) {
      const v = "v" + axis;
      spring[v] +=
        h * ((155 / spring.length) * (target - spring[axis]) - 10 * spring[v]);
      spring[axis] += h * spring[v];
    }
  }
  for (const o of drops) {
    const side = Math.sign(o.position.x);
    o.rotation.set(
      T.MathUtils.clamp(spring.x, -0.68, 0.19),
      0,
      side * T.MathUtils.clamp(0.07 + side * spring.z, -0.014, 0.43),
    );
  }
  // Short fixations between glances, attenuated while tracking the cat.
  return (
    (0.035 - 0.025 * focus) *
    Math.tanh(6 * Math.sin(2.3 * now + 0.5 * Math.sin(4 * now)))
  );
}
