import * as T from "three";

// Lip seam in each exported mesh's bind coordinates, plus peak gape.
// The kitten's head is proportionally larger despite its smaller root.
const fit = {
  スミ: [.447, -.526, .026],
  ムギ: [.442, -.519, .028],
  ハチ: [.439, -.515, .031],
};

export function mouth(pivot, profile) {
  const [y, z, gape] = fit[profile.name] ?? [.445, -.523, .029];
  const lip = { value: new T.Vector3(y, z, 0) };
  const oral = new T.Group();
  oral.name = "OralCavity";

  oral.visible = false;
  const tongue = new T.Mesh(new T.SphereGeometry(1, 24, 12),
    new T.MeshPhongMaterial({ color:0xb85362, specular:0x45212a, shininess:24 }));
  tongue.name = "Tongue";
  const enamel = new T.MeshStandardMaterial({ color:0xbda893, roughness:.39 });
  const tooth = new T.ConeGeometry(.0033,.011,10);
  for (const side of [-1,1]) {
    const canine = new T.Mesh(tooth, enamel);
    canine.position.set(side*.015,-.003,.006);
    canine.rotation.z = Math.PI + side*.12;
    oral.add(canine);
  }
  oral.add(tongue);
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
    const attack = T.MathUtils.smoothstep(u,0,.31);
    const decay = 1 - T.MathUtils.smoothstep(u,.43,.99);
    const opening = T.MathUtils.lerp(previous,gape,attack)*decay;
    lip.value.z = opening;
    oral.visible = opening > .004;
    if (u >= 1) duration = 0;
    if (oral.visible) {
      const fraction = opening/gape;
      tongue.scale.set(.014,.006*fraction,.011);
      tongue.position.set(0,-opening*.81,.021+.005*fraction);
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
