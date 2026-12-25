// Joint offsets in the cat's root frame. Sample the swing separately from
// stance, which remains distance driven to keep paws planted.
const fore = [0, 0.19, 0.62, 0.96, 1, 0.77, 0.43, 0.12, 0];
const hind = [0, 0.13, 0.44, 0.78, 1, 0.91, 0.53, 0.16, 0];
const carpus = [0, -0.36, -0.64, -0.73, -0.46, -0.16, 0.11, 0.08, 0];
const hock = [0, -0.23, -0.49, -0.48, -0.32, -0.18, -0.07, 0.025, 0];
// Push-off, extension, gathering at the apex, reach, first contact.
const frontZ = [
  -0.29, -0.459, -0.558, -0.531, -0.416, -0.439, -0.51, -0.496, -0.376,
];
const frontY = [0.055, 0.191, 0.248, 0.242, 0.205, 0.157, 0.094, 0.047, 0.03];
const rearZ = [0.24, 0.475, 0.596, 0.567, 0.422, 0.286, 0.203, 0.194, 0.211];
const rearY = [0.03, 0.024, 0.045, 0.101, 0.177, 0.207, 0.165, 0.129, 0.093];
const spine = [0, -0.014, -0.016, -0.005, 0.022, 0.038, 0.034, 0.017, 0.004];
function sample(keys, t) {
  const x = Math.min(1, Math.max(0, t)) * (keys.length - 1);
  const i = Math.min(keys.length - 2, Math.floor(x)),
    u = x - i;
  const a = keys[Math.max(0, i - 1)],
    b = keys[i],
    c = keys[i + 1],
    d = keys[Math.min(keys.length - 1, i + 2)];
  return (
    b +
    0.5 *
      u *
      (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)))
  );
}
export function swingHeight(back, t) {
  return sample(back ? hind : fore, t);
}
export function swingPitch(back, t) {
  return sample(back ? hock : carpus, t);
}
export function spineArc(t) {
  return sample(spine, t);
}
export function flightPose(paw, back, t, sign, blend) {
  const u = t + sign * 0.026 * Math.sin(t * Math.PI);
  const z = sample(back ? rearZ : frontZ, u);
  const y = sample(back ? rearY : frontY, u);
  paw.z += (z - paw.z) * blend;
  paw.y += (y - paw.y) * blend;
  paw.x -= sign * blend * 0.023 * Math.sin(t * Math.PI);
}

// The natural leap carries the tarsi behind the pelvis before drawing the
// feet under the ribs. Keep the two ends of the stride out of phase.
const foreReach = [-.29,-.439,-.535,-.535,-.476,-.502,-.548,-.51,-.376];
const foreLift = [.055,.197,.267,.242,.202,.15,.094,.051,.03];
const hindReach = [.24,.485,.638,.611,.531,.401,.295,.242,.211];
const hindLift = [.03,.024,.055,.104,.153,.175,.161,.124,.093];

export function leapPose(paw, back, t, sign, blend) {
  const wave = Math.sin(t * Math.PI);
  const u = t + sign * (back ? -.019 : .03) * wave;
  paw.z += (sample(back ? hindReach : foreReach,u)-paw.z)*blend;
  paw.y += (sample(back ? hindLift : foreLift,u)-paw.y)*blend;
  paw.x -= sign * blend * (back ? .009 : .014) * wave;
}
