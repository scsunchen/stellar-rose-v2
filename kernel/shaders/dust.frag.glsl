varying float alpha;
varying float ring;

void main(){
  vec2 p=gl_PointCoord-.5;
  float r=dot(p,p);
  if(r>.25)discard;
  if(ring>.5){
    float d=length(p)*2.;
    float band=exp(-pow((d-.78)*5.2,2.))+.5*exp(-pow((d-.5)*8.,2.));
    float a=band*alpha*(1.-smoothstep(.88,1.,d));
    if(a<.002)discard;
    gl_FragColor=vec4(vec3(.62,.82,1.)*a,a);
    return;
  }
  float a=alpha*(exp(-26.*r)+.45*exp(-7.*r));
  gl_FragColor=vec4(mix(vec3(.66,.88,1.),vec3(1.,.86,.66),0.)*a,a);
}
