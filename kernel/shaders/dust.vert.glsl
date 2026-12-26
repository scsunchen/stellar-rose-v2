// V2 呼吸星尘：随呼吸从瓣尖抖落的星尘，落入水面后激起一圈涟漪
uniform bool capture;
uniform float time, birth, dissolve, light;
uniform vec2 resolution;
uniform vec3 heartWorld;
uniform vec4 breath;
uniform float waterLevel;
attribute vec3 grain;
varying float alpha;
varying float ring;

void main(){
  gl_Position=vec4(2.,2.,2.,1.);
  alpha=0.;
  ring=0.;
  if(capture)return;
  float grow=smoothstep(5.92,6.42,birth)*(1.-smoothstep(.22,.8,dissolve));
  float amp=clamp(breath.y,0.,1.)*grow;
  if(amp<.006)return;

  float seed=grain.x, rf=grain.y;
  float n=fract(time/5.8+seed);
  float ang=6.283185*(fract(seed*11.7)+rf*.37);
  float r0=0.95+1.05*fract(seed*3.71);
  float r1=1.05+1.45*fract(seed*5.37);
  vec3 s0=heartWorld+vec3(cos(ang)*r0,.42+1.05*fract(seed*9.13),sin(ang)*r0);
  vec3 s1=vec3(heartWorld.x+cos(ang+.55)*r1,waterLevel+.005,heartWorld.z+sin(ang+.55)*r1);

  if(grain.z>.5){
    // 涟漪：落水后的一小段时间里扩散、衰减
    float rt=(n-.58)/.36;
    if(rt<=0.||rt>=1.)return;
    float wob=1.2*sin(rt*6.283);
    gl_PointSize=(14.+62.*pow(rt,.72)*wob)*resolution.y/720.;
    alpha=amp*pow(1.-rt,2.4)*smoothstep(0.,.18,rt)*.55;
    ring=1.;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(s1,1.);
    return;
  }

  float fall=smoothstep(.03,.56,n);
  vec3 pos=mix(s0,s1,fall);
  pos.y=mix(s0.y,s1.y,pow(fall,1.45));
  float sway=(1.-fall);
  pos.x+=sin(6.283*(n*2.3+seed))* .11*sway;
  pos.z+=cos(6.283*(n*1.9+seed*2.7))*.11*sway;
  alpha=amp*smoothstep(0.,.10,n)*(1.-smoothstep(.46,.57,n))*(.75+.25*fract(seed*7.7));
  gl_PointSize=max(3.2,(6.6+7.6*fract(seed*13.3))*resolution.y/720.);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
}
