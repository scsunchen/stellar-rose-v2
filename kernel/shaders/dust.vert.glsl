// V2 呼吸星尘：与呼吸同频，每隔一拍只落下 1~2 颗星尘，触水激出一圈小涟漪
uniform bool capture;
uniform float time, birth, dissolve, light;
uniform vec2 resolution;
uniform vec3 heartWorld;
uniform vec4 breath;
uniform float waterLevel;
uniform vec4 touch;   // z: 点按强度 1→0，驱动一次「抖落星尘」
attribute vec3 grain;   // x: 槽位（0/1），y: 随机量，z: 类型（0 落尘 / 1 涟漪）
varying float alpha;
varying float ring;

void main(){
  gl_Position=vec4(2.,2.,2.,1.);
  alpha=0.;
  ring=0.;
  if(capture)return;
  float grow=smoothstep(5.92,6.42,birth)*(1.-smoothstep(.22,.8,dissolve));
  float amp=clamp(breath.y,0.,1.)*grow;

  float slot=grain.x;

  // —— 点按抖落：touch.z 从 1 衰减到 0，一次约 0.9 秒，落两颗星尘 + 两圈涟漪
  if(slot>1.5){
    if(touch.z<.02||grow<.2)return;
    float ep=clamp((1.-touch.z)/.96,0.,1.);
    float ang=6.283185*(.17+grain.y*.62);
    float rr=.26+.32*grain.y;
    vec3 s0=heartWorld+vec3(cos(ang)*rr,.26+.38*grain.y,sin(ang)*rr);
    vec3 s1=vec3(heartWorld.x+cos(ang+.55)*(rr+.5),waterLevel+.005,heartWorld.z+sin(ang+.55)*(rr+.42));
    if(grain.z>.5){
      float rt=(ep-.68)/.32;
      if(rt<=0.||rt>=1.)return;
      float wob=1.1*sin(rt*6.283185);
      gl_PointSize=(15.+52.*pow(rt,.7)*wob)*resolution.y/720.;
      alpha=pow(1.-rt,2.1)*smoothstep(0.,.18,rt)*.6;
      ring=1.;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(s1,1.);
      return;
    }
    if(ep>=.94)return;
    float fall=smoothstep(0.,.86,ep);
    vec3 pos=mix(s0,s1,fall);
    pos.y=mix(s0.y,s1.y,pow(fall,1.4));
    float sway=1.-fall;
    pos.x+=sin(6.283*(ep*2.6+grain.y))*.10*sway;
    pos.z+=cos(6.283*(ep*2.1+grain.y*2.3))*.10*sway;
    alpha=smoothstep(0.,.08,ep)*(1.-smoothstep(.80,.94,ep));
    gl_PointSize=max(6.,(11.+8.*grain.y)*resolution.y/720.);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
    return;
  }

  if(amp<.006)return;
  float T=7.2;                        // 与呼吸同周期（breath 的 7.2 秒）
  float phase=slot<.5?.12:.60;
  float cyc=time/T+phase;
  float n=fract(cyc);
  float idx=floor(cyc);
  // 第二个槽隔一拍才落：于是每次呼吸 1~2 颗，不再是一群
  if(slot>.5&&mod(idx+grain.y*2.,2.)>1.)return;

  float ang=6.283185*(.37+slot*.41+grain.y*.23);
  float r0=1.02+.55*grain.y;
  float r1=1.15+.75*grain.y;
  vec3 s0=heartWorld+vec3(cos(ang)*r0,.52+.35*grain.y,sin(ang)*r0);
  vec3 s1=vec3(heartWorld.x+cos(ang+.5)*r1,waterLevel+.005,heartWorld.z+sin(ang+.5)*r1);

  if(grain.z>.5){
    // 涟漪：这颗星尘着水后扩散的一小圈
    float rt=(n-.40)/.30;
    if(rt<=0.||rt>=1.)return;
    float wob=1.1*sin(rt*6.283);
    gl_PointSize=(13.+48.*pow(rt,.7)*wob)*resolution.y/720.;
    alpha=amp*pow(1.-rt,2.2)*smoothstep(0.,.2,rt)*.55;
    ring=1.;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(s1,1.);
    return;
  }

  // 落尘：只在 n 的一小段里存在，两端淡入淡出
  if(n<.04||n>.40)return;
  float fall=smoothstep(.04,.36,n);
  vec3 pos=mix(s0,s1,fall);
  pos.y=mix(s0.y,s1.y,pow(fall,1.45));
  float sway=1.-fall;
  pos.x+=sin(6.283*(n*2.3+grain.y))*.09*sway;
  pos.z+=cos(6.283*(n*1.9+grain.y*2.7))*.09*sway;

  alpha=amp*smoothstep(.04,.10,n)*(1.-smoothstep(.32,.40,n));
  gl_PointSize=max(5.,(9.+7.*grain.y)*resolution.y/720.);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
}
