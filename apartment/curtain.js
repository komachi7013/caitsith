import * as T from "three";

// Both panels hang from one rail. A passing cat displaces the free edges,
// then the hem swings back under its own weight.
export function windowCurtain(group, linen) {
  const x = 3.16, y = 4.11, z = -4.96;
  const length = 1.54, cols = 24, rows = 16;
  const fabric = linen.clone();
  fabric.color.setHex(0xffe3ba);
  fabric.transparent = true;
  fabric.depthWrite = false;
  fabric.vertexColors = true;
  fabric.forceSinglePass = true;
  const panels = [-1,1].map(side => {
    const geo = new T.PlaneGeometry(.87,length,cols,rows);
    const tint = new T.BufferAttribute(new Float32Array(geo.attributes.position.count*4).fill(1),4);
    geo.setAttribute("color",tint);
    const sheet = new T.Mesh(geo,fabric);
    sheet.name = side < 0 ? "Curtain203Left" : "Curtain203Right";
    sheet.position.set(x,y,z);
    sheet.frustumCulled = false;
    group.add(sheet);
    return {side,pos:geo.attributes.position,geo,open:0,speed:0,sway:0,drift:0};
  });
  function reset() {
    for (const panel of panels)
      panel.open = panel.speed = panel.sway = panel.drift = 0;
  }
  function step(p, angle, t, dt) {
    const dx = p.x-x, dz = p.z-z;
    const s = Math.sin(angle), c = Math.cos(angle);
    const close = Math.abs(dx)<.85 && Math.abs(dz)<1.5 && p.y>2.35 && p.y<3.85;
    for(const panel of panels) {
      const {side,geo,pos} = panel;
      let push = 0, offset = 0;
      if (close) {
        // Project the nose, shoulders and hindquarters separately so that a
        // sideways brush lifts just the near panel.
        for (const along of [-.26,0,.31]) {
          const a = dx - s*along;
          const b = side*(dz - c*along);
          const influence = (1-T.MathUtils.smoothstep(Math.abs(a),.14,.42)) *
            (1-T.MathUtils.smoothstep(Math.abs(b-.33),.38,.72));
          push = Math.max(push, influence*T.MathUtils.clamp(b+.24,0,.68));
          offset += influence * a * .45;
        }
      }
      panel.speed += ((push-panel.open)*157-panel.speed*8.4)*dt;
      panel.open += panel.speed*dt;
      panel.drift += ((offset-panel.sway)*95-panel.drift*6)*dt;
      panel.sway += panel.drift*dt;
      const spread = Math.max(push*.88,panel.open,-.045);
      for(let col=0;col<=cols;col++) {
        const u = col/cols, edge = 1-u;
        const pleat = .032*Math.cos(10*Math.PI*u);
        let drop = 0, out = 0, across = 0;
        for(let row=0;row<=rows;row++) {
          const v = row/rows;
          if(row) {
            const bend = v*(panel.sway*.94 + .035*Math.sin(t*2.25-v*3+side+u));
            const sweep = spread*edge*1.38*v;
            const segment = length/rows;
            drop += segment*Math.cos(bend)*Math.cos(sweep);
            out += segment*Math.sin(bend);
            across += segment*Math.sin(sweep)*Math.cos(bend);
          }
          pos.setXYZ(row*(cols+1)+col,pleat+out,-drop,side*(.085+.87*u+across));
        }
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    }
  }
  function view(eye,p) {
    const crosses = (eye.x-x)*(p.x-x)<0;
    // Leave the pleats and valance opaque. Fade only the part lying on
    // the line of sight to the player, even at oblique camera angles.
    if (Math.abs(p.z-z)>9) return;
    for (const {geo,pos} of panels) {
      const tint = geo.attributes.color;
      const ratio = crosses ? (x-eye.x)/(p.x-eye.x) : 0;
      const center = eye.z + (p.z-eye.z)*ratio;
      const height = eye.y + (p.y+.32-eye.y)*ratio;
      for (let i=0;i<pos.count;i++) {
        const radius = Math.hypot(z+pos.getZ(i)-center,(y+pos.getY(i)-height)*.8);
        const alpha = crosses ? .12+.79*T.MathUtils.smoothstep(radius,.29,.72) : .91;
        tint.setW(i,alpha);
      }
      tint.needsUpdate = true;
    }
  }
  return {step,view,reset};
}
