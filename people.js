import { handRig } from "./cast/hands.js";
import maskURL from "./cast/Masks.glb?url";
import { wearMask, maskMotion } from "./cast/masks.js";
import { mackerel, serving } from "./street/fish-run.js";
import { extension } from "./street/housing-layout.js";
import * as T from "three";
import { GLTFLoader } from "./model-loader.js";
import { portrait } from "./cast/portraits.js";
import hairURL from "./cast/Hair.glb?url";
import wardrobeURL from "./cast/Wardrobe.glb?url";
import castURL from "./cast/Neighbors.glb?url";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { mobile } from "./touch.js";
import { scene, pedestrian, solids } from "./world.js";
const { sin, cos, PI, atan2, acos, hypot } = Math;
const { smoothstep: smooth, damp, clamp } = T.MathUtils;
const turn = (a) => atan2(sin(a), cos(a));
const pulse = (t, len) => smooth(t, 0, 0.31) * (1 - smooth(t, len - 0.48, len));
const [cast, wardrobe, hair, masks] = await Promise.all(
  [castURL, wardrobeURL, hairURL, maskURL].map(
    async (url) => (await new GLTFLoader().loadAsync(url)).scene,
  ),
);
// Shape the shared rest meshes once, before SkeletonUtils clones the crowd.
// The GLB stores vertices in cast space with the three rigs offset along X.
for (const id of ["Walk", "Cook", "Home"]) {
  const source = cast.getObjectByName(id);
  source.traverse((mesh) => {
    if (
      !mesh.isSkinnedMesh ||
      !["Parka", "Selvage", "Workwear", "Ochre"].includes(mesh.material.name)
    )
      return;
    const g = mesh.geometry,
      { position: p, normal: n } = g.attributes;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) - source.position.x,
        y = p.getY(i),
        z = p.getZ(i);
      const crease = (at, width) => 1 - smooth(Math.abs(y - at), 0, width);
      const sleeve = smooth(Math.abs(x), 0.175, 0.23);
      const knee = crease(0.44, 0.136);
      const elbow = id === "Walk" ? sleeve * crease(1.13, 0.138) : 0;
      const waist = id === "Home" ? (1 - sleeve) * crease(1.04, 0.086) : 0;
      const phase = y * 121 + z * 32 + x * 43 + 1.4 * sin(y * 34 + x * 21);
      const drape = (1 - sleeve) * crease(0.95, 0.095);
      const cuff = sleeve * crease(0.829, 0.072);
      const fold =
        0.0026 * drape * sin(91 * x + 17 * z + 6 * y) +
        0.0019 * cuff * sin(y * 180 + x * 13) +
        (0.005 * knee + 0.006 * elbow + 0.003 * waist) *
          (0.54 + sin(phase) + 0.24 * sin(2 * phase));
      p.setXYZ(
        i,
        p.getX(i) + fold * n.getX(i),
        y + fold * n.getY(i),
        z + fold * n.getZ(i),
      );
    }
    g.computeVertexNormals();
  });
}
scene.add(cast);
function soleTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 80;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(40, 40, 2, 40, 40, 40);
  g.addColorStop(0, "#120c18");
  g.addColorStop(0.38, "#120c18eb");
  g.addColorStop(0.66, "#120c1855");
  g.addColorStop(1, "#120c1800");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 80, 80);
  return new T.CanvasTexture(c);
}
const footprint = soleTexture();
const footprintGeometry = new T.PlaneGeometry(0.284, 0.454).rotateX(-PI / 2);
function footShadow() {
  const mesh = new T.Mesh(
    footprintGeometry,
    new T.MeshBasicMaterial({
      map: footprint,
      transparent: true,
      depthWrite: false,
    }),
  );
  scene.add(mesh);
  return mesh;
}
// The GLB stores the limb segments in their relaxed pose, including a slight
// knee bend. Solve in pelvis space and cancel pelvis rotation at the sole.
function createLegSolver(hips, leg, knee, foot, s) {
  const ankle = leg.position.clone().add(knee.position).add(foot.position);
  const upper = knee.position.length(),
    lower = foot.position.length();
  const restUpper = knee.position.clone().normalize(),
    restLower = foot.position.clone().normalize();
  const target = new T.Vector3(),
    pole = new T.Vector3(),
    shin = new T.Vector3(),
    inverse = new T.Quaternion(),
    worldShin = new T.Quaternion();
  const stance = new T.Euler();
  return (forward, lift, roll, side, yaw) => {
    inverse.copy(hips.quaternion).invert();
    target.copy(ankle);
    target.x += side - hips.position.x;
    target.y += lift + 0.887 - hips.position.y;
    target.z += forward - hips.position.z;
    target.applyQuaternion(inverse).sub(leg.position);
    const length = clamp(target.length(), 0.12, upper + lower - 0.00001);
    target.setLength(length);
    const along =
      (length * length + upper * upper - lower * lower) / (2 * length);
    pole.set(s * 0.1, 0, 1).applyQuaternion(inverse);
    pole
      .addScaledVector(target, -pole.dot(target) / (length * length))
      .setLength(Math.sqrt(Math.max(0, upper * upper - along * along)))
      .addScaledVector(target, along / length);
    shin.copy(target).sub(pole).normalize();
    leg.quaternion.setFromUnitVectors(restUpper, pole.normalize());
    worldShin.setFromUnitVectors(restLower, shin);
    knee.quaternion.copy(leg.quaternion).invert().multiply(worldShin);
    foot.quaternion
      .setFromEuler(stance.set(roll, s * 0.073 + yaw, 0, "YXZ"))
      .premultiply(inverse)
      .premultiply(worldShin.invert());
  };
}
// Store the wrinkle field in bind space so seams move with the bones.
// The per-person uniform is shared by the upper and lower garments.
function tailor(mesh, motion, folds, origin) {
  const m = (mesh.material = mesh.material.clone());
  const shoe = ["Clogs", "Runners", "Oat"].includes(m.name);
  m.customProgramCacheKey = () => (shoe ? "sole-wear" : "fabric-ease");
  m.onBeforeCompile = (shader) => {
    shader.uniforms.folds = { value: folds };
    shader.uniforms.ease = { value: motion };
    shader.uniforms.centerX = { value: origin };
    shader.vertexShader =
      "uniform vec4 ease,folds; uniform float centerX; varying vec3 garment;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      garment=position-vec3(centerX,0.,0.);
      ${
        shoe
          ? ""
          : `
      float liftSleeve=smoothstep(.16,.235,abs(garment.x));
      float waist=1.-smoothstep(.02,.14,abs(garment.y-1.015));
      float elbow=1.-smoothstep(0.,.15,abs(garment.y-1.124));
      float chest=1.-smoothstep(0.,.17,abs(garment.y-1.306));
      float ripple=sin(98.*garment.y+29.*garment.x+13.*garment.z);
      float hem=(1.-smoothstep(.02,.135,abs(garment.y-.88)))*(1.-liftSleeve);
      float calf=(1.-smoothstep(.035,.16,abs(garment.y-.245)));
      float swing=sign(garment.x)*ease.z;
      transformed.z+=.009*swing*calf+.006*ease.w*hem;
      transformed.x+=.008*ease.z*hem;
      transformed.z-=.007*swing*liftSleeve*elbow;
      // Hold seams at the joints, bunch cloth on the closing side of
      // each elbow and behind the knee as it bends.
      vec2 bend=garment.x>0.?folds.xy:folds.zw;
      float crease=sin(172.*garment.y+34.*garment.x+3.*ripple);
      float crook=liftSleeve*elbow*smoothstep(-.025,.042,garment.z);
      float knee=(1.-smoothstep(.028,.137,abs(garment.y-.445)))
                 *(1.-smoothstep(-.06,.025,garment.z));
      transformed+=objectNormal*crease*(.0038*crook*bend.x+.0046*knee*bend.y);
      transformed+=objectNormal*(ease.x*(.002*waist+.0027*liftSleeve*elbow)*ripple+
             .0022*ease.y*chest*(1.-liftSleeve));
      `
      }
    `,
      );
    shader.fragmentShader =
      "varying vec3 garment;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
      #include <color_fragment>
      ${
        shoe
          ? `
      float rim=1.-smoothstep(.017,.033,garment.y);
      float grit=sin(garment.x*381.+sin(garment.z*263.))*sin(garment.y*291.);
      float wear=smoothstep(.069,.154,garment.z)*(.77+.23*grit);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.036,.029,.027),rim*.71);
      diffuseColor.rgb+=vec3(.026,.020,.014)*wear;
      `
          : `
      float gather=smoothstep(.19,.25,abs(garment.x))*(1.-smoothstep(.05,.17,abs(garment.y-1.11)));
      float kneeShade=1.-smoothstep(.02,.10,abs(garment.y-.438));
      diffuseColor.rgb*=1.-.078*(gather+kneeShade)*(.5+.5*cos(115.*garment.y+22.*garment.x));
      `
      }
    `,
      );
  };
}
function actor(id, x, y, z, angle, height, lane) {
  const source = cast.getObjectByName(id);
  const root = lane ? clone(source) : source;
  if (lane) {
    root.name = "MarketGuest" + lane.index;
    cast.add(root);
    root.traverse((m) => {
      if (
        !m.isMesh ||
        !["Ochre", "Parka", "Selvage", "Workwear", "Indigo"].includes(
          m.material.name,
        )
      )
        return;
      m.material = m.material.clone();
      m.material.color.set(lane.tint);
    });
  }
  root.position.set(x, y, z);
  root.scale.setScalar(height / 1.75);
  // A cloned resident can have equivalent Euler angles (π, y, π).
  // Replace the entire orientation before applying the pedestrian heading.
  root.rotation.set(0, angle, 0);
  const bone = (name) => root.getObjectByName(id + name);
  const hips = bone("Hips"),
    spine = bone("Spine"),
    head = bone("Head");
  const width = lane
    ? [1.038, 1.094, 0.944, 0.967, 1.07, 1.032][lane.index]
    : id === "Cook"
      ? 1.055
      : id === "Home"
        ? 0.965
        : 0.982;
  // The torso, sleeves, necklace and apron all follow the pelvis. Keep
  // the skull, glasses and eye separation at their authored dimensions.
  hips.scale.x = width;
  head.scale.x = 1 / width;
  const cadence = lane ? [0.91, 1.06, 1, 0.96, 0.8, 0.93][lane.index] : 1;
  const breathRate = lane ? 0.065 * lane.index : id === "Home" ? 0.21 : 0.12;
  const face = [];
  const cloth = new T.Vector4(),
    folds = new T.Vector4();
  let clothSpeed = 0,
    clothLag = 0,
    previousStride = 0;
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    if (obj.morphTargetDictionary) face.push(obj);
    obj.receiveShadow = true;
    // Rest-space envelope includes the crouch, apron, raised hands and
    // outstretched feet. Reflections also use their own frustum tests.
    if (obj.isSkinnedMesh) {
      obj.boundingSphere = new T.Sphere(
        new T.Vector3({ Home: 0, Walk: 0.84, Cook: -0.84 }[id], 0.9, 0),
        1.37,
      );
      obj.frustumCulled = true;
    }
    if (
      /^(Parka|Workwear|Ochre|Selvage|Runners|Clogs)$/.test(
        obj.material.name,
      ) ||
      (obj.material.name === "Oat" && id === "Home")
    )
      tailor(obj, cloth, folds, { Home: 0, Walk: 0.84, Cook: -0.84 }[id]);
    const mat = obj.material;
    if (/bob|short|eyebrow/.test(mat.name)) {
      mat.transparent = false;
      mat.alphaTest = 0.31;
      mat.side = T.DoubleSide;
      mat.depthWrite = true;
    }
    if (mat.name.includes("skin")) {
      mat.emissive.setHex(0x351709);
      mat.emissiveIntensity = 0.31;
    }
    if (mat.map) mat.map.anisotropy = 4;
  });
  const limbs = [-1, 1].map((s) => ({
    s,
    hand: handRig(bone, s),
    arm: bone("Arm" + s),
    elbow: bone("Elbow" + s),
    leg: bone("Leg" + s),
    knee: bone("Knee" + s),
    shadow: footShadow(),
    foot: bone("Foot" + s),
    eye: bone("Eye" + s),
  }));
  for (const limb of limbs)
    limb.solve = createLegSolver(hips, limb.leg, limb.knee, limb.foot, limb.s);
  const home = !lane && id === "Home",
    chef = id === "Cook",
    walking = lane ? !!lane.speed : id === "Walk";
  const fish = chef ? mackerel() : null;
  if (fish) {
    fish.name = "OfferedFish";
    fish.visible = false;
    scene.add(fish);
  }
  const releasePose = new T.Quaternion(),
    restingPose = new T.Quaternion();
  const castFrom = new T.Vector3(),
    landing = new T.Vector3();
  const strideLength = lane
      ? 1.19 * root.scale.y * (lane.index % 2 ? 1.025 : 0.957)
      : 1.19,
    armSwing = lane ? 0.26 + 0.04 * (lane.index % 3) : 0.32,
    speedLimit = lane?.speed || 1.096;
  let turning = 0,
    nod = 0,
    pause = 0,
    release = -1,
    turnStart = 0;
  const offset = lane ? lane.index * 1.17 : home ? 0.83 : chef ? 2.06 : 0;
  // Remember which shoulder the cat passed, even if it crosses behind us.
  let crossing = false, glanceAt = -10, shoulder = 1, generation = 0;
  let look = 0,
    tilt = 0,
    eyeYaw = 0,
    eyePitch = 0,
    armMomentum = 0,
    torsoLook = 0,
    focus = 0,
    phase = lane ? lane.index * 0.23 : 0,
    sidePhase = 0,
    sideMotion = 0,
    pace = 0,
    heading = lane && angle === PI ? -1 : 1,
    wait = 0,
    stop = 0;
  function update(p, t, dt, events, working = false, posture = null) {
    const welcome = home ? pulse(t - events.welcome, 2.15) : 0;
    const caution = home ? pulse(t - events.caution, 1.8) : 0;
    const wave = chef && !working ? pulse(t - events.wave, 1.85) : 0;
    const acknowledgement = chef ? pulse(t - events.nod, 1.25) : 0;
    const recognition = Math.max(welcome, caution, wave, acknowledgement);
    const seated = posture?.sit ?? 0,
      reach = posture?.reach ?? 0,
      gentle = Math.max(welcome, posture?.friendly ? pulse(t - events.friend, 2) : 0);
    const marketCook = chef && root.position.z > 20;
    if (marketCook)
      root.rotation.y = damp(root.rotation.y, working ? 4.02 : 1.23, 5, dt);
    else if (chef) root.rotation.y = angle;
    const grill = working ? 0.68 + 0.27 * sin(t * 7) : 0;
    const dx = p.x - root.position.x,
      dz = p.z - root.position.z;
    const d = hypot(dx, dz),
      same = home ? p.x > 2.3 && p.y > 2.4 && p.z < -3 : p.y < 1.8;
    const call = same && d < 3.6 ? pulse(t - events.voice, 1.82) : 0;
    const shock = home ? pulse(t - events.noise, 2.2) : 0;
    const claws = home ? pulse(t - events.scratch, 2.35) : 0;
    const age = t - events.food;
    const feed = chef
      ? smooth(age, 0, 0.65) * (1 - smooth(age, 1.76, 2.76))
      : 0;
    const extend = chef
      ? smooth(age, 0.28, 0.87) * (1 - smooth(age, 1.12, 1.96))
      : 0;
    const listen = t - events.voice;
    // The eyes lead, then the head and finally the greeting hand.
    nod = damp(nod, call, chef ? 5.8 : walking ? 8.7 : 7, dt);
    const greet =
      nod * smooth(listen, 0.19, 0.62) * (1 - smooth(listen, 1.05, 1.66));
    const now = t + offset;
    let stride = posture?.pace ?? 0;
    if (posture) phase = (phase + (stride * dt) / strideLength) % 1;
    if (walking) {
      const ahead = dz * heading;
      if (generation !== encounter || !same || d > 5 || wait > 0) {
        generation = encounter;
        crossing = false;
        glanceAt = -10;
      } else if (ahead > 0.12 && ahead < 1.65 && Math.abs(dx) < 1.36) {
        crossing = true;
        shoulder = Math.sign(dx * heading) || shoulder;
      } else if (crossing && ahead < -0.06) {
        crossing = false;
        if (Math.abs(dx) < 1.55) glanceAt = t;
      } else if (Math.abs(dx) > 1.8) crossing = false;
      const approach = clamp(-velocity.z * heading, 0, 4.5);
      const lead = approach * 0.23;
      // Yield before the muzzle reaches a swinging foot. Keep the visual
      // root, foot shadows and Rapier body on the same lateral trajectory.
      if (lane) {
        const gap = Math.abs(p.x - lane.center);
        const projected = p.x + velocity.x * clamp(ahead / (approach + speedLimit), 0, 0.32);
        const threat = Math.abs(projected - lane.center) < 0.94;
        // Commit to the step until the tail clears the planted foot.
        const yieldToCat = same && (threat || gap < (lane.yielding ? 1.12 : 0.72)) &&
          ahead > (lane.yielding ? -1.18 : -0.28) && ahead < 2.3 + lead;
        if (yieldToCat && !lane.yielding) {
          lane.side = lane.index === 2 ? 1 : lane.index === 3 ? 1 : -1;
          // Leave the aisle between the two eastern shoppers open.
          if (lane.index === 1 && projected < lane.center - 0.2) lane.side = 1;
        }
        lane.yielding = yieldToCat;
        const maxStep =
          lane.index === 3
            ? 0.22
            : lane.index === 1 && lane.side === 1
              ? 0.3
              : 0.56;
        const goal = lane.center + (yieldToCat ? lane.side * maxStep : 0);
        const previous = root.position.x;
        const next =
          root.position.x +
          clamp(goal - root.position.x, -dt * 0.88, dt * 0.88);
        if (
          !same ||
          Math.abs(dz) > 1.03 ||
          Math.abs(next - p.x) > Math.abs(dx) ||
          Math.abs(next - p.x) > 0.93
        )
          root.position.x = lane.x = next;
        const shift = (root.position.x - previous) * heading;
        sidePhase = (sidePhase + Math.abs(shift) / 0.48) % 1;
        sideMotion = damp(sideMotion, clamp(shift / dt, -1, 1), 18, dt);
      }
      const blocked =
        same && Math.abs(dx) < 0.87 && ahead > -0.18 && ahead < 1.46;
      stop = blocked ? stop + dt : 0;
      if (
        wait <= 0 &&
        (root.position.z * heading >
          (lane
            ? heading > 0
              ? lane.hi
              : -lane.lo
            : heading > 0
              ? 5.73
              : 5.27) ||
          stop > 2.5)
      ) {
        turnStart = root.rotation.y;
        wait = 1.23;
        stop = 0;
      }
      const slow =
        same && Math.abs(dx) < 1.18 && ahead > 0 ? smooth(ahead, 1.4 + lead * 0.36, 2.28 + lead) : 1;
      const speed =
        wait > 0 || blocked || call > 0.09
          ? 0
          : speedLimit * (0.42 + 0.58 * slow);
      pace = damp(pace, speed, blocked ? 11 : 7, dt);
      const travel =
        lane && same && Math.abs(dx) < 0.58 && ahead > 0
          ? Math.min(pace * dt, Math.max(0, ahead - 1.04))
          : pace * dt;
      root.position.z += travel * heading;
      if (lane) lane.z = root.position.z;
      else pedestrian.z = root.position.z;
      // Couple the planted foot to distance even when a cat shortens the
      // stride. Use actual displacement after the collision clamp.
      const moving = clamp(travel / Math.max(0.00001, dt * speedLimit), 0, 1);
      stride = Math.sqrt(moving);
      phase = (phase + travel / (strideLength * Math.max(0.12, stride))) % 1;
      turning = 0;
      if (wait > 0) {
        wait = Math.max(0, wait - dt);
        turning = smooth(1.23 - wait, 0.23, 1.18);
        root.rotation.y = turnStart + PI * turning;
        if (!wait) {
          heading *= -1;
          root.rotation.y = heading === 1 ? 0 : PI;
          phase = 0;
        }
      }
      pause = damp(pause, blocked || call > 0.09 ? 1 : 0, 5, dt);
    }
    const toCat = turn(atan2(dx, dz) - root.rotation.y);
    const notice = same
      ? (1 - smooth(d, 1.6, 4.1)) * (1 - smooth(Math.abs(toCat), 1.86, 2.87))
      : 0;
    const lookBack = walking && same && !wait && t >= glanceAt
      ? (1 - smooth(t - glanceAt, 0.42 * cadence, 1.25 * cadence)) *
        (1 - smooth(d, 3.1, 5)) * (1 - smooth(dz * heading, 0, 0.48))
      : 0;
    focus = damp(focus, Math.max(notice, lookBack, call, feed, shock, claws, recognition), 6, dt);
    const yaw = (lookBack > 0 ? shoulder * Math.min(Math.abs(toCat), 1.36 + 0.53 * lookBack)
      : clamp(toCat, -1.36, 1.36)) * focus;
    const pitch =
      clamp(
        atan2(
          root.position.y + 1.56 * root.scale.y - p.y - 0.32 - feed * 0.35,
          Math.max(0.3, d),
        ),
        -0.45,
        1.1,
      ) * focus;
    // Fixate first. The neck and shoulders follow more slowly and
    // progressively take over the rotation from the eyes.
    eyeYaw = damp(eyeYaw, yaw, 29 * cadence, dt);
    eyePitch = damp(eyePitch, pitch, 24 * cadence, dt);
    look = damp(look, eyeYaw, 5.9, dt);
    tilt = damp(tilt, eyePitch, 5.5, dt);
    torsoLook = damp(torsoLook, look, 3.8 + cadence, dt);
    const beat = phase * 2 * PI;
    const breath = sin(now * (1.52 + breathRate) + 0.12 * sin(now * 0.67));
    armMomentum = damp(armMomentum, stride * cos(beat), 16 * cadence, dt);
    const braking = clamp(
      (previousStride - stride) / Math.max(dt, 0.001),
      -3,
      3,
    );
    previousStride = stride;
    const drive =
      stride * sin(beat) + 0.74 * sideMotion + 0.31 * sin(PI * turning);
    // A damped fabric response, with residual movement after a stop.
    for (let left = Math.min(0.08, dt); left > 0; left -= 0.008) {
      const h = Math.min(left, 0.008);
      clothSpeed +=
        h * ((drive - clothLag) * (chef ? 118 : 158) - 13 * clothSpeed);
      clothLag += h * clothSpeed;
    }
    cloth.set(
      damp(cloth.x, stride * cos(beat - 0.45) + 0.34 * nod, 9, dt),
      breath,
      clothLag,
      damp(cloth.w, 0.4 * braking + 0.56 * extend + 0.48 * shock, 7, dt),
    );
    // A short, staggered reach toward the collar during unoccupied idle time.
    const adjust =
      walking || chef || seated || working || posture?.pace || reach
        ? 0
        : pulse(((now + offset * 2) % 13.4) - 6.5, 1.48) *
          (1 - focus) *
          (1 - greet) *
          (1 - shock) *
          (1 - claws);
    const weightShift = 0.013 * breath * (1 - stride) * (1 - seated);
    const shift = sin(beat - 0.25) * stride;
    const support = sin(beat - 0.12) * stride * cadence;
    const transfer =
      0.013 * Math.sin(beat - 0.34) * stride + 0.017 * sideMotion;
    const brace = sin(PI * turning);
    const settle =
      (1 - stride) * 0.013 * sin(now * 1.22) * (1 - seated) * (1 - feed);
    const lean =
      0.19 * seated +
      0.24 * reach +
      0.21 * gentle - 0.108 * caution + 0.072 * wave +
      0.105 * focus +
      0.117 * pause +
      (chef ? 0.085 : 0) * greet +
      0.56 * feed +
      0.119 * claws -
      0.143 * shock +
      0.064 * stride +
      0.032 * stride * (1 - cadence);
    const squat =
      0.011 +
      0.299 * seated +
      0.08 * gentle +
      0.306 * feed +
      (chef ? 0.078 : 0.036) * nod +
      0.036 * claws +
      0.008 * sin(now * 2.2) +
      stride * (0.039 + 0.029 * cos(2 * beat - 0.51)) +
      0.017 * brace +
      0.024 * pause;
    hips.position.set(
      -0.038 * support -
        transfer +
        settle +
        0.009 * sin(now * 1.42) +
        0.029 * feed -
        0.021 * pause,
      0.887 - squat,
      -0.199 * feed - 0.029 * pause,
    );
    hips.rotation.set(
      0,
      0.102 * cadence * stride * cos(beat - 0.24),
      0.046 * shift - 0.84 * settle + 0.024 * sideMotion,
    );
    spine.rotation.set(
      lean + 0.012 * breath + 0.034 * adjust,
      (0.32 + 0.27 * feed) * torsoLook -
        0.168 * stride * cos(beat - 0.37) +
        0.19 * sin(PI * turning),
      -0.066 * shift +
        weightShift +
        0.031 * sideMotion +
        1.34 * settle +
        0.044 * nod -
        0.066 * extend,
      "YXZ",
    );
    head.rotation.set(
      clamp(
        0.84 * tilt -
          lean +
          0.021 * sin(now * 2.6) + 0.14 * acknowledgement +
          0.058 * nod * sin(7 * listen) +
          0.095 * greet +
          0.058 * extend,
        -0.31,
        0.58,
      ),
      (0.57 - 0.26 * feed) * look +
        0.26 * sin(PI * turning) +
        0.058 * sin(now * 1.08) + 0.19 * caution * sin(8 * (t - events.caution)) +
        0.079 * stride * cos(beat),
      (walking ? -0.17 : chef ? 0.08 : 0.14) * nod -
        0.075 * shock +
        0.026 * cos(now * 1.7),
      "YXZ",
    );
    // Each neighbour has a different response to a call. Keep the same
    // interaction window and movement bounds as the original simulation.
    const warmth = lane
      ? [0.91, 0.32, 0.76, 0.62, 0.45, 0.85][lane.index]
      : home
        ? 0.94
        : chef
          ? 0.68
          : 0.54;
    const sway = root.userData.sway;
    if (sway) {
      const long = ["Resident", "Lob", "Pony"].includes(root.userData.portrait);
      const motion =
        (long ? 1 : 0.32) *
        (0.012 * stride * sin(beat - 0.65) +
          0.015 * (yaw - look) +
          0.005 * greet * sin(7 * listen));
      sway.value.x = damp(sway.value.x, motion, 14, dt);
      sway.value.y = damp(sway.value.y, sway.value.x, long ? 6 : 12, dt);
    }
    const glance = maskMotion(head, dt, now, beat, stride, focus);
    const eyes = {
      Blink: Math.max(
        Math.exp(-1 * (((now % (3.05 + warmth * 1.15)) - 1.21) / 0.053) ** 2),
        0.95 * gentle * Math.exp(-(((t - events.friend - 0.45) / 0.12) ** 2)),
        0.88 * call * Math.exp(-(((listen - 0.29) / 0.069) ** 2)),
      ),
      Smile: clamp(
        0.025 +
          0.09 * warmth +
          (0.06 + 0.24 * warmth) * focus +
          0.27 * gentle +
          0.32 * feed +
          (0.21 + 0.27 * warmth) * call -
          0.64 * shock -
          0.43 * claws,
        0,
        0.62,
      ),
      Brow:
        0.08 +
        0.08 * warmth +
        (0.61 - 0.31 * warmth) * nod -
        0.17 * greet +
        0.71 * shock +
        0.52 * claws,
      Speak:
        (0.22 * feed + 0.32 * shock + 0.12 * call) * (0.6 + 0.4 * sin(t * 21)),
    };
    // The startle leads the concerned brow. Let eyelids close without
    // adding a second corrective on top of the full blink.
    const startle = shock * (1 - smooth(t - events.noise, 0.48, 1.04));
    const open = 1 - eyes.Blink;
    eyes.WideEyes = open * (0.31 * startle + 0.14 * call * (1 - nod));
    eyes.Concern = clamp(
      0.52 * claws + 0.59 * (shock - startle) + 0.16 * focus * (1 - warmth),
      0,
      0.78,
    );
    eyes.Brow = clamp(eyes.Brow * (1 - 0.74 * eyes.Concern), 0, 0.95);
    eyes.SoftEyes =
      open * (1 - startle) * (0.36 * eyes.Smile + 0.13 * greet + 0.09 * gentle);
    eyes.Press =
      (1 - eyes.Speak) *
      (0.32 * claws + 0.23 * (shock - startle) + 0.08 * pause);
    for (const m of face)
      for (const [name, index] of Object.entries(m.morphTargetDictionary))
        m.morphTargetInfluences[index] = eyes[name] || 0;
    for (const { s, solve, foot, arm, elbow, hand, eye, shadow } of limbs) {
      eye.rotation.set(
        (glance == null ? 0 : 0.046 * focus + 0.22 * glance) +
          clamp(eyePitch - head.rotation.x - spine.rotation.x, -0.19, 0.29) *
            focus,
        (glance ?? 0) +
          clamp(
            eyeYaw - head.rotation.y - spine.rotation.y - hips.rotation.y,
            -0.32,
            0.32,
          ) *
            focus -
          s * 0.018 * focus,
        0,
        "YXZ",
      );
      // Each shoe stays on the ground for 59% of a cycle. Forward travel
      // follows actual distance, so the two sides keep time during braking.
      const cycle = (phase + (s === 1 ? 0.5 : 0)) % 1;
      const swing = clamp((cycle - 0.59) / 0.41, 0, 1);
      const step = strideLength / root.scale.y;
      // During stance the heel rolls onto the sole and the toe
      // pushes off. Move the ankle around the fixed contact point.
      const forward =
        0.39 * seated + step * (0.295 - cycle + smooth(swing, 0, 1)) * stride;
      const turnStep = sin(PI * clamp(turning * 2 - (s === 1 ? 0 : 1), 0, 1));
      const roll =
        stride *
        (0.39 * sin(PI * swing * 2) * sin(PI * swing) +
          0.24 * smooth(cycle, 0.448, 0.59) * (1 - smooth(cycle, 0.59, 0.73)) -
          0.115 * (1 - smooth(cycle, 0, 0.094)) -
          0.115 * smooth(cycle, 0.926, 1));
      const sideStep = sidePhase + (s > 0 ? 0.5 : 0);
      const lift =
        Math.max(0, sin(2 * PI * sideStep)) * 0.065 * Math.abs(sideMotion) +
        stride * 0.081 * cadence * sin(PI * swing) ** 1.65 +
        0.053 * turnStep +
        Math.max(0.159 * sin(roll), -0.063 * sin(roll)) -
        0.088 * (1 - cos(roll));
      solve(
        forward +
          0.088 * sin(roll) +
          (roll > 0 ? 0.159 : -0.063) * (1 - cos(roll)),
        lift,
        roll,
        s * (0.018 * feed - 0.036 * stride + 0.018 * stride * sin(PI * swing)) -
          0.068 * sideMotion * cos(2 * PI * sideStep),
        0.45 * turnStep,
      );
      const offer = s === -1 ? extend + reach : 0;
      const hello = Math.max(
        (walking && s === 1 ? 0.82 : chef && s === -1 ? 0.52 : 0) * greet,
        s === 1 ? .73 * wave + .38 * welcome : 0,
      ) * (1 - feed);
      const brush = s === 1 ? adjust : 0;
      const recoil = shock * (1 - 0.61 * smooth(t - events.noise, 0.39, 1.55));
      const raise = s === 1 ? Math.max(.7 * caution, recoil + 0.58 * claws) : 0.33 * recoil;
      arm.rotation.set(
        (home ? 0.025 * s : 0.084) -
          0.59 * brush -
          0.14 * adjust -
          0.37 * seated -
          armSwing * s * (armMomentum + stride * 0.085 * cos(beat * 2 - 0.15)) -
          0.36 * hello -
          0.71 * offer -
          (s === 1 ? grill : 0) -
          0.23 * feed -
          0.51 * raise +
          0.028 * sin(now * 2.6 + s) -
          lean * 0.5,
        0.14 * stride * cos(beat - 0.66) - 0.64 * brush,
        s *
          ((home ? 0.033 : 0.064) +
            0.036 * feed +
            0.085 * hello +
            0.19 * raise +
            0.037 * call),
      );
      elbow.rotation.set(
        -0.146 -
          (0.156 + 0.108 * s * cos(beat + 0.19)) * stride -
          1.41 * brush -
          0.43 * adjust -
          0.52 * seated -
          0.26 * offer -
          grill * 0.78 -
          0.91 * hello -
          0.44 * feed * (1 - extend) -
          1.07 * raise -
          0.25 * nod -
          0.06 * sin(now * 1.63 + s),
        s * (0.12 + hello * 0.19 * sin(9.1 * listen) + 0.55 * offer),
        -s *
          (0.54 * brush + 0.044 + 0.23 * raise + 0.15 * hello + 0.29 * offer),
      );
      const index = s > 0 ? 0 : 2;
      folds.setComponent(
        index,
        damp(
          folds.getComponent(index),
          clamp(-elbow.rotation.x, 0, 1.3),
          13,
          dt,
        ),
      );
      folds.setComponent(
        index + 1,
        damp(
          folds.getComponent(index + 1),
          clamp(
            1.6 * sin(PI * swing) * stride + 0.42 * seated + 0.56 * feed,
            0,
            1,
          ),
          15,
          dt,
        ),
      );
      const grip =
        chef && s === -1
          ? smooth(age, 0, 0.17) * (1 - smooth(age, 0.81, 0.96))
          : 0;
      hand.pose(
        dt,
        s * stride * cos(beat - 0.65),
        hello,
        offer,
        grip,
        raise,
        brush,
        s === 1 ? grill : 0,
        seated,
      );
      shadow.position.set(0, 0, 0.053);
      foot.localToWorld(shadow.position);
      const clearance = Math.max(0, lift - 0.1 * Math.abs(roll));
      shadow.material.opacity = 0.87 * Math.exp(-clearance * 14);
      shadow.scale.set(
        root.scale.y * (1 + 2 * clearance),
        1,
        root.scale.y * (1 - 0.37 * Math.abs(roll)),
      );
      shadow.position.y = y + 0.006;
      shadow.rotation.y = root.rotation.y + s * 0.073 + 0.45 * turnStep;
      if (fish && s === -1) {
        fish.visible = age > 0 && age < (marketCook ? 1.33 : 1.97);
        if (fish.visible) {
          if (age < 0.94 || release !== events.food) {
            release = events.food;
            hand.wrist.localToWorld(castFrom.copy(hand.grip));
            hand.wrist.getWorldQuaternion(releasePose).multiply(hand.along);
            restingPose.setFromEuler(new T.Euler(0, marketCook ? (foodTarget ? 0 : 0.31) : root.rotation.y, 0));
            if (marketCook) landing.copy(foodTarget ?? serving);
            else landing.set(p.x, p.y + 0.042, p.z);
          }
          const u = clamp((age - 0.94) / 0.39, 0, 1);
          fish.position.copy(castFrom).lerp(landing, u);
          fish.position.y += 0.49 * u * (1 - u);
          fish.quaternion.copy(releasePose).slerp(restingPose, smooth(u, 0, 1));
          fish.scale.setScalar(
            smooth(age, 0, 0.19) *
              (marketCook ? 1 : 1 - smooth(age, 1.55, 1.97)),
          );
          if (!marketCook && u === 1) fish.position.y -= .039 * (1 - fish.scale.x);
        }
      }
    }
  }
  return {
    root,
    face,
    update,
    show(visible) {
      root.visible = visible;
      for (const l of limbs) l.shadow.visible = visible;
    },
  };
}
const chef = actor("Cook", -2, 0, -2.17, 0.85, 1.71);
const home = actor("Home", 6.98, 2.5, -3.92, -1.94, 1.64);
const walker = actor("Walk", pedestrian.x, 0, pedestrian.z, 0, 1.78);
export const cook = chef.root,
  resident = home.root,
  passerby = walker.root;
const events = { wave: -10, nod: -10, caution: -10, welcome: -10, friend: -10, voice: -10, food: -10, scratch: -10, noise: -10 };
let foodTarget = null, encounter = 0;
const velocity = new T.Vector3(), lastCat = new T.Vector3();
export function react(name, t, target = null) {
  if (name === "food") foodTarget = target;
  events[name] = t;
}
export function resetReactions() {
  encounter++;
  foodTarget = null;
  velocity.set(0, 0, 0);
  lastCat.set(0, 0, Infinity);
  for (const k in events) events[k] = -10;
}
// Separate pavement lanes keep shoppers clear of the counter and cat perches.
const guests = [
  ["Home", -2.57, 17.1, 13, 21.65, 0.91, 1.62, 0xb04a31],
  ["Walk", 1.78, 22, 15, 25.7, 1.23, 1.81, 0x407e92],
  ["Walk", -1.43, 24.8, 21.9, 30.62, 1.12, 1.72, 0xa48457],
  ["Home", 2.92, 29, 17.6, 30.85, 1.01, 1.56, 0x7a4873],
  ["Walk", -3.35, 29, 0, 0, 0, 1.76, 0x363849],
  ["Home", 3.33, 18.21, 0, 0, 0, 1.66, 0x366858],
]
  .slice(0, mobile ? 4 : 6)
  .map(([id, x, z, lo, hi, speed, height, tint], index) => {
    z += extension;
    lo += extension;
    hi += extension;
    const lane = {
      x,
      z,
      y: height / 2,
      w: 0.46,
      d: 0.57,
      h: height,
      top: height,
      lo,
      hi,
      speed,
      tint,
      index,
      center: x,
      shopper: true,
      dynamic: true,
      cameraPass: true,
    };
    solids.push(lane);
    return {
      lane,
      person: actor(
        id,
        x,
        0,
        z,
        speed ? (index % 2 ? PI : 0) : Math.sign(x) * 1.39,
        height,
        lane,
      ),
    };
  });
// Dress only after cloning the base rigs. All pieces share spine-local
// coordinates, but the shoppers have different clothes and colourways.
function dress(root, id, tint) {
  const spine = root.getObjectByName(id + "Spine");
  for (const piece of wardrobe.children) {
    if (!piece.name.startsWith(id + "_")) continue;
    const item = piece.clone();
    if (tint && ["Wool", "Rib"].includes(item.material.name)) {
      item.material = item.material.clone();
      item.material.color.set(tint);
    }
    if (["Wool", "Rib"].includes(item.material.name)) {
      const mat = (item.material = item.material.clone());
      mat.side = T.DoubleSide;
      mat.customProgramCacheKey = () => "knit-" + mat.name;
      mat.onBeforeCompile = (shader) => {
        shader.vertexShader =
          "varying vec2 stitch;\n" +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\n stitch=uv;",
          );
        shader.fragmentShader =
          "varying vec2 stitch;\n" +
          shader.fragmentShader.replace(
            "#include <color_fragment>",
            `
            #include <color_fragment>
            vec2 loopPos=stitch*${mat.name === "Wool" ? "vec2(140.,32.)" : "vec2(64.,18.)"};
            float weave=abs(fract(loopPos.x)-.5);
            float loops=cos(6.283*(loopPos.y+weave*.88));
            float yarn=(.15*loops-.21*pow(weave*2.,4.));
            diffuseColor.rgb*=1.+yarn*(1.-smoothstep(.18,.68,length(fwidth(loopPos))));
          `,
          );
      };
    }
    item.receiveShadow = true;
    spine.add(item);
  }
}
for (const person of [chef, home, walker])
  person.face.push(portrait(person.root, hair));
for (const { person, lane } of guests)
  person.face.push(portrait(person.root, hair, lane.index));
for (const root of [
  resident,
  cook,
  passerby,
  ...guests.map(({ person }) => person.root),
]) {
  wearMask(
    root.getObjectByName("CookHead") ??
      root.getObjectByName("HomeHead") ??
      root.getObjectByName("WalkHead"),
    root.userData.portrait,
    masks,
  );
}
dress(cook, "Cook");
dress(resident, "Home");
dress(passerby, "Walk");
for (const { person, lane } of guests) {
  if (lane.index === 1) dress(person.root, "Walk", 0x243352);
  if (lane.index === 0 || lane.index === 5)
    dress(person.root, "Home", lane.index === 0 ? 0x942e28 : 0x2d5951);
  if (lane.index === 3) dress(person.root, "Home", 0x793564);
}
export function animatePeople(
  p,
  t,
  dt,
  market = false,
  working = false,
  posture = null,
) {
  if (dt > 0 && lastCat.distanceToSquared(p) < (6 * dt) ** 2) {
    velocity.x = damp(velocity.x, (p.x - lastCat.x) / dt, 14, dt);
    velocity.z = damp(velocity.z, (p.z - lastCat.z) / dt, 14, dt);
  } else velocity.set(0, 0, 0);
  lastCat.copy(p);
  for (const { lane, person } of guests) {
    const visible =
      market && p.z > 2 && Math.abs(p.z - lane.z) < (mobile ? 14 : 23);
    lane.active = visible;
    person.show(visible);
    if (visible) person.update(p, t, dt, events);
  }
  // Room 203 is behind the residential block from the market entrance.
  // Keep its simulation running and restore the resident before the turn.
  home.show(!market || p.z < 32);
  for (const item of [chef, home, walker])
    item.update(
      p,
      t,
      dt,
      events,
      item === chef && working,
      item === home ? posture : null,
    );
}

// In the close chase view a single pair of trousers can cover the entire
// player. Only cull the intervening actor, keeping their solid active.
export function clearSight(camera, p) {
  const dx = camera.x - p.x,
    dz = camera.z - p.z;
  const length = dx * dx + dz * dz;
  for (const { lane, person } of guests) {
    if (!lane.active) continue;
    const u =
      length > 0.01 ? ((lane.x - p.x) * dx + (lane.z - p.z) * dz) / length : 0;
    const blocks =
      u > 0 &&
      u < 1.16 &&
      p.y + 0.32 + (camera.y - p.y - 0.32) * u < lane.h &&
      Math.hypot(lane.x - p.x - dx * u, lane.z - p.z - dz * u) <
        0.29 + 0.16 * u;
    person.show(!blocks);
  }
}
