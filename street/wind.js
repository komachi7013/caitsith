// One simulation clock for both maps. The roof jump and the pegged cloth
// must agree even when the camera switches maps or a menu pauses the game.
export const airTime = { value: 0 };
export const roofGust = (t) => 0.5 + 0.5 * Math.sin(1.19 * t);
export const slipstream = { value: { x: -40, y: 0 } };

export const windGLSL = `
uniform float airTime;
vec2 airflow(vec2 p, float delay, float rooftop){
  float t = airTime-delay;
  float front = sin(t*1.19 + dot(p,vec2(.39,.18)));
  float eddy = sin(t*2.73 + p.x*.91 - p.y*.58);
  float force = .54 + .28*front + .15*eddy;
  float gust = .5+.5*sin(t*1.19);
  return vec2(-mix(force, gust*(1.+.08*eddy),rooftop),
    (.21*sin(t*.87+p.y*.31)+.09*eddy)*mix(1.,gust,rooftop));
}
`;

// Convert horizontal wind to the plant's local axes. Their random yaw
// should change the silhouette without reversing the direction of a gust.
export const plantGLSL =
  windGLSL +
  `
uniform vec2 slipstream;
vec3 bendPlant(vec3 p,float height,float flex, float roof){
  vec2 air=airflow(p.xz,.27*height,roof);
  float wake=(1.-smoothstep(1.,5.,abs(p.x-4.67)))*
    (1.-smoothstep(9.,13.,abs(p.z-slipstream.x+4.765)))*slipstream.y;
  air+=wake*vec2(-.24,.82);
  float ripple=sin(airTime*5.6+dot(p.xz,vec2(2.4,1.9))-height*3.);
  vec2 bend=flex*air*(1.+.115*ripple);
  return vec3(bend.x,-.5*dot(bend,bend)/max(.04,height),bend.y);
}
#ifdef USE_INSTANCING
vec3 localBend(vec3 shift){
  return vec3(dot(normalize(instanceMatrix[0].xyz),shift),
              dot(normalize(instanceMatrix[1].xyz),shift),
              dot(normalize(instanceMatrix[2].xyz),shift));
}
#endif
`;

const deformations = {
  bamboo: `
    float stem=max(0.,position.y-.46)*(1.-smoothstep(4.35,4.54,abs(position.x)));
    vec2 flow=airflow(position.xz,.21*stem,0.);
    transformed.xz+=.094*stem*stem*flow;
    transformed.y-=.004*stem*dot(flow,flow);`,
  laundry: `
    float h=max(0.,4.489-position.y);
    vec2 flow=airflow(position.xz,.37*h,0.);
    float wave=sin(airTime*4.1+position.z*5.3-h*3.7);
    float angle=h*(.32*flow.x+.065*wave+.025*sin(airTime*7.+position.z*17.));
    transformed.x+=h*sin(angle);
    transformed.y+=h*(1.-cos(angle));
    transformed.z+=h*h*.095*flow.y;`,
  noren: `
    float h=clamp((2.508-position.y)/.7,0.,1.);
    vec2 flow=airflow(position.xz,.28*h,0.);
    float flutter=sin(airTime*5.4+position.z*6.3-h*3.);
    float angle=h*(.21*flow.x+.074*flutter+.025*sin(airTime*8.+position.z*21.));
    transformed.x+=.7*h*sin(angle);
    transformed.y+=.7*h*(1.-cos(angle));
    transformed.z+=.062*h*h*flow.y;`,
  awning: `
    float bay=fract((position.x+.24)/.238);
    float span=clamp((-position.z-6.845)/2.23,0.,1.);
    float skirt=smoothstep(.065,.116,1.553+.066*(position.x+.24)-position.y);
    vec2 flow=airflow(position.xz,.16*skirt,0.);
    float wave=sin(airTime*5.9+position.x*4.4+span*2.);
    transformed.y+=.016*sin(3.141593*bay)*sin(3.141593*span)*flow.x*wave;
    transformed.z+=skirt*(.061*flow.y+.014*wave);
    transformed.x+=skirt*.033*flow.x;`,
};
export function applyWind(material, kind) {
  material.customProgramCacheKey = () => "breeze-" + kind;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.airTime = airTime;
    shader.vertexShader =
      windGLSL +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n" + deformations[kind],
      );
  };
}
