import * as T from "three";

// X crosses the grain, Y follows it. Filter both the fine flyaways and
// the wider gaps between wet locks when the cat recedes from the camera.
let tile;
export function coatTexture() {
  if (tile) return tile;
  const size = 256;
  const pixels = new Uint8Array(size * size * 4);
  let seed = 174;
  function field(w, h) {
    const table = Float32Array.from({ length: w * h }, () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    });
    return (u, v) => {
      const x = w * u, y = h * v;
      const i = Math.floor(x), j = Math.floor(y);
      const a = (i + w) % w, b = (a + 1) % w;
      const c = ((j + h) % h) * w, d = (c + w) % table.length;
      const s = T.MathUtils.smoothstep(x - i, 0, 1);
      return T.MathUtils.lerp(
        T.MathUtils.lerp(table[c + a], table[c + b], s),
        T.MathUtils.lerp(table[d + a], table[d + b], s),
        T.MathUtils.smoothstep(y - j, 0, 1),
      );
    };
  }
  const bend = field(10, 4), wisps = field(173, 24);
  const locks = field(43, 7), down = field(71, 39), shade = field(12, 8);
  for (let i = 0; i < size * size; ++i) {
    const u = (i % size) / size, v = Math.floor(i / size) / size;
    const x = u + .021 * (bend(u, v) - .5);
    pixels[4*i] = 255 * wisps(x + .005 * locks(x,v), v);
    pixels[4*i+1] = 255 * locks(x, v);
    pixels[4*i+2] = 255 * down(x, v);
    pixels[4*i+3] = 255 * shade(u, v);
  }
  tile = new T.DataTexture(pixels, size, size);
  tile.wrapS = tile.wrapT = T.RepeatWrapping;
  tile.generateMipmaps = true;
  tile.minFilter = T.LinearMipmapLinearFilter;
  tile.magFilter = T.LinearFilter;
  tile.needsUpdate = true;
  return tile;
}

// Rest-space projections keep the grain attached through skinning.
// Blend samples at the boundaries so differing tangents don't stretch UVs.
export const coatGrain = `
    vec3 p = skinP;
    float side = abs(p.x);
    float face = smoothstep(.31,.44,-p.z)*smoothstep(.34,.45,p.y);
    float temple = smoothstep(.023,.092,side)*(1.-smoothstep(.504,.568,p.y));
    float vertical = max(1.-smoothstep(.145,.291,p.y),
      smoothstep(.17,.34,-p.z)*(1.-smoothstep(.36,.47,p.y)));
    float tailMask = smoothstep(.35,.43,p.z);
    float slope = mix(.62, .04, tailMask);
    vec2 flankUV = vec2(p.y + slope*p.z - .75*side,p.z - slope*p.y);
    vec4 grain = texture2D(coatMap,flankUV*3.9);
    vec4 breast = texture2D(coatMap,vec2(p.x+.79*p.z,-p.y)*5.7);
    vec4 bridge = texture2D(coatMap,vec2(p.x,p.y+.6*p.z)*8.);
    vec4 cheek = texture2D(coatMap,vec2(p.y+.32*side,p.z+side)*6.4);
    grain = mix(mix(grain,breast,vertical),mix(bridge,cheek,temple),face)*2.-1.;
    float ridges = .88*grain.g+.12*grain.b;
    float soaked = clamp(dampness*(1.+.12*grain.a-.08*ridges),0.,1.);
    float strands = 1.+.29*grain.r+.13*grain.b+.084*grain.a+(.052+.26*soaked)*ridges*(1.-.54*max(face,vertical));
    coat *= mix(vec3(1.),vec3(1.,1.10,1.19),max(0.,grain.r));
`;
