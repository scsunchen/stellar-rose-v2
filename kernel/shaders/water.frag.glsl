// 水面：涟漪、金色反光环、折射底座（V2 从此文件维护）
uniform float floorLevel;
uniform vec3 refractionTint;
float a(float d){
float width=.057+.72*fwidth(d);
float e=abs(fract(d+.5)-.5);
return exp(-e*e/(width*width))*.057/width;
}
float f(float d,float pixel,float width){
float w=width+.62*pixel;
vec3 x=vec3(d,d+4.4*width,d+1.3*width)/vec3(w,.7*w,7.*w);
return dot(exp(-x*x),vec3(width/w,.46*width/w,.19));
}
void main(){
vec3 g=reflectedEdge();
vec2 p=world.xz;
float h=length(p);
float i=haze();
float j=(1.-i)*(1.-smoothstep(6.,9.8,h));
float t=time*.085;
vec2 k=p*vec2(.81,1.28)+vec2(t,-.53*t);
float l=noiseAt(k)-.5;
float m=noiseAt(3.1*k.yx+vec2(t,3.6))-.5;
float n=noiseAt(7.4*p+1.63*m+vec2(0.,t))-.5;
float o=noiseAt(41.*p);
float q=.64*l+.27*m+.08*n;
float s=h*1.36+q-t*1.48;
float u=floorLevel*(a(s)+.53*a(2.36*s+1.14*m+t));
float v=exp(-h*h*.105);
float y=smoothstep(-.24,.41,q+.5*n+.18*o);
float z=floorLevel*(.44+.56*cos(6.283*s));
float A=(.39*u+.12*z)*(.24+y);
vec3 c=mix(vec3(.082,.092,.235),vec3(.40,.305,.455),.24+q+.31*v);
c+=vec3(.082,.080,.172)*(y+.32*o);
c+=vec3(.142,.096,.056)*v*(.81+.19*open);
c+=g*A*(1.04+.20*charge+.36*peak);
vec2 B=p*vec2(.67,2.74);
c=soften(c);
c+=g*exp(-dot(B,B))*(.235+.072*peak);
float C=exp(-h*h*.21);
c+=g*C*(.118+.265*u+.10*z)*(.56+y);
c*=1.-.33*smoothstep(2.45,5.9,-distanceBack);
c=mix(c,horizonTint(),.74*i);
if(j<.002)discard;
vec3 D=c*vec3(.34,.38,.415);
vec3 E=edgeTint-vec3(255.,210.,150.)/255.;
D+=(vec3(1.,.72,.38)+.53*E)*((.088+.39*C)*A+.165*C*u);
float F=h+.024*m-.014*sin(3.*time)-.19;
D+=g*exp(-F*F*4600.)*(.40+.50*y)*floorLevel;
D+=(vec3(1.,.81,.53)+.32*E)*exp(-dot(B,B)*4.)*.245;
float G=smoothstep(-.04,.085,D.b-D.r);
D+=G*D.b*vec3(-.025,.04,.14);
c=mix(c,D,grade);
c+=.35*c.b*G*(petalTint-vec3(40.,91.,218.)/255.);
float H=smoothstep(.40,.94,dissolve);
if(birth<2.86||(birth>5.46&&birth<6.5)||H>0.){
float I=mix(1.-smoothstep(1.20,2.86,birth),1.,H);
float J=smoothstep(5.46,5.63,birth)*(1.-smoothstep(6.05,6.5,birth));
float r=h+smoothstep(.02,.68,h)*(.096*l+.041*m+.016*n);
float pixel=fwidth(r);
float K=.33+.60*y+.18*o;
vec3 L=mix(petalTint,refractionTint,.72);
vec3 M=mix(vec3(1.,.69,.36),edgeTint,.59);
if(I>0.){
float N=exp(-.68*r*r);
float O=birth*(1.-H);
float P=a(3.7*r+1.1*q+.077*n-.66*O);
vec3 Q=vec3(.012,.017,.048)+petalTint*(.046+.14*y+.10*N);
Q+=L*N*(.048+.13*y+.10*P*floorLevel);
Q+=L*exp(-h*h*29.)*(.21+.08*sin(4.3*O));
c=mix(c,Q,I*(1.-.68*i));
float R=.72*f(r-.69-1.39*birth,pixel,.011)+.93*f(r-.21-1.27*birth,pixel,.008)+smoothstep(.39,.58,birth)*f(r-1.48*(birth-.39),pixel,.009);
float S=smoothstep(.69,1.,dissolve);
R=mix(R,.72*f(r-.69*S,pixel,.011)+.93*f(r-.21*S,pixel,.008),S);
float T=R*K*floorLevel*exp(-.22*r);
c+=I*M*(.93*T/(1.+.58*T));
}
if(J>0.){
float U=f(r-2.64*(birth-5.46),pixel,.025);
c+=J*(1.-H)*mix(L,M,.73)*U*floorLevel*K*.38*max(1.-c,vec3(0.));
}
}
c=mix(vec3(dot(c,vec3(.299,.587,.114))),c,1.2);
  c*=.885;
  gl_FragColor=vec4(c*light,j);
}
