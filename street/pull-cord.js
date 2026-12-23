import * as T from "three";

// Both end points are in the parent's coordinates. Only the line pays out;
// neither the eyelet nor the cast metal grip stretches when the cat pulls.
export function pullCord(
  parent,
  name,
  anchor,
  material,
  trim,
  radius,
  thickness,
  lineRadius,
) {
  const line = new T.Mesh(
    new T.CylinderGeometry(lineRadius, lineRadius, 1, 12),
    material,
  );
  const grip = new T.Mesh(
    new T.TorusGeometry(radius, thickness, 12, 40),
    material,
  );
  const ferrule = new T.Mesh(
    new T.CylinderGeometry(
      lineRadius * 1.6,
      lineRadius * 1.9,
      lineRadius * 5,
      12,
    ),
    trim,
  );
  // Two spiral tracers lie within the original cord radius. The jacket
  // inherits the changing length while the crimp remains a rigid fitting.
  const jacket = material.clone();
  jacket.color.multiplyScalar(0.48);
  const turns = name === "Reel" ? 7 : 34;
  const spiral = new T.CatmullRomCurve3(
    Array.from({ length: turns * 8 + 1 }, (_, i) => {
      const a = (i * Math.PI) / 4;
      return new T.Vector3(
        lineRadius * 0.926 * Math.cos(a),
        i / (turns * 8) - 0.5,
        lineRadius * 0.926 * Math.sin(a),
      );
    }),
  );
  const strand = new T.Mesh(
    new T.TubeGeometry(spiral, turns * 10, lineRadius * 0.126, 4, false),
    jacket,
  );
  line.add(strand);
  const twin = strand.clone();
  twin.rotation.y = Math.PI;
  line.add(twin);
  for (const sign of [-1, 1]) {
    const crimp = new T.Mesh(
      new T.TorusGeometry(
        lineRadius * (1.8 - sign * 0.1),
        lineRadius * 0.14,
        6,
        16,
      ),
      jacket,
    );
    crimp.rotation.x = Math.PI / 2;
    crimp.position.y = sign * lineRadius * 1.63;
    ferrule.add(crimp);
  }
  const eyelet = new T.Mesh(
    new T.TorusGeometry(thickness * 1.2, lineRadius * 0.49, 8, 24),
    trim,
  );
  eyelet.rotation.y = Math.PI / 2;
  eyelet.position.y = radius + 0.21 * thickness;
  grip.add(eyelet);
  line.name = name + "Line";
  grip.name = name + "Grip";
  ferrule.name = name + "Sleeve";
  parent.add(line, grip, ferrule);
  const end = new T.Vector3(),
    axis = new T.Vector3(),
    up = new T.Vector3(0, 1, 0);
  return (x, y, z) => {
    grip.position.set(x, y, z);
    end.set(x, y + radius, z);
    axis.subVectors(anchor, end);
    line.scale.y = axis.length();
    line.position.lerpVectors(end, anchor, 0.5);
    line.quaternion.setFromUnitVectors(up, axis.normalize());
    ferrule.position.copy(end).addScaledVector(axis, 2.5 * lineRadius);
    ferrule.quaternion.copy(line.quaternion);
  };
}

// The same contact point drives both the grip and the front paw.
export function pullPoint(target, drop) {
  return target.set(-0.192, 0.424 - 0.191 * drop, -0.56 + 0.048 * drop);
}
