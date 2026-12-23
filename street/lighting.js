import { setReflectionLight } from "./radiance.js";
import { mobile } from "../touch.js";
import * as T from "three";

// Street and indoor lights share one shader to avoid recompilation at
// crossings. Skip the BRDF when a finite light has exactly zero radiance.
// Keep directional lights and all shadow/map evaluation unchanged.
function skipDarkLights() {
  const chunk = T.ShaderChunk.lights_fragment_begin;
  const from = chunk.indexOf("#if ( NUM_POINT_LIGHTS");
  const to = chunk.indexOf("#if ( NUM_SPOT_LIGHTS");
  if (from < 0 || to < from) return;
  // Without shadow samplers pointLights can be dynamically indexed. Keep
  // one lighting loop instead of compiling dozens of identical BRDFs.
  const points = chunk.slice(from,to);
  // UNROLLED_LOOP_INDEX is not defined by Three for a regular loop.
  // It is only used in the shadow section, disabled in this variant.
  const compact = points
    .replaceAll("UNROLLED_LOOP_INDEX", "0")
    .replace(/#pragma unroll_loop_(start|end)/g, "")
    .replace("getPointLightInfo( pointLight, geometryPosition, directLight );", `
      vec3 deltaPoint = pointLight.position - geometryPosition;
      if (pointLight.color == vec3(0.0) ||
          (pointLight.distance > 0.0 && dot(deltaPoint,deltaPoint) >= pointLight.distance*pointLight.distance))
        continue;
      getPointLightInfo( pointLight, geometryPosition, directLight );`);
  // The pendant in 203 casts a shadow, so preserve Three's unrolled
  // sampler indices. Skip BRDF and PCF only where attenuation is zero.
  const end = chunk.indexOf("#if ( NUM_DIR_LIGHTS", to);
  if (end < to) return;
  const spots = chunk.slice(to, end);
  const info = "getSpotLightInfo( spotLight, geometryPosition, directLight );";
  const direct = /RE_Direct\( directLight, [^;]+;/;
  const guarded = spots.includes(info) && direct.test(spots)
    ? spots.replace(info, `
      if (spotLight.color != vec3(0.0) &&
          (spotLight.distance <= 0.0 ||
           distance(spotLight.position, geometryPosition) < spotLight.distance)) {
        ${info}
        if (directLight.visible) {`)
      .replace(direct, "$&\n } }")
    : spots;
  T.ShaderChunk.lights_fragment_begin = chunk.slice(0,from)
    + "#if NUM_POINT_LIGHT_SHADOWS > 0\n" + points
    + "#else\n" + compact + "#endif\n" + guarded + chunk.slice(end);

}

// A single linear HDR pass keeps light from emissive tubes and their wet
// reflections above white until after the diffusion filter.
export function alleyCamera(renderer, senses) {
  skipDarkLights();
  if (!renderer.extensions.has("EXT_color_buffer_float"))
    return (scene, camera) => {
      const v = senses?.vision ?? 0;
      renderer.domElement.style.filter = v ? `brightness(${1+v*.85}) saturate(${1-v*.52})` : "";
      setReflectionLight(scene);
      renderer.render(scene, camera);
    };
  const hdr = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    minFilter: T.LinearMipmapLinearFilter,
    generateMipmaps: true,
    samples: mobile ? 0 : 2,
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
  });
  const dim = new T.Vector2();
  const view = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const screen = new T.Scene();
  const filter = new T.ShaderMaterial({
    defines: mobile ? {} : { EXTRA_CONTACT: 1 },
    depthTest: false,
    depthWrite: false,
    uniforms: {
      source: { value: hdr.texture },
      zBuffer: { value: hdr.depthTexture },
      lens: { value: new T.Vector3() },
      daylight: { value: 0 },
      nightSight: { value: 0 },
      pixel: { value: new T.Vector2() },
    },
    vertexShader: `varying vec2 st;
  void main(){st=uv; gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
  uniform sampler2D source;
  varying vec2 st;
  uniform vec2 pixel;
  uniform highp sampler2D zBuffer;
  uniform vec3 lens;
  uniform float daylight, nightSight;
  float rangeAt(vec2 uv){
    float d=texture(zBuffer,uv).r;
    return lens.x/(1.-d*lens.y);
  }
  // Compare opposite slopes, so an inclined but flat floor remains unshaded.
  // Ignore silhouettes and limit occluders to a cat's paw-to-chest distance.
  float valley(vec2 axis,float radius,float z,float metres){
    vec2 stepPx=round(axis*radius);
    vec2 delta=stepPx*pixel;
    vec2 slopes=z-vec2(rangeAt(st-delta),rangeAt(st+delta));
    float reach=length(stepPx)*metres;
    vec2 lengths=sqrt(slopes*slopes+reach*reach);
    float bend=dot(slopes/lengths,vec2(1.));
    return clamp(bend-.055,0.,1.)*(1.-smoothstep(.09,.39,max(lengths.x,lengths.y)));
  }
  float contact(){
    float z=rangeAt(st);
    if(z>12.)return 0.;
    float metres=z*lens.z*pixel.y;
    float r=clamp(.128/metres,3.,38.);
    float a=valley(vec2(1,0),r*.22,z,metres)+valley(vec2(0,1),r*.22,z,metres);
    a+=valley(vec2(.707,.707),r,z,metres)+valley(vec2(.707,-.707),r,z,metres);
    #ifdef EXTRA_CONTACT
      a+=valley(vec2(.88,-.48),r*.64,z,metres)+valley(vec2(.48,.88),r*.64,z,metres);
      // Extend contact into wall corners without darkening distant silhouettes.
      a+=.65*(valley(vec2(.707,.707),r*.15,z,metres)+valley(vec2(.707,-.707),r*.15,z,metres));
      a/=7.3;
    #else
      a*=.25;
    #endif
    return a*(1.-smoothstep(5.,12.,z));
  }
  vec3 haze(float level){
   vec2 radius=pixel*exp2(level)*.58;
   vec3 s=textureLod(source,st+radius,level).rgb;
   s+=textureLod(source,st-radius,level).rgb;
   radius.y*=-1.;
   s+=textureLod(source,st+radius,level).rgb;
   s+=textureLod(source,st-radius,level).rgb;
   vec3 light=max(s*.25-.135,0.);
   return light/(1.+light*.32);
  }
  void main(){
   vec3 base=textureLod(source,st,0.).rgb;
   vec3 spill=haze(2.)*.105+haze(4.)*.115+haze(5.5)*.105;
   float luma=dot(base,vec3(.2126,.7152,.0722));
   float ao=contact()*(1.-smoothstep(.29,.82,luma));
   vec3 col=max(base,vec3(0.))*(1.-.79*ao);
   // Soft shoulder keeps saturated sign colours and dawn gradients intact.
   col=col*mix(1.02,.96,daylight)+spill*mix(1.08,.84,daylight);
   // Cool indirect light in shade, retaining the hue of lamps and the sun.
   float shade=1.-smoothstep(.03,.29,luma);
   col*=mix(vec3(1.),vec3(.949,.99,1.055),shade);
   col=pow(col,vec3(1.045,1.033,1.019));
   // Adapt shadows in the existing HDR pass, preserving the colour of
   // bright lights. Compress glare instead of increasing lamp exposure.
   if(nightSight>0.){
     float value=dot(col,vec3(.213,.715,.072));
     vec3 lifted=mix(col,vec3(value)*vec3(.73,1.08,1.06),.62*shade);
     lifted*=.82+3.65/(1.+value*19.);
     col=mix(col,lifted,nightSight);
   }
   // Soft luminous rolloff. Preserve highlight hues and lettering in the
   // vending case, where separate channel clipping turned every label white.
   float peak=max(max(col.r,col.g),col.b);
   float shoulder=max(peak-.52,0.);
   float rolled=min(peak,.52)+.48*shoulder/(shoulder+.48);
   vec3 chroma=col*rolled/max(peak,.00001);
   vec3 film=min(col,.55)+.45*(1.-exp(-max(col-.55,0.)/.45));
   col=mix(film,chroma,.47*smoothstep(.52,1.7,peak));
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
   // Stable sub-code-value dither for the sky and long dark gradients.
   gl_FragColor.rgb+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;
  }`,
  });
  screen.add(new T.Mesh(new T.PlaneGeometry(2, 2), filter));
  return (scene, camera) => {
    setReflectionLight(scene);
    renderer.getDrawingBufferSize(dim);
    hdr.setSize(dim.x, dim.y);
    filter.uniforms.pixel.value.set(1 / dim.x, 1 / dim.y);
    filter.uniforms.lens.value.set(
      camera.near,
      1 - camera.near / camera.far,
      2 / camera.projectionMatrix.elements[5],
    );
    filter.uniforms.nightSight.value = senses?.vision ?? 0;
    filter.uniforms.daylight.value = scene.userData.dawn || 0;
    renderer.setRenderTarget(hdr);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(screen, view);
  };
}
