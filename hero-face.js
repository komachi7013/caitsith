import * as T from "three";
import { mobile } from "./touch.js";
const { clamp, damp } = T.MathUtils;

// The corneal cap is fixed to the skull. Only the pupil and the pigmented
// layer behind the specular highlight follow the gaze.
function cornea(mesh, pupil, gaze, aperture, tint) {
  const g = mesh.geometry;
  const uv = g.attributes.uv;
  const lens = new T.BufferAttribute(new Float32Array(uv.count * 2), 2);
  for (let i = 0; i < uv.count; i++)
    lens.setXY(i, 2 * uv.getX(i) - 1, 1 - 2 * uv.getY(i));
  g.setAttribute("lens", lens);
  const mat = mesh.material = new T.MeshPhysicalMaterial({
    side: T.DoubleSide, roughness: 0.22, clearcoat: mobile ? 0 : 0.82,
    clearcoatRoughness: 0.09, ior: 1.376, name: "Jade cornea",
  });
  mat.customProgramCacheKey = () => "hero-cornea";
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { eyeSide: { value: mesh.name.startsWith("EyeL") ? -1 : 1 }, pupil, gaze, aperture, irisTint: { value: tint } });
    shader.vertexShader = "attribute vec2 lens; varying vec2 eyeUV;\n" +
      shader.vertexShader.replace("#include <begin_vertex>",
        "#include <begin_vertex>\n eyeUV=lens;");
    shader.fragmentShader =
      "uniform vec3 irisTint; uniform float pupil,aperture,eyeSide; uniform vec2 gaze; varying vec2 eyeUV;\n" +
      shader.fragmentShader.replace("#include <color_fragment>", `
        vec2 q=eyeUV*vec2(1.12,1.)-gaze;
        float r=length(q);
        float a=atan(q.y,q.x+.00001);
        float detail=1.-smoothstep(.03,.24,fwidth(a));
        float fibres=sin(71.*a+3.*r)+.57*sin(163.*a-7.*r)+.42*sin(29.*a+sin(78.*a));
        float slit=(1.-smoothstep(.28,.56,pupil))*smoothstep(.04,.8,abs(q.y));
        float p=length(q/vec2(pupil*(1.-.38*slit),.76+.083*pupil));
        vec3 jade=mix(vec3(.59,.467,.167), vec3(.352,.526,.219),smoothstep(.33,.89,r));
        jade*=irisTint;
        float rings=sin(36.*r+fibres*1.75+sin(23.*a));
        jade*=1.06+.125*fibres*detail+.044*rings*detail+.055*cos(13.*a+r*11.);
        jade*=.68+.32*smoothstep(.78,1.48,p);
        // Dark limbal ring with a broken inner boundary and a warm collarette.
        jade*=1.-.82*smoothstep(.81,1.01,r+.019*detail*fibres);
        jade+=vec3(.075,.044,.009)*exp(-37.*abs(p-1.19+.066*fibres))*detail;
        jade*=.92+.16*smoothstep(-.67,.16,-q.y);
        vec3 pigment=mix(vec3(.004,.006,.009),jade,smoothstep(.96,1.052,p));
        float span=pow(max(.0,1.-eyeUV.x*eyeUV.x),.60);
        // Match the lower lid in make_cat.py, including its asymmetric
        // canthal slope and the piecewise interpolation of the blink keys.
        float x=eyeUV.x*eyeSide;
        float line=-.168+.036*x+.074*x*x;
        float k0=aperture<.36?0.:(aperture<.72?.36:.72);
        float k1=aperture<.36?.36:(aperture<.72?.72:1.);
        float opening=aperture-.2294*(aperture*(1.-k0-k1)+k0*k1);
        float low=span*(line-(1.+line)*opening+.033*x*aperture);
        float height=eyeUV.y-low;
        float pool=1.-smoothstep(-.95,-.49,x);
        float thin=abs(height-.045-.02*pool);
        float aa=min(.075,fwidth(height)*.5);
        float tear=(1.-smoothstep(.008,.054+aa,thin))*smoothstep(.09,.52,span)
          *smoothstep(.16,.62,aperture)*(.27+.6*pool+.46*exp(-18.*(x-.25)*(x-.25)));
        pigment*=.65+.35*smoothstep(.0,.16,height);
        float shade=smoothstep(-.47,.025,eyeUV.y-span*aperture*.84);
        // Broad sky reflection under the point highlights.
        vec2 reflected=(eyeUV-vec2(-.11,.32))*vec2(1.45,3.3);
        pigment+=vec3(.048,.066,.09)*exp(-dot(reflected,reflected));
        diffuseColor.rgb=pigment*(1.-.63*shade)+tear*vec3(.23,.25,.26)+vec3(.025,.037,.054)
          *smoothstep(.02,.53,eyeUV.y)*(1.-smoothstep(.73,1.1,r));
      `);
  };
}

export function heroFace(model, profile) {
  const hasJaw = !!model.getObjectByName("Mandible");
  const tint = new T.Color(...(profile.iris ?? [1, 1, 1]));
  const pupil = { value: 0.49 }, gaze = { value: new T.Vector2() };
  const folds = [], reflections = [];
  const lidFur = new T.MeshPhongMaterial({
    name: "Orbital coat", vertexColors: true, side: T.DoubleSide,
    specular: 0x080604, shininess: 9,
  });
  // The moving wet strip has a tight lobe. Keep the surrounding short
  // coat diffuse, even on a saturated or very pale face.
  lidFur.customProgramCacheKey = () => "feline-lid-margin";
  lidFur.onBeforeCompile = (shader) => {
    // Each guard hair is one double-sided triangle. Its own normal can
    // swing through 180 degrees in a blink. Use the local orbital dome
    // instead, transformed by the same skull matrix as the lid.
    shader.vertexShader = "varying vec2 lidUV;\n" + shader.vertexShader
      .replace("#include <skinnormal_vertex>", `
        lidUV=vec2(uv.x,1.-uv.y);
        if (lidUV.y>.999 && abs(lidUV.x-.5)<.001) {
          objectNormal=normalize(vec3(.46*sign(position.x)+16.*(position.x-.045*sign(position.x)),
                                      18.*(position.y-.508),-1.));
        }
        #include <skinnormal_vertex>
      `);
    shader.fragmentShader = "varying vec2 lidUV;\n" + shader.fragmentShader
      .replace("#include <normal_fragment_begin>", `#include <normal_fragment_begin>
        if (lidUV.y>.999 && abs(lidUV.x-.5)<.001) normal*=faceDirection;
      `).replace(
      "#include <lights_phong_fragment>", `#include <lights_phong_fragment>
      float margin=1.-smoothstep(.052,.18,lidUV.y);
      float corner=1.-smoothstep(.02,.23,lidUV.x);
      material.specularColor=mix(material.specularColor,vec3(.28,.26,.24),margin);
      material.specularShininess=mix(9.,65.,margin);
      material.diffuseColor*=1.-.28*corner*(1.-smoothstep(.06,.38,lidUV.y));
      `);
  };
  const eyes = [{ value: 0.72 }, { value: 0.72 }];
  model.traverse((o) => {
    if (!o.isMesh) return;
    const side = /^(Eye|UpperFold|LowerFold)L/.test(o.name) ? 0 : 1;
    if (/^Eye[LR]/.test(o.name)) {
      cornea(o, pupil, gaze, eyes[side], tint);
    }
    if (/^(Upper|Lower)Fold/.test(o.name)) {
      o.material = lidFur;
      folds.push({ o, side });
    }
    if (o.name.startsWith("Glint")) {
      o.material = o.material.clone();
      o.material.emissive.set(0xb2bbc6);
      reflections.push({ o, side: o.name.startsWith("GlintL") ? 0 : 1 });
    }
  });
  let calm = 0.72;
  return function express(t, dt, m, light, moving, run, air, tired, water, voice, look, closure, focus) {
    lidFur.color.setScalar(1 - 0.39 * water);
    const attention = Math.max(.62 * focus.listen, .46 * focus.interest, air * 0.62, m.load ?? 0,
      Math.min(1, Math.abs(m.gaze ?? 0) * 1.4), m.sniff ? 0.72 : 0);
    const relaxed = (profile.relaxed ?? 0.745) + 0.064 * moving - 0.046 * (m.sneak ? 1 : 0) - (tired ? 0.25 : 0)
      - 0.15 * water - (hasJaw ? .038 : .1) * voice - 0.09 * (m.wash ?? 0) - (profile.sitSquint ?? .125) * (m.sit ?? 0);
    calm = damp(calm, T.MathUtils.lerp(relaxed, 0.98, attention), attention > 0.5 ? 14 : 6, dt);
    const target = clamp(0.685 - 0.56 * light + 0.092 * attention, 0.135, 0.79);
    pupil.value = damp(pupil.value, target, target < pupil.value ? 5 : 2.3, dt);
    // The iris leads the skull and recentres as the head catches up.
    const residual = m.gaze != null ? m.gaze - look : (focus.yaw - look) * focus.interest;
    const drift = (1 - focus.interest) * (1 - closure);
    gaze.value.x = damp(gaze.value.x, clamp(-.38 * residual
      + .021 * drift * Math.sin(2.1*t), -.155, .155), 36, dt);
    gaze.value.y = damp(gaze.value.y, clamp(.028 * drift * Math.sin(1.7*t) + .044 * air
      + .47 * (focus.pitch * focus.interest - .75 * focus.lift), -.12, .12), 28, dt);
    for (let side = 0; side < 2; side++) {
      const ease = 0.013 * Math.sin(t*1.55 + side*0.47*moving);
      eyes[side].value = clamp((calm + ease + gaze.value.y*0.22) * (1-closure), 0, 1);
    }
    for (const { o, side } of folds) {
      const open = eyes[side].value;
      const weights = o.morphTargetInfluences, keys = o.morphTargetDictionary;
      weights[keys.Relax] = Math.max(0, Math.min((1-open)/0.28, (open-0.36)/0.36));
      weights[keys.Squint] = Math.max(0, 1-Math.abs(open-0.36)/0.36);
      weights[keys.Shut] = Math.max(0, 1-open/0.36);
    }
    for (const { o, side } of reflections) o.visible = eyes[side].value > 0.32;
    return eyes;
  };
}
