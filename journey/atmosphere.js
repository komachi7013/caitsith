import { alleyLength } from "../street/housing-layout.js";
import * as T from "three";
const smooth = T.MathUtils.smoothstep;
const lerp = T.MathUtils.lerp;
const color = new T.Color(),
  offset = new T.Vector3();
function dome(scene) {
  const sky = new T.Mesh(
    new T.SphereGeometry(83, 44, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        dawn: { value: 0 },
        sunset: { value: 0 },
        storm: { value: 0 },
        hours: { value: 18 },
        elapsed: { value: 0 },
      },
      vertexShader:
        "varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 ray;uniform float dawn,sunset,storm,hours,elapsed;
 float hash(vec2 v){return fract(sin(dot(v,vec2(18.71,95.3)))*43254.04);}
 float noise(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);}
 void main(){
 vec3 r=normalize(ray);float h=max(0.,r.y);
 vec3 horizon=mix(vec3(.052,.056,.14),vec3(1.12,.49,.231),dawn);
 vec3 zenith=mix(vec3(.004,.009,.035),vec3(.097,.31,.56),dawn);
 vec3 sky=mix(horizon,zenith,smoothstep(.0,.53,h));
 vec2 uv=r.xz/(.08+h)*1.9+vec2(elapsed*.012,elapsed*.004);
 vec3 evening=mix(vec3(1.37,.365,.148),vec3(.097,.116,.371),smoothstep(-.04,.63,h));
 float west=length(r-normalize(vec3(-.36,.12-(hours-18.)*.21,-1.)));
 evening+=vec3(1.,.51,.16)*(1.12*exp(-west*6.)+3.*(1.-smoothstep(.031,.035,west)));
 sky=mix(sky,evening,sunset);
 float cloud=noise(uv)*.56+noise(uv*2.3)*.31+noise(uv*5.)*.13;
 float moon=length(r-normalize(vec3(.32-.094*(hours-25.),.295-.009*(hours-24.)*(hours-24.),-1.)));
 sky+=(1.-sunset)*(1.-smoothstep(.05,.5,dawn))*(vec3(.36,.55,1.)*(.48*exp(-moon*8.)+3.*(1.-smoothstep(.031,.033,moon)))+vec3(.13,.068,.105)*smoothstep(.31,.78,cloud)*exp(-h*2.5));
 float sun=length(r-normalize(vec3(.19,-.087+dawn*.244,-1.)));
 float cloudband=noise(uv*vec2(1.3,3.8))*.31+cloud*.69;
 sky=mix(sky,vec3(.99,.65,.46)*(.82+.28*cloudband),smoothstep(.4,.71,cloudband)*smoothstep(.0,.16,h)*dawn*.67);
 sky+=vec3(1.,.613,.258)*(.98*exp(-sun*6.4)+.68*exp(-sun*16.))*dawn;
 // Horizontal wisps catch the sun above the distant ridge.
 if(dawn>.001){
   float mist=noise(vec2(r.x*8.+elapsed*.011,r.y*96.+cloud*.86));
   float haze=smoothstep(.42,.83,mist)*exp(-abs(h-.108)*9.);
   float warmth=exp(-sun*4.9);
   sky=mix(sky,vec3(1.48,.755,.426)*(.68+warmth),dawn*haze*.34);
   sky+=vec3(1.,.482,.151)*exp(-sun*29.)*(1.46-.65*haze)*dawn;
   sky+=vec3(4.,3.7,2.6)*(1.-smoothstep(.028,.031,sun))*(1.-haze*.38)*dawn;
 }
 float wisps=noise(uv*3.8)*.15+cloudband;
 sky+=sunset*vec3(.58,.231,.152)*smoothstep(.44,.83,wisps)*exp(-1.65*h);
 vec3 rainSky=mix(vec3(.021,.029,.059),vec3(.136,.15,.215),wisps*.76);
 sky=mix(sky,rainSky,storm*.93);
 float star=hash(floor(r.xz/(.13+h)*470.));
 sky+=vec3(.49,.61,.96)*smoothstep(.9993,1.,star)*smoothstep(.13,.46,h)*(1.-storm)*(1.-sunset)*(1.-dawn);
 gl_FragColor=vec4(sky,1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  scene.add(sky);

  sky.name = "Night sky";
  return sky;
}
// Hours after midnight, continuing past 24. Route milestones, never wall-clock time.
export function routeHour(stage, p) {
  if (stage < 0) return 24;
  if (stage <= 1)
    return 18 + 2 * smooth(54.3 + alleyLength - p.z, 0, 8.3 + alleyLength);
  if (stage <= 6) return 20 + 3 * smooth(46 - p.z, 0, 18.75);
  if (stage === 7) return 23 + 0.92 * smooth(27 - p.z, 0, 32);
  if (stage === 8) return 24 + 0.38 * smooth(p.x, 3.4, 5.85);
  if (stage === 9) return 24.92;
  if (stage === 10) return 25;
  if (stage <= 14) return 25 + 2 * smooth(54 - p.z, 0, 48);
  if (stage <= 17) return 27 + 2 * smooth(6 - p.z, 0, 15.4);
  return 29 + 0.35 * smooth(-p.z, 10, 56);
}
export function atmosphere(street, outer) {
  const skies = [dome(street), dome(outer)];
  const lights = [street, outer].map((scene) => ({
    hemi: scene.children.find((o) => o.isHemisphereLight),
    key: scene.children.find((o) => o.isDirectionalLight),
  }));
  const signs = new Map();
  function register(root) {
    const beacon = root?.getObjectByName("Relay_Air_traffic")?.material;
    root?.traverse((o) => {
      if (
        !o.isMesh ||
        o.material === beacon ||
        !o.material.emissive ||
        o.material.emissive.getHex() === 0 ||
        o.material.emissiveIntensity <= 0
      )
        return;
      signs.set(o.material, o.material.emissiveIntensity);
    });
  }
  register(street.getObjectByName("TsukimiYokocho"));
  let hours = 18,
    highest = 18,
    dawn = 0,
    elapsed = 0;
  function reset(stage, p, saved = 18) {
    highest = stage < 0 ? 24 : Math.max(saved, routeHour(stage, p));
    // The dry checkpoint is just beyond the pipe. Ease into its lighting
    // from the hour saved on the last coupling.
    hours = stage === 16 && saved >= 27 ? saved : highest;
    dawn = stage >= 18 ? null : 0;
  }
  function step(stage, p, dt) {
    const away = stage >= 11,
      scene = away ? outer : street,
      sky = skies[+away],
      { hemi, key } = lights[+away];
    elapsed += dt;
    highest = Math.max(highest, routeHour(stage, p));
    hours = Math.min(highest, hours + dt * 0.65);
    const next = away ? outer.userData.dawn || 0 : 0;
    dawn =
      dawn === null ? next : Math.max(dawn, Math.min(dawn + 0.26 * dt, next));
    const sunset = 1 - smooth(hours, 18, 20.67);
    const storm =
      smooth(hours, 26, 27.3) *
      (1 - smooth(hours, 28.4, 29.12)) *
      (1 - smooth(dawn, 0, 0.33));
    const roof = away
      ? 1 - smooth(-p.z, -17, -6)
      : smooth(p.y, 2.53, 4.4) * smooth(-p.z, 5.9, 8.8);
    const night = 1 - sunset;
    sky.visible = stage >= 0;
    sky.position.copy(p);
    const u = sky.material.uniforms;
    u.hours.value = hours;
    u.elapsed.value = elapsed;
    u.sunset.value = sunset;
    u.storm.value = storm;
    u.dawn.value = dawn;
    // Share the same light cue when the cats change scene at the rooftops.
    street.userData.catLight = outer.userData.catLight =
      stage < 0 ? 0 : Math.max(sunset, dawn);
    if (stage < 0) {
      scene.fog.color.set(0x253476);
      scene.fog.density = 0.043;
      hemi.color.set(0xdde6ff);
      hemi.groundColor.set(0xb6a1bb);
      hemi.intensity = 0.89;
      key.position.set(4, 10, -7);
      key.color.set(0xaad6ff);
      key.intensity = 1.45;
    } else {
      scene.fog.color
        .set(0x293567)
        .lerp(color.set(0x45416b), roof)
        .lerp(color.set(0xe28a6d), sunset)
        .lerp(color.set(0x26324a), storm)
        .lerp(color.set(0xf6c38a), dawn);
      scene.fog.density =
        lerp(away ? 0.034 : 0.043, 0.016, roof) - 0.012 * dawn + 0.006 * storm;
      hemi.color.set(0xc6d8ff).lerp(color.set(0xffe3c4), sunset);
      hemi.groundColor.set(0x887270).lerp(color.set(0xbe8881), sunset);
      hemi.intensity = lerp(1.18, 1.24, roof) + 0.75 * dawn - 0.56 * storm;
      key.target.position.set(0, 0, away ? p.z - 3 : 0);
      key.position
        .copy(key.target.position)
        .add(
          offset.set(
            14 - 10 * dawn - 21 * sunset,
            12 - 6 * dawn - 7 * sunset,
            -16 - 4 * dawn,
          ),
        );
      key.color
        .set(0x92caff)
        .lerp(color.set(0xffaa65), sunset)
        .lerp(color.set(0xffbf7c), smooth(dawn, 0, 0.4));
      key.intensity = 1.12 + 2.53 * dawn - 0.94 * storm + 1.64 * sunset;
    }
    const strength = stage < 0 ? 1 : (0.47 + 0.53 * night) * (1 - 0.67 * dawn);
    for (const [m, base] of signs) m.emissiveIntensity = base * strength;
    // Blend across the apartment window, keeping the two roof scenes identical.
    const room = away ? 0 : smooth(p.x,2.53,3.85)*smooth(p.y,2.16,2.55)
      *(1-smooth(p.y,3.95,4.42))*smooth(-p.z,2.35,3.48)*(1-smooth(-p.z,7.75,8.58));
    scene.userData.roomLight = room;
    scene.userData.stormLight = stage < 0 ? 0 : storm;
    scene.userData.sunsetLight = stage < 0 ? 0 : sunset;
    if(stage>=0){
      // Let local lamps dominate sheltered surfaces and keep night shadows cool.
      hemi.intensity *= (1-.16*room)*(1-.10*night*(1-dawn));
      hemi.groundColor.lerp(color.set(0xc39372),room).lerp(color.set(0xd49b68),dawn);
      key.intensity *= (1-.83*room)*(1-.13*storm);
    }
    scene.userData.hours = hours;
    return hours;
  }
  return { reset, step, register };
}
