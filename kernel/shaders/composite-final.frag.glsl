varying vec2 uvScreen;
uniform vec2 resolution,heart;
uniform sampler2D picture;
uniform float peak,charge,pulse,ignite,gather;
uniform float grade,glowLevel,exposureLevel;
uniform float time,waterY,waterReflect;
uniform vec4 breath;   // x: 呼吸相位，y: 强度包络，z: 相位余弦（随呼吸明暗）
uniform vec4 palette;
uniform vec4 touch;    // xy 触点 uv，z 强度（按压/轻触的局部暖光）  // x: 冷偏/去洋红，y: 背景压黑，z: 饱和度，w: 暖高光（金边）
uniform vec3 refractionTint,edgeTint;
uniform vec3 crown;
vec3 a(float level){
  vec2 px=.51*exp2(level)/resolution;
  return.25*(textureLod(picture,uvScreen+px,level).rgb+textureLod(picture,uvScreen-px,level).rgb+textureLod(picture,uvScreen+vec2(-px.x,px.y),level).rgb+textureLod(picture,uvScreen+vec2(px.x,-px.y),level).rgb);
}
void main(){
  vec2 p=(uvScreen-heart)*vec2(resolution.x/resolution.y,1.);
  vec3 c=texture2D(picture,uvScreen).rgb;
  vec3 d=c;
  // 水面倒影：以水线为轴做近场镜像（花茎、下层花瓣与基部辉光），再叠一层花冠辉光在水面拉出的光柱
  float wdep=waterY-uvScreen.y;
  if(waterReflect>.001&&wdep>0.){
    float rip=sin(wdep*52.-time*1.6+uvScreen.x*13.)*.6+sin(wdep*23.+time*.9)*.4;
    vec2 ruv=vec2(uvScreen.x+(rip*.0042+.0018*sin(uvScreen.x*23.+time*.5))*min(wdep*6.,1.),
                  waterY+wdep*1.04);
    vec3 refl=min(texture2D(picture,clamp(ruv,vec2(.002),vec2(.998))).rgb,vec3(.78));
    float lum=max(refl.r,max(refl.g,refl.b));
    float keep=smoothstep(.05,.30,lum);
    float k=exp(-wdep*2.7)*waterReflect*(.18+.82*keep);
    c=mix(c,refl*vec3(.55,.70,1.)+c*.2,k*.44);
    float dx=(uvScreen.x-crown.x)/max(crown.z*1.45,.02);
    float halo=exp(-dx*dx)*exp(-wdep*3.1)*(.62+.38*rip);
    c+=mix(vec3(.34,.66,1.),vec3(1.,.82,.58),.3)*halo*waterReflect*.11;
  }
  vec3 e=refractionTint-vec3(87.,206.,255.)/255.;
  vec3 f=edgeTint-vec3(255.,210.,150.)/255.;
  float s=clamp(log2(resolution.y/900.),-.83,1.44);
  vec3 h=a(2.08+s),soft=a(4.13+s),wide=a(6.5+s);
  vec3 i=.18*h*h+.23*soft*soft+.16*wide;
  c+=(1.-c)*i*mix(.85+.32*peak+.22*charge,.51+.15*peak+.08*charge,grade);
  float j=length(p);
  // 花心随呼吸轻微涨缩与明暗：吸气最亮并多一圈薄光，呼气收暗
  float hb=1.+.46*breath.z;
  float k=exp(-j/((.043+.28*crown.z)*(1.+.06*breath.z)));
  float l=peak*exp(-pow(abs(pulse-.12)*8.,2.));
  vec3 m=mix(vec3(.05,.70,1.)+.5*e,vec3(.82,.42,.105)+.48*f,grade);
  c+=(1.-c)*max(m,vec3(0.))*k*(.16+.09*peak+.33*charge+.15*ignite+.07*gather+.14*l)*hb;
  c+=(1.-c)*mix(vec3(.34,.72,1.),vec3(1.,.74,.42),.18)*k*smoothstep(.55,1.,breath.z)*.10;
  float n=j-(.66+.69*crown.z)*pulse;
  float o=.68*exp(-n*n*1500.)+.32*exp(-n*n*132.);
  vec3 q=mix((vec3(.18,.62,1.)+.5*e)*.34,(vec3(1.,.64,.32)+.48*f)*.14,grade);
  c+=(1.-c)*q*o*peak*smoothstep(0.,.14,pulse);
  c+=(1.-c)*vec3(.09,.40,.79)*l*exp(-j*j*16.)*.105;
  c+=(1.-c)*soft*soft*soft*.31;
  vec3 t=max(h-.50,vec3(0.))*.36+max(soft-.41,vec3(0.))*.29;
  c+=t*(vec3(1.,.77,.62)+.4*f)*(1.-.6*c);
  vec3 u=(c-d)*max(0.,glowLevel-1.);
  c=mix(d,c,min(1.,glowLevel))+u*max(vec3(0.),1.-c);
  c*=1.-.50*smoothstep(.31,.755,length(uvScreen-.5));
  c=pow(max(c,vec3(0.)),mix(vec3(1.),vec3(1.12,1.135,1.148),grade));
  float v=max(c.r,max(c.g,c.b));
  c*=exposureLevel/(1.+max(0.,exposureLevel-1.)*v);
  if(palette.x>.001){
    // 海报配色：冷偏去洋红 → 背景压黑 → 提饱和 → 高光补金
    c*=mix(vec3(1.),vec3(.80,.94,1.12),palette.x);
    c=pow(clamp(c,0.,1.),mix(vec3(1.),vec3(1.10,1.04,.96),palette.x));
    float lum=dot(c,vec3(.2126,.7152,.0722));
    float low=1.-smoothstep(.02,.42,lum);
    c*=mix(1.,.52,low*palette.y);
    c=max(c-.05*palette.y,vec3(0.))/(1.-.05*palette.y);
    // 洋红（粉紫）去饱和：深夜模式里把底光收成中性月光，不伤金色高光
    float mag=clamp(min(c.r,c.b)-c.g,0.,1.);
    c=mix(c,vec3(dot(c,vec3(.2126,.7152,.0722)))*vec3(.94,.98,1.06),clamp(mag*palette.y*1.7,0.,.85));
    c=clamp(lum+(c-lum)*palette.z,0.,1.);
    float hi=pow(clamp((max(c.r,max(c.g,c.b))-.55)/.45,0.,1.),1.5);
    float wm=clamp(c.r-c.b,0.,1.);
    c+=hi*wm*vec3(palette.w,palette.w*.6,0.);
  }
  if(touch.z>.003){
    vec2 tp=(touch.xy-heart)*vec2(resolution.x/resolution.y,1.);
    float rad=.072+.15*(1.-clamp(touch.z,0.,1.));
    float gl=exp(-dot(p-tp,p-tp)/(rad*rad));
    c+=(1.-c)*vec3(1.,.76,.44)*gl*clamp(touch.z,0.,1.)*.62;
  }
  gl_FragColor=vec4(c,1.);
}
