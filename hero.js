import { mouth, muzzleLift } from "./cat-mouth.js";
import { attention } from "./attention.js";
import { footing } from "./footing.js";
import { heroFace } from "./hero-face.js";
import { flightPose, leapPose, spineArc, swingHeight, swingPitch } from "./locomotion.js";
import { pullPoint } from "./street/pull-cord.js";
import { stepHeight } from "./street/housing-layout.js";
import * as T from "three";
import { GLTFLoader } from "./model-loader.js";
import url from "./hero.glb?url";
import { group } from "./world.js";
import { groom } from "./groom.js";
const { damp, lerp, smoothstep, clamp } = T.MathUtils;
const { sin, cos, PI } = Math;
const V = T.Vector3,
  Q = T.Quaternion;
const v = (...values) => new V(...values);
const rotation = (...values) => new Q().setFromEuler(new T.Euler(...values));
const tailName = (i) => "Tail" + String(i).padStart(2, "0");

// All targets are computed in the root frame; bind orientations (including
// Blender bone roll) are preserved when converting them back to local space.
function controller(model) {
  const joints = {};
  model.updateMatrixWorld(true);
  model.traverse((b) => {

    if (!b.isBone) return;
    joints[b.name] = {
      b,
      rest: b.getWorldPosition(new V()),
      bind: b.getWorldQuaternion(new Q()),
      p: new V(),
      q: new Q(),
    };
  });
  function place(name, p, q) {
    const j = joints[name],
      a = joints[j.b.parent.name];
    j.p.copy(p);
    j.q.multiplyQuaternions(q, j.bind);
    if (!a) {
      j.b.position.copy(j.p);
      j.b.quaternion.copy(j.q);
      return;
    }
    const inv = a.q.clone().invert();
    j.b.position.subVectors(j.p, a.p).applyQuaternion(inv);
    j.b.quaternion.multiplyQuaternions(inv, j.q);
  }
  function aim(key, next, start, end) {
    const dir = joints[next].rest.clone().sub(joints[key].rest).normalize();
    place(
      key,
      start,
      new Q().setFromUnitVectors(dir, end.clone().sub(start).normalize()),
    );
  }
  return { place, aim, joints };
}
export async function createHero(profile = {}) {
  const stanceWidth = profile.stanceWidth ?? .059;
  const { scene: model } = await new GLTFLoader().loadAsync(profile.url ?? url);
  const { place, aim, joints } = controller(model);
  const articulated = !!joints.Mandible;
  let pelvicYaw = 0, pelvicRoll = 0;
  // Express each facial pivot in skull space, independent of Blender bone roll.
  const hinges = ["Mandible","UpperLidL","LowerLidL","UpperLidR","LowerLidR"]
    .filter(name => joints[name]).map(name => ({
      name, offset: joints[name].rest.clone().sub(joints.Skull.rest),
      upper: name.startsWith("Upper"), eye: name.endsWith("L") ? 0 : 1,
    }));
  const hingePoint = v(), hingeQ = new Q(), lateralAxis = v(1,0,0);
  const body = model
    .getObjectsByProperty("isSkinnedMesh", true)
    .find((o) => o.name.startsWith("Body"));
  const muzzle = mouth(joints.Skull.rest, profile, articulated);
  const { paint, wet, seated, loaf, muscle, shoulders, thighs, drift } = groom(body, profile, muzzle.lip);
  let trailingSpeed = 0, trailingRise = 0;
  const whiskers = { value: new V() };
  let spineBend = 0, ribLift = 0, neckFollow = 0;
  model.traverse((obj) => {
    if (!obj.isMesh) return;
    // A bind-pose bound can clip the tail or a stretched paw. Use a
    // conservative full-pose sphere in the cat's frame for every pass.
    if (obj.isSkinnedMesh) {
      obj.boundingSphere = new T.Sphere(new V(0,.38,.16),1.55);
      obj.frustumCulled = true;
    }
    obj.material.side = T.DoubleSide;
    if (articulated && obj.material.name === "Lash") {
      const line = obj.material = obj.material.clone();
      line.customProgramCacheKey = () => "cat-lip-line";
      line.onBeforeCompile = (shader) => {
        shader.uniforms.lip = muzzle.lip;
        shader.vertexShader = "uniform vec3 lip;\n" + shader.vertexShader.replace(
          "#include <begin_vertex>", "#include <begin_vertex>\n" + muzzleLift);
      };
    }
    if (obj.material.name === "Pinna") {
      const ear = (obj.material = obj.material.clone());
      ear.customProgramCacheKey = () => "ear-tissue";
      ear.onBeforeCompile = (s) => {
        s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", `
          #if NUM_DIR_LIGHTS > 0
            float backlight=pow(max(0.,-dot(normalize(vViewPosition),directionalLights[0].direction)),2.);
            float thickness=smoothstep(.11,.56,diffuseColor.r);
            float wrap=max(0.,-dot(normal,directionalLights[0].direction));
            outgoingLight+=directionalLights[0].color*vec3(.215,.055,.032)
              *backlight*thickness*(.28+.72*wrap);
          #endif
          #include <opaque_fragment>`);
      };
    }
    if (obj.material.name === "Whisker") {
      const hair = (obj.material = obj.material.clone());
      hair.transparent = true;
      hair.opacity = .67;
      hair.depthWrite = false;
      hair.forceSinglePass = true;
      hair.customProgramCacheKey = () => "vibrissae";
      hair.onBeforeCompile = (s) => {
        s.uniforms.probe = whiskers;
        s.vertexShader = "uniform vec3 probe;\n" + s.vertexShader.replace(
          "#include <begin_vertex>", `#include <begin_vertex>
           float flex=smoothstep(.055,.198,abs(position.x))*(1.-smoothstep(.49,.528,position.y));
           float sweep=probe.x+sign(position.x)*probe.z;
           transformed.z-=sweep*.055*flex;
           transformed.x+=sign(position.x)*.013*sweep*flex;
           transformed.y+=flex*(probe.x*.005+probe.y-.014*flex);`);
      };
    }
    if (obj.name.startsWith("Nasal") || obj.material.name === "Pads") {
      const m = (obj.material = obj.material.clone());
      m.roughness = obj.material.name === "Pads" ? 0.61 : 0.32;
      m.customProgramCacheKey = () => "noseLeather";
      m.onBeforeCompile = (shader) => {
        shader.vertexShader =
          "varying vec2 noseUV;\n" +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\n noseUV=position.xy*840.;",
          );
        shader.fragmentShader =
          "varying vec2 noseUV;\n" +
          shader.fragmentShader.replace(
            "#include <color_fragment>",
            `
          #include <color_fragment>
          vec2 cell=noseUV;
          cell+=.13*sin(cell.yx*1.7);
          cell.x+=.5*mod(floor(cell.y),2.);
          float pore=smoothstep(.27,.53,length(fract(cell)-.5));
          diffuseColor.rgb*=1.-.23*pore*(1.-smoothstep(.38,1.,length(fwidth(noseUV))));
        `,
          );
      };
    }
  });
  model.add(muzzle.oral);
  const tempo = profile.tempo ?? 1;
  const express = heroFace(model, profile);
  const root = group();
  root.add(model);
  const modelBase = model.position.y;
  const notice = attention(root, tempo);
  const supportFrame = footing(root, profile);
  const feet = ["HindpawL", "ForepawL", "HindpawR", "ForepawR"].map(
    (key) => joints[key].b,
  );
  const rhythm = (profile.seed ?? 0) * 0.073;
  let phase = 0,
    activity = 0,
    run = 0,
    sneak = 0,
    rest = 0,
    settle = 0,
    dip = 0,
    air = 0,
    flight = 0,
    ago = 0,
    vy = 0,
    look = 0,
    blinkRecovery = 0,
    guard = 0,
    carriage = 0,
    standLift = 0,
    reach = 0,
    voice = 0;
  const tailYaw = new Float32Array(14), tailPitch = new Float32Array(14);
  const yawSpeed = new Float32Array(14), pitchSpeed = new Float32Array(14);
  const { tailRate = 1.52, tail = 0, tailCurl = .35, tailLag = 1 } = profile;
  let primeTail = true;
  // Exact critically damped response for a constant angular target.
  // The distal joints take longer to settle even on slow frames.
  function followTail(angle, velocity, i, goal, rate, dt) {
    if (primeTail) angle[i] = goal;
    const offset = angle[i] - goal, drive = velocity[i] + rate * offset;
    const decay = Math.exp(-rate * dt);
    angle[i] = goal + (offset + drive * dt) * decay;
    velocity[i] = (velocity[i] - rate * drive * dt) * decay;
  }
  // Mouth socket in the same frame as the procedural skull, before bone roll.
  const jaw = v(),
    biteRotation = new Q();
  function hold(fish, t) {
    fish.visible = true;
    root.localToWorld(fish.position.copy(jaw));
    fish.quaternion.copy(root.quaternion).multiply(biteRotation);
    fish.rotateZ(0.09 * Math.sin(t * 6.3));
  }
  function animate(t, speed, sleep, water, scratch, tired, call, m, dt, targets = null) {
    // Smelling a trail is distinct from touching noses during greetings.
    const sample = m.sampling ?? 0, drawBreath = sample * (m.inhale ?? 0);
    const wash = m.wash ?? 0,
      stroke = wash * (0.5 + 0.5 * sin(t * 10));
    const bite = Math.max(
      m.bite ?? 0,
      (m.chew ?? 0) * (0.89 + 0.09 * sin(t * 14)),
    );
    const { load = 0, impact = 0, turn = 0, followThrough = 0 } = m;
    const sky = root.parent?.userData;
    const daylight = sky?.catLight ?? 0.6;
    // Save data tracks total wetness. Redistribute it visually without
    // changing warmth, grooming, or any other gameplay costs.
    const coatWater = wet.value;
    const amount = clamp(water, 0, 1);
    const backWater = m.splash ? amount * .09 : Math.min(1, amount * 1.22);
    const pawWater = m.splash ? Math.min(1, amount * 1.58) : amount * (.55 + .45 * amount);
    const dryRate = (profile.drying ?? 1) * (m.wash || m.shake ? 9 : 3.6);
    coatWater.x = damp(coatWater.x, backWater, backWater > coatWater.x ? 6 : dryRate, dt);
    coatWater.y = damp(coatWater.y, pawWater, pawWater > coatWater.y ? 11 : dryRate * .82, dt);
    coatWater.z = damp(coatWater.z, -(m.shake ?? 0), 24, dt);
    const airborne = m.air > 0;
    if (airborne) {
      ago = m.air;
      vy = m.vy ?? 0;
      // A short hop and a long drop have different timing. Use vertical
      // speed for the landing reach, and time for the initial push-off.
      // With gravity 12, elapsed time plus remaining ascent time is
      // constant. Avoid holding a single apex pose while vy is positive.
      flight = m.flightPhase ?? (vy <= 0
        ? .5 + .5 * smoothstep(-vy, 0, 4.8)
        : articulated ? .5 * ago / (ago + vy / 12)
          : Math.min(.5, ago * 1.94, .62 - .064*vy));
      flight = clamp(flight, 0, 1);
    }
    air = airborne ? smoothstep(ago, 0, 0.105) : Math.max(0, air - dt * 8.2);
    const ascent = clamp(vy / 5, -1, 1);
    const arch = air * spineArc(flight);
    activity = damp(activity, smoothstep(speed, 0.024, 0.43), 21, dt);
    sneak = damp(sneak, +m.sneak, 10, dt);
    const previousRest = rest;
    rest = damp(
      rest,
      Number(
        Boolean(sleep || (root.userData.curlUp && speed < 0.09 && !airborne)),
      ),
      6,
      dt,
    );
    reach = damp(reach, +scratch, 10, dt);
    const vowel = muzzle.update(dt, m.carry || m.pull);
    voice = damp(voice, Math.max(+call, vowel), 11, dt);
    dip = damp(dip, Math.max(bite, load), 36, dt);
    run = damp(run, smoothstep(speed, 2.58, 3.91), 11, dt);
    const sitGoal = Math.max(m.sit ?? 0, wash) * (1-air);
    // Cross-fade directly between two folded poses. Independently easing
    // both to standing lifts the pelvis and unwinds the tail mid-transfer.
    if (articulated && previousRest > rest && sitGoal > 0)
      settle = Math.max(settle, sitGoal * previousRest);
    if (!(articulated && rest > previousRest && rest < .99 && sitGoal < settle))
      settle = damp(settle, sitGoal, sitGoal > settle ? 7 : 14, dt);
    const sitting = settle * (1-rest);
    seated.value = smoothstep(sitting,.15,.97)*(1-wash);
    loaf.value = smoothstep(rest,.38,.99);
    const foldedPose = sitting + rest;
    const surface = m.deck ?? (m.stair ? stepHeight : null);
    const feetOn = supportFrame.begin(m, surface, dt, speed, airborne, foldedPose);
    model.position.y = modelBase + feetOn.bedding;
    const walk = (1-sitting) * Math.max(activity, .72 * feetOn.pivot) * (1 - air) * (1 - dip) * (1 - rest) * (1 - reach);
    // A curious cat carries the neck above the withers. Fade this posture
    // for a crouch, scent work, nose contact, takeoff or a mouthful of fish.
    const ease = 1 - smoothstep(speed, 1.85, 3.91);
    const free = (1 - run) * (1 - sneak) * (1 - dip) * (1 - rest) *
      (1 - reach) * (1 - air) * (1 - Math.max(wash, m.sit ?? 0));
    const stroll = walk * free;
    // Keep an alert, standing cat's throat clear of the chest. Release
    // the extra height for contacts, props, grooming and scripted poses.
    const brace = Math.max(load, impact, .5 * sneak);
    const standing = free * (1 - activity) * (1 - brace) *
      (m.chin || m.tap || m.swat || m.shake ? 0 : 1);
    const upright = (1-sample) * (stroll * (0.63 + .37 * ease) + .61 * standing) * (tired ? .49 : 1)
      * (1 - .48 * water) * (m.carry || m.pull || m.sniff || m.chin ? 0 : 1);
    carriage = damp(carriage, upright, upright > carriage ? 9 : 17, dt);
    const grade = smoothstep(Math.abs(feetOn.slope), .11, .44);
    const stride =
      (m.carry ? 0.91 : 1) *
      (lerp(lerp(0.69, 0.789, smoothstep(speed, 1.08, 2.36)), 1.46, run) - 0.105 * sneak) *
      (profile.stride ?? 1) * (1 - grade * (.23 + .09 * run)) *
      lerp(0.54, 1, smoothstep(speed, 0.08, 1.06));
    phase = (phase + (feetOn.travel / stride) * (1 - air)) % 1;
    const beat = phase * PI * 2;
    const breathPhase = t * (profile.breath ?? 2.74) + rhythm + .17 * sin(t*.63);
    const inhale = sin(breathPhase) + .17 * sin(2*breathPhase - .62);
    const breath = .0032 * inhale * (1 - .55 * walk) + .0014 * sin(beat*2) * walk;
    muscle.value = .0041 * inhale * (1 - .67 * walk);
    // Lag velocity, not world position (teleports and chapter cuts must
    // never pull the coat away from the skin). Forward is local -Z.
    const coatRise = airborne ? ascent : 0;
    trailingSpeed = damp(trailingSpeed, speed, 9, dt);
    trailingRise = damp(trailingRise, coatRise, 12, dt);
    const flow = drift.value;
    flow.x = damp(flow.x, -.105 * turn + .029 * walk * sin(beat), 13, dt);
    flow.y = damp(flow.y, .15 * (trailingRise - coatRise) + .11 * impact
      + .036 * walk * sin(2 * beat - .4) + .012 * inhale, 19, dt);
    flow.z = damp(flow.z, .038 * speed + .065 * clamp(speed - trailingSpeed, -2, 2), 16, dt);
    const available = m.gaze == null && !sleep && !scratch && !wash && !m.carry &&
      !sample && !m.pull && !m.sniff && !m.chin && !m.shake && !m.swat && !bite &&
      !airborne && !load && speed < 1.45 && !root.userData.curlUp;
    const focus = notice(targets, dt, available);
    const fan = whiskers.value;
    fan.x = damp(fan.x,
      (m.sniff ? .9 : .63*sample + .27*drawBreath) + .22 * focus.interest + .27 * voice + .33 * sneak - .44 * water
        + .1 * sin(5.1*t+rhythm) - .42 * rest, 12, dt);
    fan.y = damp(fan.y, .003 * walk * sin(beat * 2 - .73) + .013 * flow.y
      - .004 * impact - .003 * water, 17, dt);
    fan.z = damp(fan.z, turn * .23 + look * .10 - .13 * focus.ear, 9, dt);
    const center = v(0, 0.361, 0);
    const weightShift = walk * (1 - run) * sin(beat - 0.16);
    const roll =
      0.043 * (profile.sway ?? 1) * walk * sin(beat) +
      turn * 0.05 +
      (m.lean ?? 0);
    // A brief contraction of the shoulder muscles. Never drive the
    // spine or skull with a continuous cold tremor.
    const chillPhase = (t * 1.03 + rhythm) % (2 * PI);
    const shiver = m.chilly && !sleep && chillPhase < .76
      ? .0036 * sin(chillPhase * PI / .76) ** 2 * (.66 + .34 * sin(chillPhase * 26))
        * (1 - walk) * (1 - rest) * (1 - air) : 0;
    const pitch =
      feetOn.slope +
      air * ascent * (articulated ? .335 : .42) +
      dip * 0.13 -
      impact * 0.119 - .076 * feetOn.front + .073 * feetOn.rear +
      walk * (0.024 * sin(beat + 0.6) + run * 0.079 * cos(beat)) +
      0.38 * reach;
    const tilt = rotation(pitch, 0, roll + feetOn.bank);
    const lower = 0.118 * dip + 0.082 * impact + 0.079 * sneak + (.195 - (profile.loafLift ?? 0)) * rest;
    const bounce =
      breath + walk * (0.006 * sin(beat * 2) + 0.035 * run * cos(beat + 0.3));
    const bodyPoint = (pt) => {
      const p = pt.clone().sub(center);
      p.z *= 1 + 0.045 * air - 1.6 * arch + 0.097 * run * walk * sin(beat);
      p.applyQuaternion(tilt).add(center);
      p.y += bounce - lower + 0.072 * reach - .029 * grade;
      p.y += stroll * (.036 + .005 * smoothstep(-pt.z, -.17, .26));
      const fore = smoothstep(-pt.z, -.22, .22);
      const balance = lerp(feetOn.hips, feetOn.chest, fore);
      p.x += walk * .006 * sin(beat) + .019 * balance;
      p.y -= lerp(.046 * feetOn.rear, .032 * feetOn.front, fore);
      p.z -= .019 * feetOn.front - .013 * feetOn.rear;
      return p;
    };
    const point = (name) => bodyPoint(joints[name].rest);
    const pelvis = point("Pelvis"),
      back = point("Lumbar"),
      chest = point("Thorax"),
      neck = point("Neck");
    standLift = damp(standLift, standing, 14, dt);
    const height = .025 * standLift;
    pelvis.y += height;
    back.y += height;
    chest.y += height;
    neck.y += .043 * carriage + .010 * standLift;
    neck.z += .020 * carriage - .024*sample;
    neck.y -= .079*sample;
    chest.y -= .024*sample;
    back.y += .008 * stroll;
    // Bring the haunches underneath the ribs. The upright sit raises
    // the withers, while a loaf gathers both ends beneath a rounded back.
    pelvis.y -= .231 * sitting + .025 * rest;
    pelvis.z -= .097 * sitting + .060 * rest;
    back.y -= .049 * sitting + .003 * rest;
    back.z -= .004 * sitting + .030 * rest;
    chest.y += .006 * sitting - .019 * rest;
    chest.z += .082 * sitting + .051 * rest;
    neck.y += .065 * sitting + .011 * rest;
    neck.z += .093 * sitting + .065 * rest;
    // Shift the pelvis back before propulsion and let the chest catch
    // the landing before the hind feet settle. Paw targets stay planted.
    pelvis.z += .021 * load - .013 * followThrough;
    back.y += .012 * brace - .007 * air * ascent;
    chest.z -= .014 * impact;
    pelvis.x += 0.014 * weightShift;
    pelvis.y +=
      walk * 0.008 * cos(2 * beat - 0.39) -
      0.032 * load +
      0.024 * followThrough;
    chest.y += walk * 0.01 * sin(2 * beat + 0.49) - 0.018 * impact;
    back.z += 0.012 * run * walk * cos(beat);
    chest.x -= 0.011 * walk * sin(beat);
    back.y += 0.017 * dip + 0.037 * run * walk * (0.5 - 0.5 * sin(beat)) + arch;
    // Pass weight from the planted hind leg through the flexible lumbar
    // region to the opposite shoulder. Keep the feet on the IK targets.
    const loose = walk * (1 - .78 * run) * (1 - sitting);
    spineBend = damp(spineBend, loose * (.012 * sin(beat - .94) + .019 * turn), 15, dt);
    ribLift = damp(ribLift, .009 * loose * sin(beat * 2 - .63)
      + .004 * inhale * (1 - walk) - .014 * impact, 18, dt);
    neckFollow = damp(neckFollow, .016 * walk * cos(beat * 2) + .32 * ribLift
      - .033 * impact, 21, dt);
    back.x += spineBend;
    back.y += ribLift;
    // Rib motion precedes the small drift of the neck and coat.
    const still = sitting * (1-wash);
    chest.z -= .0038 * still * inhale;
    chest.x += .004 * still * sin(.49*t+rhythm);
    neck.z -= .0025 * still * sin(breathPhase-.32);
    chest.x -= .35 * spineBend;
    chest.z += .006 * loose * sin(beat * 2 + .32);
    neck.y += neckFollow;
    neck.x -= .006 * loose * sin(beat + .45);
    // Use centred tangents at the spinal joints. A one-sided tangent
    // rotates adjacent skin rings into one another on alternate steps.
    const chord = (a,b) => b.clone().sub(a).normalize();
    const trunk = new Q().setFromUnitVectors(
      chord(joints.Pelvis.rest, joints.Thorax.rest), chord(pelvis, chest));
    const shouldersQ = new Q().setFromUnitVectors(
      chord(joints.Lumbar.rest, joints.Neck.rest), chord(back, neck));
    // Lead the loaded hip with the pelvis. Fade torsion towards the ribs
    // and keep the IK targets in the ground frame.
    if (articulated) {
      const free = loose * (1 - rest) * (1 - air);
      pelvicYaw = damp(pelvicYaw, .082 * free * sin(beat + .38), 19, dt);
      pelvicRoll = damp(pelvicRoll, .053 * free * sin(beat - .86), 16, dt);
      trunk.multiply(rotation(0,pelvicYaw,pelvicRoll));
    }
    place("Pelvis", pelvis, trunk);
    place("Lumbar", back, trunk.clone().slerp(shouldersQ,.34));
    place("Thorax", chest, shouldersQ);
    look = damp(
      look,
      m.gaze ?? (turn*.38*(1-focus.interest) + focus.head),
      (m.gaze != null || Math.abs(turn)>.05 ? 7 : focus.head ? 5.6 : 3.8) * tempo,
      dt,
    );
    const skull = point("Skull");
    skull.y += .106 * carriage;
    skull.z += .036 * carriage + .005 * standLift;
    skull.x += 0.077 * wash - .007 * loose * sin(beat - .51);
    skull.y += .29 * neckFollow;
    skull.z -= .005 * loose * sin(beat * 2 - .92);
    skull.y -= 0.081 * wash + 0.009 * stroke;
    skull.y += (m.chin ?? 0) + (m.carry ? 0.034 : 0) - bite * 0.144;
    neck.y -= bite * 0.066;
    skull.z -= (m.sniff ?? 0) + .048*sample + .009*drawBreath;
    skull.y -= .234*sample + .014*drawBreath;
    skull.y += 0.019 * impact - 0.008 * walk * sin(beat * 2 + 0.49);
    skull.z -= 0.022 * air * sin(flight * PI);
    skull.y +=
      -0.56 * bounce -
      0.023 * walk -
      0.062 * rest -
      0.032 * (tired ? 1 : 0) -
      0.046 * sneak;
    skull.z -= 0.033 * walk + (articulated ? .006 : .012) * voice;
    skull.z += .187 * sitting + .165 * rest;
    skull.y += .094 * sitting + .044 * rest;
    if (articulated) {
      // Let the head settle between the shoulders. A walking cat keeps
      // its sightline more level than a cat surveying the street.
      skull.y -= .031*stroll + .023*rest + .014*air;
      neck.y -= .013*stroll + .011*rest;
      skull.z += .019*rest;
      neck.z += .011*sitting;
      skull.y += .008*sitting;
    }
    // Folded poses shorten the neck. Aiming along that short segment
    // alone can flip the throat into the chest when the chin drops.
    const neckQ = new Q().setFromUnitVectors(
      chord(joints.Neck.rest,joints.Skull.rest), chord(neck,skull));
    if (foldedPose > .001) {
      const throat = new Q().setFromUnitVectors(
        chord(joints.Thorax.rest,joints.Skull.rest),chord(chest,skull));
      neckQ.slerp(throat,.84 * sitting);
      // Keep a continuous ruff as the head settles into the shoulders.
      neckQ.slerp(throat.multiply(rotation(-.19,0,0)),rest);
    }
    place("Neck", neck, neckQ);
    const headQ = rotation(
      (m.nod ?? 0) - .68*sample - .048*drawBreath + .75 * focus.lift + .143 * carriage - .119 * standLift -
        0.61 * wash -
        bite * 0.79 +
        (m.carry ? 0.07 : 0) +
        0.35 * pitch -
        0.178 * rest - .040 * sitting +
        (articulated ? .082 : .225) * voice -
        0.083 * walk,
      -0.27 * wash + look * (m.carry ? 0.32 : 1) + (m.shake ?? 0) * 0.31,
      (m.tilt ?? 0) - roll * 0.4 + 0.017 * sin(t * 1.3) * Math.min(1, walk + Math.abs(look)),
    );
    place("Skull", skull, headQ);
    muzzle.follow(skull, headQ);
    jaw.set(0, -0.060, -0.147).applyQuaternion(headQ).add(skull);
    biteRotation.copy(headQ);
    // Quick closing stroke, softer recovery. Preserve scripted slow blinks.
    const cycle = t * (1.76 * tempo) + 1.4 + rhythm + 0.27 * sin(0.63 * t + rhythm);
    const angle = Math.atan2(sin(cycle), cos(cycle));
    const blink = smoothstep(Math.abs(angle), 0.023,
      angle < 0 ? 0.155 : tired ? 0.49 : 0.31);
    // A returned slow blink should read as one gesture, even when
    // the periodic blink would land just as the eyes reopen.
    const deliberate = Math.max(m.blink ?? 0, stroke * .93, root.userData.eyes ?? 0);
    blinkRecovery = deliberate > .03 ? .68 : Math.max(0, blinkRecovery - dt);
    const opening = lerp(blink, 1, smoothstep(blinkRecovery, 0, .21)) *
      (1 - rest) * (1 - deliberate);
    const eyes = express(t, dt, m, daylight, activity, run, air, tired, water, voice, look, 1 - opening, focus);
    for (const hinge of hinges) {
      const open = eyes[hinge.eye].value;
      // The fitted morphs seal the two margins. Roll the folds over the
      // cornea during travel only, keeping both endpoints unchanged.
      const arc = hinge.name === "Mandible"
        ? -Math.asin(muzzle.lip.value.z / (joints.Mandible.rest.z - muzzle.lip.value.y))
        : (hinge.upper ? -.041 : .017) * 4 * open * (1-open);
      hingePoint.copy(hinge.offset).applyQuaternion(headQ).add(skull);
      hingeQ.setFromAxisAngle(lateralAxis,arc).premultiply(headQ);
      place(hinge.name,hingePoint,hingeQ);
    }
    for (const side of ["L", "R"]) {
      const sign = side === "L" ? -1 : 1;
      const ep = joints["Ear" + side].rest
        .clone()
        .sub(joints.Skull.rest)
        .applyQuaternion(headQ)
        .add(skull);
      const flick =
        Math.max(
          0,
          sin(1.95 * t + sign + rhythm + 0.35 * sin(0.86 * t + sign)),
        ) ** 32;
      place(
        "Ear" + side,
        ep,
        headQ
          .clone()
          .multiply(
            rotation(
              -.09*sample + .14*(m.listening ?? 0) -0.12 * air + .13 * focus.listen * (sign * focus.ear < 0 ? 1 : .45)
                + (articulated ? .034 * voice * (1-focus.listen) : 0),
              sign * (0.26 * flick + 0.012 * sin(1.23 * t + rhythm + .15 * sign)) +
                0.12 * look + focus.ear * (sign * focus.ear < 0 ? .52 : .13) +
                0.13 * turn,
              -sign *
                ((m.ears ?? 0) + 0.20 * flick + 0.24 * water + 0.16 * air),
            ),
          ),
      );
      for (const hind of [false, true]) {
        const toe = (hind ? "Hindpaw" : "Forepaw") + side;
        // Lateral sequence at walking speed, diagonal pairs at the trot, then
        // a staggered gathered stride. Plant speed is distance-based.
        const trot = smoothstep(speed, 1.18, 2.25);
        const offset =
          (sign === 1 ? lerp(0.5, 0.12, run) : 0) +
          (hind ? 0 : lerp(lerp(articulated ? .806 : .896, 0.5, trot), 0.56, run));
        const u = (phase + offset) % 1,
          stance = lerp(lerp(0.595, 0.498, trot), 0.32, run);
        const swing = Math.max(0, (u - stance) / (1 - stance));
        // Match velocity at toe-off and touchdown, including across phase zero.
        // Clear the ground before advancing the toes, and finish the
        // forward swing just before taking weight on the next pad.
        const sweep = u - stance * 0.5 - smoothstep(swing, .095, .894);
        const lift = swingHeight(hind, swing);
        const delta = walk * stride * sweep * (1 - .86 * feetOn.pivot);
        const paw = joints[toe].rest.clone();
        // Stagger diagonal pairs while the pelvis descends. The reverse
        // path gives a small step out before the cat straightens up.
        const leading = (sign === 1) === hind;
        const plant = smoothstep(sitting, leading ? .035 : .29, leading ? .62 : .91);
        const tuck = lerp(plant,sitting,Math.max(wash,rest,air,activity));
        paw.y += (hind ? .022 : .016)*sin(PI*plant)*(1-Math.max(wash,rest,air,activity));
        paw.z += delta + (hind ? .012 : -.022) * stroll;
        if (hind) {
          // Draw the toes under the stifle, keeping the hock behind them.
          paw.z += .024 * sign * standing * (1-sitting);
          paw.z -= .173 * tuck + .089 * rest;
          paw.x -= sign * (.019 * tuck + .028 * rest);
        } else {
          paw.z += (.103+.011*sign*(m.tailSide || 1)) * tuck + .149 * rest;
          // Bring the inner toes together, including wider individual rigs.
          paw.x = lerp(paw.x, sign * stanceWidth, tuck);
          paw.x -= sign * .026 * rest;
          paw.y += .003 * rest;
        }
        paw.y +=
          lift *
          walk *
          ((0.087 - .018*ease) * (profile.step ?? 1) + 0.065 * run - 0.027 * sneak);
        paw.x += sign * lift * 0.012 * walk;
        paw.x -= sign * (articulated ? .022 : .013) * walk * (1 - lift);
        if (articulated && !hind) {
          paw.x -= sign * (.009 * tuck + .008 * standing);
          paw.z -= .005 * tuck;
        }
        paw.z += turn * walk * lift * sign * 0.062;
        if (!hind) {
          paw.y += reach * (0.27 + 0.063 * sign * sin(16 * t));
          paw.z -= reach * 0.274;
          if (sign === 1 && wash) {
            paw.y += 0.248 * wash + 0.073 * stroke;
            paw.z -= 0.248 * wash - 0.062 * stroke;
            paw.x += 0.034 * stroke;
          }
          if (sign === -1 && m.pull) {
            const { weight, drop } = m.pull;
            paw.lerp(pullPoint(v(), drop), weight);
          }
          if (sign === 1 && m.tap) {
            paw.x += 0.08 * m.tap;
            paw.y += 0.04 * m.tap;
            paw.z -= 0.13 * m.tap;
          }
          if (sign === -1 && m.swat) {
            paw.y += m.swat * (m.table ? 0.052 : 0.371);
            paw.z -= m.swat * (m.table ? 0.229 : 0.359);
            paw.x += 0.052 * m.swat;
          }
        }
        const airMix = hind ? air * smoothstep(ago, 0.019, 0.118) : air;
        if (airMix > 0) (articulated ? leapPose : flightPose)(paw, hind, flight, sign, airMix);
        if (!airborne && feetOn.landing > 0) {
          // Touch down with the forefeet under the shoulders. Keep the
          // hocks flexed until the pelvis has caught up.
          const extend = feetOn.landing;
          paw.z = lerp(paw.z, joints[toe].rest.z + (hind ? .014 : -.043), extend);
          if (!hind) paw.y = lerp(paw.y, .03, extend);
        }
        feetOn.plant(paw, hind, sign, u, stance, swing, walk, dt,
          hind || (reach <= .01 && (sign === 1
            ? !(wash > .001 || m.tap > .001)
            : !(m.swat > .001 || m.pull?.weight > .001))));
        const upper = (hind ? "Femur" : "Humerus") + side,
          lowerKey = (hind ? "Tibia" : "Radius") + side,
          end = (hind ? "Hock" : "Carpus") + side;
        const hip = point(upper);
        if (hind) {
          hip.z -= sign * .083 * pelvicYaw;
          hip.y += sign * .083 * pelvicRoll;
          hip.y -= .203 * sitting + .033 * rest;
          hip.z -= .061 * sitting + .060 * rest;
          hip.z += .019 * load - .012 * impact;
          hip.x += sign * (.01 * brace + (articulated ? .012 * sitting : 0));
        }
        hip.z += delta * (hind ? 0.24 : 0.29);
        if (!hind) {
          hip.z -= .013 * stroll + .009 * standLift;
          hip.y -= .026 * stroll;
          hip.z += .166 * sitting + .115 * rest;
          hip.x -= sign * ((articulated ? .017 : .004) * sitting + .018 * rest);
          hip.y += .007 * rest - .006 * sitting;
        }
        hip.y += walk * lift * (hind ? 0.009 : 0.029);
        hip.y -= impact * (hind ? 0.006 : 0.023);
        hip.z += impact * (hind ? 0.021 : -0.008);
        hip.x += sign * walk * lift * 0.01;
        hip.z += air * (hind ? 0.038 : -0.058);
        let blade;
        if (!hind) {
          blade = point("Scapula" + side);
          // Scapular rotation reverses the motion of the upper arm.
          // Spread loading over the stance instead of snapping at touchdown.
          const support = walk * sin(PI * Math.min(1, u / stance));
          const recover = walk * lift;
          const loadOnLeg = support * (1 + .27 * run) + .86 * impact + .38 * brace;
          const glide = shoulders[side].value;
          const travel = -.134 * delta - .018 * air * sin(PI * flight)
            + .007 * support - .006 * recover;
          const elevation = .021 * recover + .019 * support + .015 * impact + .008 * brace + shiver;
          glide.x = damp(glide.x, travel, 32, dt);
          glide.y = damp(glide.y, elevation, 34, dt);
          glide.z = damp(glide.z, loadOnLeg + .39 * recover, 25, dt);
          // The skin follows the leading edge with a longer time constant.
          glide.w = damp(glide.w, glide.x, 11, dt);
          blade.z += glide.x + .152 * sitting + .083 * rest;
          blade.y += .008 * sitting - .039 * rest;
          blade.y += glide.y;
          blade.x += sign * (.007 * support - .009 * recover);
          if (articulated) {
            // The scapula glides over the curved rib cage, with the
            // dorsal tip trailing the weight-bearing shoulder.
            blade.x += sign * (.0052 * glide.z - .24 * Math.abs(glide.x));
            blade.z += .36 * (glide.w - glide.x);
          }
          hip.y -= .008 * support;
          hip.x += sign * .007 * brace;
        }
        // Digitigrade IK: pivot the metatarsus above the paw before solving
        // the femur/tibia or humerus/radius pair in the sagittal plane.
        const ankle = paw.clone();
        const flex =
          lerp(hind ? 0.66 - .43 * stroll * smoothstep(delta,-.022,.18) : 0.405, hind ? -0.23 : 0.15, air) +
          0.39 * (dip + impact) + .19 * (hind ? feetOn.rear : feetOn.front) +
          (hind ? .84 * sitting + .77 * rest : -.21 * sitting - 1.39 * rest) +
          0.17 * lift * walk;
        const flightFlex = hind
          ? -.98 + 1.94*smoothstep(flight,.29,.81)
          : .97 - .52*smoothstep(flight,.49,.96);
        const len = hind ? 0.13 : 0.058;
        const hingedFlex = articulated ? flex + airMix*(flightFlex - (hind ? -.23 : .15)) : flex;
        ankle.y += len * cos(hingedFlex);
        ankle.z += len * sin(hingedFlex);
        if (!articulated && air > 0) ankle.z += air * (hind ? -0.026 : 0.049);
        const axis = ankle.clone().sub(hip);
        // Solve with the two unequal lengths of this rig. Keep a small
        // bend as the leg reaches full extension to avoid a knee flip.
        const a = joints[upper].rest.distanceTo(joints[lowerKey].rest);
        const b = joints[lowerKey].rest.distanceTo(joints[end].rest);
        if (articulated) {
          // Ease into full extension without scaling either segment. The
          // wrist aligns with the load first; only a free paw can retract.
          const limit = a + b - .0015;
          const easeIn = .014;
          if (axis.length() > limit - easeIn) {
            const weight = smoothstep(axis.length(), limit - easeIn, limit + .035);
            const distal = ankle.clone().sub(paw);
            const span = distal.length();
            distal.lerp(hip.clone().sub(paw).setLength(span), weight * (hind ? .42 : .78));
            ankle.copy(paw).add(distal.setLength(span));
            axis.subVectors(ankle,hip);
            const over = axis.length() - limit + easeIn;
            if (over > 0) {
              const excess = over + easeIn * Math.expm1(-over/easeIn);
              const retract = Math.max(airMix, smoothstep(paw.y,.045,.125) * lift * walk);
              const shift = axis.clone().setLength(excess);
              const free = .56 * retract;
              paw.addScaledVector(shift,-free);
              ankle.addScaledVector(shift,-free);
              // Keep scripted interactions anchored even outside the gait.
              shift.multiplyScalar(1-free).clampLength(0,hind ? .041 : .082);
              hip.add(shift);
              if (blade) blade.addScaledVector(shift,.38);
              axis.subVectors(ankle,hip);
            }
          }
        }
        if (blade) aim("Scapula" + side, upper, blade, hip);
        const normal = v(0, -axis.z, axis.y).normalize();
        const d = clamp(axis.length(), Math.abs(a - b) + 0.002, a + b - 0.0015);
        const along = (d * d + a * a - b * b) / (2 * d);
        const bend = Math.sqrt(Math.max(0, a * a - along * along));
        // Let the stifle fold outside the ribs. Rotate the bend plane
        // around the hip-to-hock axis to preserve both segment lengths.
        if (hind && sitting > 0) normal.applyAxisAngle(axis.normalize(), sign * .17 * sitting);
        if (!hind) normal.applyAxisAngle(axis.clone().normalize(), -sign * ((articulated ? -.035 : .085)*sitting+.29*rest));
        const knee = hip
          .clone()
          .lerp(ankle, along / d)
          .addScaledVector(normal, (hind ? 1 : -1) * bend);

        if (hind) {
          // Use the solved triangle: the thigh shortens on a tucked leg
          // even when the gait clock is stopped during a jump.
          const folded = 1 - smoothstep(d / (a + b), .5, .96);
          const contact = Math.min(u / stance, 1);
          const support = walk * sin(PI * contact);
          const push = support * smoothstep(contact, .27, .81);
          const recovery = walk * lift;
          const effort = 1 + .32 * run;
          const tension = thighs[side].value;
          tension.x = damp(tension.x, .56 * brace + effort * (.68 * support + .23 * recovery)
            + .27 * folded - .16, 31, dt);
          tension.y = damp(tension.y, effort * (.87 * push + .51 * recovery)
            + .38 * brace + .34 * (folded - .6), 23, dt);
          tension.z = damp(tension.z, .78 * brace + effort * (.42 * support + .48 * push)
            - .22 * recovery + .21 * air * ascent, 19, dt);
        }
        aim(upper, lowerKey, hip, knee);
        aim(lowerKey, end, knee, ankle);
        aim(end, toe, ankle, paw);
        place(
          toe,
          paw,
          rotation(
            swingPitch(hind, swing) * walk -
              airMix * (articulated ? (hind ? 1.24 : .32) : (hind ? .61 : .39)) * sin(PI * flight) +
              0.32 * reach + (hind ? 0 : .035 * rest),
            hind ? 0 : sign * 3.08 * rest,
            0,
          ),
        );
      }
    }
    guard = damp(guard, +m.tailLift, 24, dt);
    let p = point("Tail00");
    p.add(pelvis).sub(point("Pelvis"));
    p.z -= .034 * sitting;
    p.y -= (profile.loafLift ?? 0) * rest;
    const curled = foldedPose;
    const greeting = Math.max(m.happy ?? 0, m.content ? .55 : 0);
    const relaxed = free * (.48 + .52 * ease) * (1 - water * .62);
    const tailClock = t * tailRate + rhythm;
    for (let i = 0; i < tailPitch.length; i++) {
      const u = i / (tailPitch.length - 1);
      const span = smoothstep(u, 0, .61);
      const lift = smoothstep(u, .04, .86);
      const tip = smoothstep(u, .69, 1);
      const wave = tailClock - u * 1.76;
      const rate = lerp(43, 10, u) / tailLag;
      // First leave the pelvis nearly horizontally. The base supports
      // the middle, while only the distal third curls and investigates.
      const rise = -.10 - 1.25 * lift - tailCurl * tip
        + tail * span + .075 * sin(wave) * span
        - greeting * (.10 + .19 * lift) + .18 * water;
      const balance = .065 + .16 * sin(beat - 1.9*u) - .24 * tip;
      const carriageBias = articulated ? (.18*standing + .29*stroll)*span*(1-greeting) : 0;
      const gait = lerp(rise, lerp(balance, rise, relaxed), walk) + carriageBias;
      const pitchGoal = lerp(gait + .15 * load - .21 * impact
        + .074 * tip * sin(2.16 * wave) + .065 * walk * sin(beat - 1.6*u),
        articulated ? .10 + ascent*.28 + .28*tip - .17*sin(PI*u)
          : .09 + ascent * .42 - .24 * u, air);
      // Local X deflection can change sign near the tip. From behind,
      // this retains the returning curve even at a steep elevation.
      const sway = (.09 + .28 * span) * sin(wave)
        - .27 * weightShift * cos(2.55*u)
        + .19 * tip * sin(2.37 * wave + .65)
        + (.39 - .16 * walk + .17 * greeting) * (span - 1.95 * tip)
        + .18 * sin(PI*u) * sin(tailClock + .6 - u) - .21 * tip
        + turn * (.16 + .57 * span) + .65 * (m.shake ?? 0);
      const yawGoal = sway * (.10 + .90 * smoothstep(u, 0, .38));
      const wrap = (.27*sitting+.38*rest)*(1-smoothstep(u,.08,.46));
      followTail(tailYaw,yawSpeed,i,lerp(yawGoal,
        (m.tailSide || 1) * (wrap+.78-.13*sitting + (2.19+.17*sitting)*smoothstep(u,0,.56-.042*sitting-(profile.tailTuck ?? 0)) + (1.47+.31*sitting)*smoothstep(u,.68-.031*sitting,1)),curled),rate,dt);
      const curlPitch = (.79-(profile.loafTailPitch ?? (articulated ? .001 : .035))*rest)*(1-smoothstep(u,.04,.58))-.026*tip+(articulated ? .20*rest*smoothstep(u,.93,1) : 0)+.105*sitting*lift - .56*tip*sitting;
      followTail(tailPitch,pitchSpeed,i,lerp(pitchGoal,curlPitch,curled),rate,dt);
      // Obstacles demand fast clearance. Fold back over the body with
      // a curved tip rather than aligning all fourteen joints vertically.
      const clearance = -.94 - .75 * smoothstep(u,0,.39) - .32 * tip;
      const lateral = .27 * sin(PI * 2*u) + .11 * tip * sin(wave);
      // Limit descent at the next joint without shortening the tail.
      // The thicker coat on a larger tail needs more clearance.
      const radius = (profile.tailRadius ?? 1) * (.036-.009*smoothstep(u,.45,1));
      // Keep the shaft clear of the hind paws; only the tapered end
      // can settle below the shaft as the loaf wraps around the toes.
      const shaft = .0406 * Math.min(1,profile.tailRadius ?? 1);
      const floor = articulated ? lerp(radius,shaft-.012*smoothstep(u,.93,1),rest) : radius;
      const limit = Math.asin(clamp((p.y - floor)/.049,-1,1));
      const support = articulated ? curled : sitting;
      const supported = lerp(tailPitch[i],Math.min(tailPitch[i],limit),smoothstep(support,.7,.99));
      const elevation = lerp(supported,clearance,guard);
      const azimuth = lerp(tailYaw[i],lateral,guard);
      const q = rotation(elevation,azimuth,0);
      if (curled > 0) q.slerp(rotation(elevation,azimuth,0,"YXZ"),curled*(1-guard));
      place(tailName(i), p, q);
      p = p.clone().add(v(0, 0, 0.049).applyQuaternion(q));
    }
    primeTail = false;
  }
  return { root, feet, hear: notice.hear, speak: muzzle.speak, get resting() { return rest; }, footFloor: supportFrame.floor, paint, animate, hold };
}
