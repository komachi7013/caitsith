import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Shared bind-space displacement for the skin, short fur and upper lip line.
export const muzzleLift = `
  vec2 padUV=(vec2(abs(position.x),position.y-lip.x)-vec2(.025,.006))/vec2(.023,.016);
  float pad=exp(-dot(padUV,padUV))*smoothstep(.48,.518,-position.z);
  transformed.xy+=lip.z*pad*vec2(.083*sign(position.x),.077);
`;

// Rounded tip, median groove and shaded root. Local +Z points into the mouth.
function tongueSurface() {
  const geometry = new T.SphereGeometry(1,32,16);
  const p = geometry.attributes.position;
  const colors = [];
  for (let i=0;i<p.count;i++) {
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
    const groove = Math.exp(-65*x*x) * Math.max(0,y);
    const light = (.29+.71*T.MathUtils.smoothstep(-z,-.45,1))*(1-.22*groove);
    p.setXYZ(i,x*(1-.24*z),y-.3*groove+.5*z-.18*z*z,z);
    colors.push(.32*light,.052*light,.067*light);
  }
  geometry.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  return geometry;
}

function lowerTeeth(enamel) {
  const teeth = [];
  for (const side of [-1,1]) {
    for (let i=0;i<3;i++) {
      const crown = new T.SphereGeometry(.00135,8,6);
      crown.scale(.85,.88,.9);
      crown.translate(side*(.0012+.0023*i),.00013*i*i,.00023*i*i);
      teeth.push(crown);
    }
    const fang = new T.CylinderGeometry(.00038,.00155,.005,10);
    fang.rotateZ(side*.12);
    fang.translate(side*.010,.0017,.0025);
    teeth.push(fang);
  }
  const row = new T.Mesh(mergeGeometries(teeth),enamel);
  row.name = "LowerTeeth";
  return row;
}

// Lip seam in each exported mesh's bind coordinates, plus peak gape.
// The kitten's head is proportionally larger despite its smaller root.
const fit = {
  スミ: [.447, -.526, .026],
  ムギ: [.442, -.519, .028],
  ハチ: [.439, -.515, .031],
};

export function mouth(pivot, profile, hinged = false) {
  const [y, z, gape] = fit[profile.name] ?? [.445, -.523, .029];
  const lip = { value: new T.Vector3(y, z, 0) };
  const oral = new T.Group();
  oral.name = "OralCavity";

  oral.visible = false;
  const tongue = new T.Mesh(hinged ? tongueSurface() : new T.SphereGeometry(1, 24, 12),
    new T.MeshPhongMaterial({ color:hinged ? 0xffffff : 0xb85362, vertexColors:hinged,
      specular:0x352024, shininess:24 }));
  tongue.name = "Tongue";
  const enamel = new T.MeshStandardMaterial({ color:hinged ? 0x948373 : 0xbda893, roughness:.39 });
  const tooth = new T.ConeGeometry(.0033,.011,10);
  for (const side of [-1,1]) {
    const canine = new T.Mesh(tooth, enamel);
    canine.position.set(side*.015,-.003,.006);
    canine.rotation.z = Math.PI + side*.12;
    oral.add(canine);
  }
  oral.add(tongue);
  const incisors = hinged ? lowerTeeth(enamel) : null;
  if (hinged) oral.add(incisors);
  const origin = new T.Vector3(0,y,z).sub(pivot);
  let age = 0, duration = 0, clock, start, previous = 0;
  function speak(seconds, audio) {
    previous = lip.value.z;
    duration = seconds;
    age = 0;
    clock = audio;
    start = clock?.currentTime;
  }
  function update(dt, blocked) {
    if (blocked) { duration = lip.value.z = 0; oral.visible = false; }
    if (!duration) return 0;
    age = clock?.state === "running" ? clock.currentTime - start : age + dt;
    const u = Math.min(1, age / duration);
    // Track the attack, vowel peak and falling pitch of strays/voice.js.
    // Green eyed cat, 5.25–5.67 s: a brief opening followed by a
    // progressively narrower gap. Scale the phases to each game call.
    const attack = T.MathUtils.smoothstep(u,0,hinged ? .225 : .31);
    const decay = hinged
      ? (1-.29*T.MathUtils.smoothstep(u,.23,.5))*(1-T.MathUtils.smoothstep(u,.4,.95))
      : 1 - T.MathUtils.smoothstep(u,.43,.99);
    const opening = T.MathUtils.lerp(previous,gape,attack)*decay;
    lip.value.z = opening;
    oral.visible = opening > .004;
    if (u >= 1) duration = 0;
    if (oral.visible) {
      const fraction = opening/gape;
      if (hinged) {
        const visible=T.MathUtils.smoothstep(fraction,.24,.82);
        const setback=.108-Math.sqrt(.108**2-opening**2);
        tongue.scale.set(.0105,.0033*fraction,.013);
        tongue.position.set(0,-opening*.55,.030+setback-.010*visible);
        incisors.position.set(0,-opening*.637,.0055+setback+.011*(1-visible));
        incisors.scale.set(1,visible,1);
        incisors.visible=visible>.01;
      } else {
        tongue.scale.set(.014,.006*fraction,.011);
        tongue.position.set(0,-opening*.81,.021+.005*fraction);
      }
      oral.children[0].scale.y = oral.children[1].scale.y = Math.min(1,opening/.012);
    }
    return opening/gape;
  }
  function follow(skull, rotation) {
    if (!oral.visible) return;
    oral.position.copy(origin).applyQuaternion(rotation).add(skull);
    oral.quaternion.copy(rotation);
  }
  return { speak, update, follow, lip, oral };
}
