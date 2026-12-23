import { MathUtils, Vector3, Quaternion } from "three";
const { damp, clamp } = MathUtils;

// The bind axes are in cast space. Derive the flexion axis from the
// knuckles of this hand, including the twist baked into its forearm.
export function handRig(bone, s) {
  const side = s > 0 ? "L" : "R";
  const wrist = bone("Wrist" + side);
  const digits = ["Index", "Middle", "Ring", "Pinky", "Thumb"].map((name) =>
    [1, 2, 3].map((i) => bone(name + i + side)),
  );
  const axis = digits[3][0].position.clone().sub(digits[0][0].position);
  axis.y = 0;
  axis.normalize().multiplyScalar(s);
  const palm = new Vector3(axis.z, 0, -axis.x);
  const grip = digits[1][0].position.clone().addScaledVector(palm, 0.043);
  grip.y += 0.008;
  const along = new Quaternion().setFromUnitVectors(
    new Vector3(1, 0, 0),
    axis.clone().multiplyScalar(-1),
  );
  const curl = new Float32Array(5);
  const fan = new Quaternion();
  const normal = palm.clone().multiplyScalar(s);
  const thumbAxis = new Vector3(0.54, -s * 0.74, -0.39 * s).normalize();
  function pose(dt, swing, hello, offer, grasp, raise, brush, work, rest) {
    const open = Math.max(hello, raise, offer * (1 - grasp), brush);
    const rot = wrist.rotation;
    rot.set(
      damp(
        rot.x,
        -0.068 * swing +
          0.21 * hello -
          0.24 * offer +
          0.19 * raise -
          0.13 * work,
        12,
        dt,
      ),
      damp(
        rot.y,
        s * (0.08 * swing - 0.31 * hello + 0.38 * offer + 0.18 * brush),
        10,
        dt,
      ),
      damp(
        rot.z,
        s * (0.075 + 0.19 * hello - 0.14 * offer - 0.24 * brush - 0.1 * rest),
        14,
        dt,
      ),
      "YXZ",
    );
    for (let i = 0; i < 5; i++) {
      const thumb = i === 4;
      const idle = thumb
        ? 0.09
        : 0.135 + 0.036 * i + 0.06 * rest + 0.045 * swing;
      const target =
        idle * (1 - 0.92 * open) +
        (thumb ? 0.32 : 0.61 - 0.028 * i) * grasp +
        0.28 * work +
        (i === 0 ? 0 : 0.14 * brush);
      curl[i] = damp(
        curl[i],
        clamp(target, 0, 0.92),
        (grasp ? 23 : 17) - i,
        dt,
      );
      const joints = digits[i];
      for (let j = 0; j < 3; j++) {
        const flex = thumb
          ? j === 0
            ? 0.63
            : 1
          : j === 0
            ? 0.76
            : j === 1
              ? 1
              : 0.57;
        joints[j].quaternion.setFromAxisAngle(
          thumb ? thumbAxis : axis,
          curl[i] * flex,
        );
      }
      if (!thumb) {
        // MPFB's neutral fingers already fan apart. Bring the index
        // and middle fingers back together before adding the gesture.
        const spread =
          [-0.19, -0.04, 0.032, -0.042][i] +
          (1.5 - i) *
            (0.015 * hello + 0.034 * raise + 0.012 * offer - 0.009 * grasp);
        joints[0].quaternion.premultiply(fan.setFromAxisAngle(normal, spread));
      }
    }
  }
  return { pose, wrist, grip, along };
}
