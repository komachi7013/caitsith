import * as T from "three";
import url from "./maps/radiance.png";

// Linear square-root encoding, four GGX lobes per photographed location.
// Only the filtered atlas ships. No runtime cube capture or PMREM rebuild.
const atlas = await new T.TextureLoader().loadAsync(url);
atlas.flipY = false;
atlas.wrapS = T.RepeatWrapping;
atlas.generateMipmaps = false;
atlas.minFilter = T.LinearFilter;
export const reflectionAtlas = { value: atlas };
export const reflectionMix = { value: new T.Vector4(0, 0, 1, 0) };

export function setReflectionLight(scene) {
  const { roomLight = 0, dawn = 0, stormLight = 0, sunsetLight = 0 } = scene.userData;
  reflectionMix.value.set(roomLight, dawn, 1 - .4 * stormLight, sunsetLight);
}

export const sampleSky = `
uniform sampler2D finishAtlas;
uniform vec4 finishLight;
vec3 finishLobe(vec2 uv, float level){
  vec2 p=vec2(uv.x,(clamp(uv.y,.004,.996)+level)/12.);
  vec3 code=texture2D(finishAtlas,p).rgb;
  return 9.*code*code;
}
vec3 finishProbe(vec2 uv,float blur,float start){
  if(blur>=3.)return finishLobe(uv,start+3.);
  float lo=floor(blur);
  return mix(finishLobe(uv,start+lo),finishLobe(uv,start+lo+1.),blur-lo);
}
vec3 finishRadiance(vec3 dir,float rough){
  // Orient the meadow's bright horizon along the route towards sunrise.
  vec2 uv=vec2(atan(dir.z,dir.x+1.e-7)*.15915494+.5,asin(clamp(dir.y,-1.,1.))*.31830989+.5);
  float blur=clamp((rough-.10)/.22,0.,3.);
  vec3 sky=finishProbe(uv,blur,0.)*finishLight.z;
  sky*=mix(vec3(.90,.96,1.08),vec3(1.38,1.,.81),finishLight.w);
  if(finishLight.x>0.)sky=mix(sky,finishProbe(uv,blur,4.),finishLight.x);
  if(finishLight.y>0.)sky=mix(sky,finishProbe(uv+vec2(.35,0.),blur,8.)*vec3(1.72,1.37,1.18),finishLight.y);
  return sky;
}`;
