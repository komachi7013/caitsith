import { mobile } from "../touch.js";
import * as T from "three";

// A single linear HDR pass keeps light from emissive tubes and their wet
// reflections above white until after the diffusion filter.
export function alleyCamera(renderer) {
  if (!renderer.extensions.has("EXT_color_buffer_float"))
    return (scene, camera) => renderer.render(scene, camera);
  const hdr = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    minFilter: T.LinearMipmapLinearFilter,
    generateMipmaps: true,
    samples: mobile ? 0 : 2,
  });
  const dim = new T.Vector2();
  const view = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const screen = new T.Scene();
  const filter = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      source: { value: hdr.texture },
      pixel: { value: new T.Vector2() },
    },
    vertexShader: `varying vec2 st;
  void main(){st=uv; gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
  uniform sampler2D source;
  uniform vec2 pixel;
  varying vec2 st;
  vec3 haze(float level){
   vec2 radius=pixel*exp2(level)*.58;
   vec3 s=textureLod(source,st+radius,level).rgb;
   s+=textureLod(source,st-radius,level).rgb;
   radius.y*=-1.;
   s+=textureLod(source,st+radius,level).rgb;
   s+=textureLod(source,st-radius,level).rgb;
   return max(s*.25-.085,0.);
  }
  void main(){
   vec3 base=textureLod(source,st,0.).rgb;
   vec3 spill=haze(2.)*.081+haze(4.)*.145+haze(5.5)*.185;
   vec3 col=base*.92+spill;
   col=pow(col,vec3(1.055,1.036,1.016));
   col=min(col,.77)+.23*(1.-exp(-max(col-.77,0.)/.23));
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
  }`,
  });
  screen.add(new T.Mesh(new T.PlaneGeometry(2, 2), filter));
  return (scene, camera) => {
    renderer.getDrawingBufferSize(dim);
    hdr.setSize(dim.x, dim.y);
    filter.uniforms.pixel.value.set(1 / dim.x, 1 / dim.y);
    renderer.setRenderTarget(hdr);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(screen, view);
  };
}
