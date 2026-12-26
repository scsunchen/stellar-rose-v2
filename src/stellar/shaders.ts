export const skyVert = /* glsl */ `
varying vec3 vDir;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vDir = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const skyFrag = /* glsl */ `
precision highp float;
varying vec3 vDir;
uniform float uTime;
uniform float uSkyDark;
uniform float uGrade;
uniform vec3 uPetal;
uniform vec3 uTransmit;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p); vec2 f = fract(p);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

void main() {
  vec3 dir = normalize(vDir);
  float up = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 zenith = mix(vec3(0.025, 0.055, 0.14), vec3(0.004, 0.008, 0.02), uSkyDark);
  vec3 horizon = mix(vec3(0.34, 0.26, 0.48), vec3(0.025, 0.03, 0.055), uSkyDark);
  horizon = mix(horizon, mix(horizon, uPetal, 0.18), uGrade * (1.0 - uSkyDark));
  vec3 col = mix(horizon, zenith, smoothstep(0.0, 0.72, up));
  float n = noise(dir.xz * 2.4 + dir.y) * 0.6 + noise(dir.xy * 5.0) * 0.4;
  vec3 neb = mix(vec3(0.18, 0.16, 0.42), uPetal, 0.35) * (1.0 - uSkyDark * 0.65);
  col += neb * smoothstep(0.35, 0.9, n) * 0.28 * (0.4 + 0.6 * up);
  vec3 beamDir = normalize(vec3(0.72, 0.42, 0.25));
  float beam = pow(max(dot(dir, beamDir), 0.0), 36.0);
  col += mix(vec3(0.45, 0.58, 0.85), uTransmit, 0.35) * beam * (0.18 - uSkyDark * 0.1);
  float stars = pow(hash(floor(dir.xy * 180.0 + dir.z * 40.0)), 28.0);
  col += vec3(0.8, 0.88, 1.0) * stars * (1.0 - uSkyDark * 0.3);
  gl_FragColor = vec4(col, 1.0);
}
`;

export const waterVert = /* glsl */ `
varying vec3 vWorld;
varying vec3 vNormal;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vNormal = normalize(mat3(normalMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const waterFrag = /* glsl */ `
precision highp float;
varying vec3 vWorld;
varying vec3 vNormal;
uniform float uTime;
uniform float uSkyDark;
uniform float uRippleAmt;
uniform float uPresence;
uniform vec3 uPetal;
uniform vec3 uTransmit;
uniform vec3 uRim;
uniform float uRippleStart[4];
uniform vec3 uCam;

void main() {
  vec2 xz = vWorld.xz;
  float fine = uRippleAmt;
  float w1 = sin(xz.x * 22.0 + uTime * 0.9) * sin(xz.y * 19.0 - uTime * 0.7);
  float w2 = sin((xz.x + xz.y) * 30.0 + uTime * 1.3) * 0.45;
  float w3 = sin(xz.x * 7.0 - xz.y * 6.0 + uTime * 0.35);
  float disp = (w1 * 0.55 + w2 + w3 * 0.35) * fine;
  vec3 N = normalize(vec3(-dFdx(disp), 1.0, -dFdy(disp)));
  float r = length(xz - vec2(0.02, 0.01));
  float rings = 0.0;
  for (int i = 0; i < 4; i++) {
    float age = uTime - uRippleStart[i];
    if (age > 0.0 && age < 4.8) {
      float rad = age * 0.92;
      float band = exp(-pow((r - rad) * (16.0 + disp * 6.0), 2.0));
      rings += band * exp(-age * 0.72);
    }
  }
  vec3 V = normalize(uCam - vWorld);
  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  vec3 deep = mix(vec3(0.02, 0.055, 0.1), vec3(0.008, 0.012, 0.025), uSkyDark);
  vec3 shallow = mix(vec3(0.08, 0.14, 0.22), vec3(0.02, 0.03, 0.05), uSkyDark);
  vec3 col = mix(deep, shallow, fres);
  col += uTransmit * exp(-r * r * 0.55) * 0.16 * uPresence;
  col += uPetal * exp(-r * r * 0.22) * 0.05 * uPresence;
  float goldRing = exp(-pow((r - 0.46) * 7.5, 2.0));
  col += uRim * goldRing * (0.18 + rings) * (0.35 + 0.65 * uPresence);
  col += uRim * rings * 0.85;
  col += vec3(0.7, 0.85, 1.0) * fres * 0.12 * (1.0 - uSkyDark * 0.5);
  float contact = exp(-r * r * 2.4);
  col *= mix(1.0, 0.72, contact * uPresence);
  col += uTransmit * contact * 0.08 * uPresence;
  float alpha = 1.0;
  gl_FragColor = vec4(col, alpha);
}
`;

export const petalVert = /* glsl */ `
attribute vec3 aClosed;
attribute vec3 aOpen;
attribute vec3 aNC;
attribute vec3 aNO;
attribute float aT;
attribute float aX;
attribute float aLayer;
attribute float aDelay;
attribute float aSeed;
attribute float aSide;
attribute float aThick;
uniform float uBloom;
uniform float uBreath;
uniform float uBreathAmp;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vT;
varying float vX;
varying float vLayer;
varying float vSeed;
varying float vSide;
varying float vThick;
void main() {
  float m = smoothstep(aDelay, min(0.985, aDelay + 0.4), uBloom);
  vec3 pos = mix(aClosed, aOpen, m);
  vec3 nrm = normalize(mix(aNC, aNO, m));
  float tip = smoothstep(0.62, 1.0, aT);
  vec3 push = abs(aSide) > 0.5 ? nrm * aSide : vec3(0.0);
  pos += push * tip * uBreath * uBreathAmp;
  vec4 world = modelMatrix * vec4(pos, 1.0);
  vWorld = world.xyz;
  vNormal = normalize(normalMatrix * nrm);
  vT = aT;
  vX = aX;
  vLayer = aLayer;
  vSeed = aSeed;
  vSide = aSide;
  vThick = aThick;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const petalFrag = /* glsl */ `
precision highp float;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vT;
varying float vX;
varying float vLayer;
varying float vSeed;
varying float vSide;
varying float vThick;
uniform vec3 uPetal;
uniform vec3 uTransmit;
uniform vec3 uRim;
uniform float uGrade;
uniform float uSkyDark;
uniform float uWarmGain;
uniform float uRimAmt;
uniform float uGlass;
uniform float uTime;
uniform float uDissolve;
uniform float uCorePulse;
uniform vec3 uKeyDir;
uniform vec3 uWarmPos;
uniform sampler2D uCrystal;
uniform sampler2D uPlate;
uniform vec2 uResolution;
uniform float uUsePlate;

void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(cameraPosition - vWorld);
  if (dot(N, V) < 0.0) N = -N;
  vec2 uvA = vec2(vX * 0.5 + 0.5, vT);
  vec2 uvS = vSide > 0.0 ? uvA * vec2(1.6, 2.4) + vSeed : vec2(vT * 1.8, vX * 0.5 + 0.5) * vec2(1.3, 1.7) + vSeed * 0.37;
  vec4 crys = texture2D(uCrystal, uvS);
  float hx = texture2D(uCrystal, uvS + vec2(0.006, 0.0)).a - crys.a;
  float hy = texture2D(uCrystal, uvS + vec2(0.0, 0.006)).a - crys.a;
  vec3 T = normalize(dFdx(vWorld));
  vec3 B = normalize(cross(N, T));
  N = normalize(N - T * hx * 0.9 - B * hy * 0.9);

  float fres = pow(clamp(1.0 - max(dot(N, V), 0.0), 0.0, 1.0), 2.35);
  float thick = max(vThick, 0.002);
  vec3 key = normalize(uKeyDir);
  vec3 warmDir = normalize(uWarmPos - vWorld);
  float ndl = clamp(dot(N, key), 0.0, 1.0);
  float warm = pow(clamp(dot(N, warmDir), 0.0, 1.0), 5.5);

  vec3 R = reflect(-V, N);
  float up = clamp(R.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 zenith = mix(vec3(0.06, 0.12, 0.24), vec3(0.015, 0.02, 0.04), uSkyDark);
  vec3 hor = mix(vec3(0.42, 0.32, 0.58), vec3(0.05, 0.05, 0.09), uSkyDark);
  vec3 sky = mix(hor, zenith, up);
  sky += mix(vec3(0.35, 0.5, 0.75), uTransmit, 0.4) * pow(clamp(dot(normalize(R), normalize(vec3(0.65, 0.4, 0.25))), 0.0, 1.0), 8.0) * (0.7 - uSkyDark * 0.4);

  vec2 suv = gl_FragCoord.xy / uResolution;
  vec2 offset = N.xy * thick * 7.5;
  vec3 behind = sky;
  if (uUsePlate > 0.5) {
    behind = vec3(
      texture2D(uPlate, suv + offset * 1.12).r,
      texture2D(uPlate, suv + offset).g,
      texture2D(uPlate, suv + offset * 0.88).b
    );
  }

  vec3 absorb = exp(-(vec3(1.0) - uTransmit) * thick * 36.0);
  float edgeT = smoothstep(0.72, 1.0, vT);
  float transW = uGlass * mix(0.22, 0.82, clamp(1.0 - thick * 12.0, 0.0, 1.0));
  transW = mix(transW, min(1.0, transW * 1.25), edgeT);
  vec3 tint = mix(uPetal, uPetal * vec3(0.55, 0.72, 1.05), (1.0 - uGrade) * (1.0 - vLayer));
  vec3 base = tint * (0.28 + 0.4 * ndl);
  float trans = clamp(transW * 0.42, 0.0, 0.48);
  vec3 col = mix(base, behind * absorb * uTransmit, trans);
  col += tint * crys.r * 0.16;
  col += uTransmit * crys.g * 0.1;
  col *= mix(1.0, 0.82, crys.b * 0.55);
  col = mix(col, vec3(0.78, 0.9, 1.0), pow(fres, 1.15) * 0.72);
  float specK = pow(clamp(dot(reflect(-key, N), V), 0.0, 1.0), 80.0);
  float specW = pow(clamp(dot(reflect(-warmDir, N), V), 0.0, 1.0), 60.0);
  col += vec3(0.95, 0.97, 1.0) * specK * 0.55;
  col += vec3(1.0, 0.98, 0.94) * specW * warm * 0.7;

  float curl = smoothstep(0.72, 1.0, vT);
  float warmSpot = pow(clamp(dot(N, warmDir), 0.0, 1.0), 18.0);
  col += uRim * curl * warmSpot * fres * uWarmGain * uRimAmt * 2.4;

  float core = smoothstep(0.42, 1.0, vLayer) * smoothstep(0.0, 0.75, 1.0 - vT);
  vec3 coreCol = mix(vec3(0.35, 0.86, 1.0), uTransmit, clamp(uGrade, 0.0, 1.0));
  col += coreCol * core * (0.18 + uCorePulse) * (0.9 + vSeed * 0.15);

  col *= mix(0.7, 1.0, smoothstep(0.0, 0.32, vT));
  col *= mix(vec3(1.0), vec3(0.78, 0.84, 0.95), uSkyDark * uGrade * 0.28);

  float glintGate = step(0.993, fract(sin(vSeed * 91.7 + floor(uTime * 1.7)) * 43758.5));
  float glint = pow(clamp(dot(reflect(-V, N), normalize(uWarmPos - vWorld + 0.001)), 0.0, 1.0), 160.0);
  col += vec3(1.0, 0.98, 0.95) * glint * glintGate;

  float sweep = mix(2.6, -3.1, uDissolve);
  float keep = 1.0 - smoothstep(sweep - 0.02, sweep + 0.42, vWorld.y);
  float ember = clamp(1.0 - abs(vWorld.y - sweep) * 5.5, 0.0, 1.0) * smoothstep(0.02, 0.15, uDissolve) * (1.0 - uDissolve);
  col += uRim * ember * 0.9;
  if (keep < 0.015) discard;

  float alpha = mix(0.62, 0.96, clamp(thick * 8.0, 0.0, 1.0));
  alpha = mix(alpha, 1.0, fres * 0.35);
  alpha *= mix(0.78, 1.0, uGlass);
  alpha *= keep;
  gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
}
`;

export const stemVert = /* glsl */ `
attribute vec3 aCenter;
attribute vec3 aRadial;
attribute float aU;
uniform float uGrow;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vU;
void main() {
  float taper = smoothstep(0.0, 0.05, uGrow - aU);
  vec3 pos = aCenter + aRadial * taper;
  vec4 world = modelMatrix * vec4(pos, 1.0);
  vWorld = world.xyz;
  vNormal = normalize(normalMatrix * normalize(aRadial));
  vU = aU;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const stemFrag = /* glsl */ `
precision highp float;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vU;
uniform float uGrow;
uniform float uDissolve;
uniform vec3 uPetal;
uniform vec3 uTransmit;
uniform vec3 uRim;
uniform float uWarmGain;
uniform vec3 uKeyDir;
uniform vec3 uWarmPos;
uniform float uTime;
void main() {
  if (vU > uGrow) discard;
  vec3 N = normalize(vNormal);
  vec3 V = normalize(cameraPosition - vWorld);
  if (dot(N, V) < 0.0) N = -N;
  float fres = pow(clamp(1.0 - max(dot(N, V), 0.0), 0.0, 1.0), 2.2);
  float face = pow(clamp(dot(N, V), 0.0, 1.0), 1.4);
  vec3 col = mix(uPetal * 0.22, uTransmit, 0.28);
  col *= 0.55 + 0.65 * clamp(dot(N, normalize(uKeyDir)), 0.0, 1.0);
  col += uTransmit * face * 0.22;
  col = mix(col, mix(vec3(0.35, 0.5, 0.7), uTransmit, 0.5), fres * 0.55);
  float fiber = pow(abs(sin(vU * 180.0 + vWorld.x * 40.0)), 20.0);
  col += uTransmit * fiber * 0.18;
  vec3 warmDir = normalize(uWarmPos - vWorld);
  col += uRim * pow(clamp(dot(N, warmDir), 0.0, 1.0), 4.0) * fres * 0.35 * uWarmGain;
  float tip = smoothstep(uGrow - 0.04, uGrow, vU);
  col += uTransmit * tip * 0.65;
  float sweep = mix(2.6, -3.1, uDissolve);
  float keep = 1.0 - smoothstep(sweep - 0.02, sweep + 0.38, vWorld.y);
  if (keep < 0.02) discard;
  gl_FragColor = vec4(col, mix(0.78, 0.95, fres) * keep);
}
`;

export const leafVert = /* glsl */ `
attribute float aAlong;
attribute float aSide;
attribute float aEdge;
uniform float uGrow;
uniform float uTime;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vAlong;
varying float vEdge;
varying float vSide;
void main() {
  float blade = smoothstep(0.12, 0.92, uGrow);
  float show = aAlong < mix(0.16, 1.02, smoothstep(0.08, 0.42, uGrow)) ? 1.0 : 0.0;
  vec3 lp = position;
  float ang = (1.0 - blade) * aSide * 1.65;
  float cs = cos(ang);
  float sn = sin(ang);
  float x2 = lp.x * cs - lp.z * sn;
  float z2 = lp.x * sn + lp.z * cs;
  lp.x = x2;
  lp.z = z2;
  lp.x *= mix(0.06, 1.0, blade);
  lp.z += (1.0 - blade) * abs(aSide) * 0.05;
  lp.x += sin(uTime * 0.7 + aAlong * 4.0) * 0.006 * blade * aSide;
  if (show < 0.5 || uGrow < 0.02) lp = vec3(0.0, 0.0, 0.0);
  vec4 world = modelMatrix * vec4(lp, 1.0);
  vWorld = world.xyz;
  vNormal = normalize(normalMatrix * normal);
  vAlong = aAlong;
  vEdge = aEdge;
  vSide = aSide;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const leafFrag = /* glsl */ `
precision highp float;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vAlong;
varying float vEdge;
varying float vSide;
uniform float uGrow;
uniform float uSweep;
uniform float uDissolve;
uniform vec3 uPetal;
uniform vec3 uTransmit;
uniform vec3 uRim;
uniform float uWarmGain;
uniform vec3 uKeyDir;
uniform vec3 uWarmPos;
void main() {
  if (uGrow < 0.025) discard;
  vec3 N = normalize(vNormal);
  vec3 V = normalize(cameraPosition - vWorld);
  if (dot(N, V) < 0.0) N = -N;
  float fres = pow(clamp(1.0 - max(dot(N, V), 0.0), 0.0, 1.0), 2.0);
  float mid = exp(-pow(vSide * 10.0, 2.0));
  float forkL = exp(-pow((vSide + (vAlong - 0.35) * 0.85) * 18.0, 2.0)) * smoothstep(0.28, 0.5, vAlong);
  float forkR = exp(-pow((vSide - (vAlong - 0.42) * 0.7) * 18.0, 2.0)) * smoothstep(0.36, 0.58, vAlong);
  vec3 col = mix(uPetal * 0.28, uTransmit * 0.55, 0.35);
  col *= 0.5 + 0.7 * clamp(dot(N, normalize(uKeyDir)), 0.0, 1.0);
  col *= 1.0 - 0.42 * mid - 0.22 * forkL - 0.18 * forkR;
  float sweep = smoothstep(uSweep - 0.08, uSweep, vAlong) * (1.0 - smoothstep(uSweep, uSweep + 0.12, vAlong));
  col += uTransmit * sweep * max(mid, 0.25) * 0.9;
  vec3 warmDir = normalize(uWarmPos - vWorld);
  float warm = pow(clamp(dot(N, warmDir), 0.0, 1.0), 4.0);
  col += uRim * fres * warm * uWarmGain * 0.45 * smoothstep(0.45, 1.0, vEdge);
  col = mix(col, uTransmit, fres * 0.22);
  float diss = mix(2.6, -3.1, uDissolve);
  float keep = 1.0 - smoothstep(diss - 0.02, diss + 0.38, vWorld.y);
  if (keep < 0.02) discard;
  float alpha = mix(0.62, 0.92, fres) * keep * smoothstep(0.0, 0.2, uGrow);
  gl_FragColor = vec4(col, alpha);
}
`;

export const gemVert = /* glsl */ `
varying vec3 vWorld;
varying vec3 vNormal;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vNormal = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const gemFrag = /* glsl */ `
precision highp float;
varying vec3 vWorld;
varying vec3 vNormal;
uniform vec3 uPetal;
uniform vec3 uTransmit;
uniform vec3 uRim;
uniform float uWarmGain;
uniform float uDissolve;
uniform float uEmit;
uniform vec3 uKeyDir;
uniform vec3 uWarmPos;
uniform float uSkyDark;
void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(cameraPosition - vWorld);
  if (dot(N, V) < 0.0) N = -N;
  float fres = pow(clamp(1.0 - max(dot(N, V), 0.0), 0.0, 1.0), 2.1);
  float ndl = clamp(dot(N, normalize(uKeyDir)), 0.0, 1.0);
  vec3 col = mix(uPetal * 0.3, uTransmit, 0.45) * (0.35 + 0.8 * ndl);
  col = mix(col, mix(vec3(0.6, 0.75, 0.9), uTransmit, 0.5), fres * 0.6);
  col += uTransmit * uEmit * 0.55;
  vec3 warmDir = normalize(uWarmPos - vWorld);
  col += uRim * pow(clamp(dot(N, warmDir), 0.0, 1.0), 6.0) * fres * 0.5 * uWarmGain;
  col *= mix(1.0, 0.85, uSkyDark * 0.3);
  float sweep = mix(2.6, -3.1, uDissolve);
  float keep = 1.0 - smoothstep(sweep - 0.02, sweep + 0.38, vWorld.y);
  if (keep < 0.02 && uDissolve > 0.001) discard;
  gl_FragColor = vec4(col, mix(0.72, 0.95, fres) * keep);
}
`;

export const starVert = /* glsl */ `
attribute float aSize;
attribute float aSeed;
attribute float aKind;
attribute vec3 aAnchor;
uniform float uTime;
uniform float uPr;
uniform float uDrift;
uniform float uConverge;
uniform vec3 uPointer;
uniform float uRush;
varying float vSeed;
varying float vKind;
varying float vFog;
void main() {
  vec3 pos = aAnchor;
  if (aKind > 1.5) {
    float m = fract(uTime * 0.055 + aSeed);
    pos += normalize(vec3(1.0, 0.62, 0.18)) * (m - 0.15) * 42.0;
  }
  float drift = uTime * (0.035 + aSeed * 0.02) * uDrift * (1.0 + uRush * 2.2);
  pos.x += sin(drift + aSeed * 12.0) * 0.18;
  pos.y += cos(drift * 0.8 + aSeed * 8.0) * 0.08;
  pos.z += sin(drift * 0.6 + aSeed) * 0.12;
  vec3 focus = vec3(0.05, 0.2, 0.1);
  pos = mix(pos, focus + (pos - focus) * 0.25, uConverge * (0.35 + 0.4 * aSeed));
  vec3 toP = pos - uPointer;
  float pd = length(toP);
  pos += normalize(toP + 0.0001) * smoothstep(1.8, 0.15, pd) * 0.22;
  vec4 mv = viewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;
  float dist = max(0.4, -mv.z);
  gl_PointSize = clamp(aSize * uPr * (300.0 / dist), 0.6, 22.0);
  vSeed = aSeed;
  vKind = aKind;
  vFog = dist;
}
`;

export const starFrag = /* glsl */ `
precision highp float;
varying float vSeed;
varying float vKind;
varying float vFog;
uniform float uTime;
uniform float uGalaxy;
uniform vec3 uTransmit;
uniform vec3 uRim;
uniform float uSkyDark;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float d = dot(p, p);
  if (d > 1.0) discard;
  float tw = 0.55 + 0.45 * sin(uTime * (1.2 + vSeed * 6.0) + vSeed * 40.0);
  float core = smoothstep(1.0, 0.15, d);
  vec3 col = mix(vec3(0.75, 0.84, 1.0), uTransmit, 0.55);
  if (vSeed > 0.92) col = mix(col, uRim, 0.75);
  if (vKind > 1.5) col = mix(uRim, vec3(1.0), 0.4);
  col *= mix(1.0, 0.55, uSkyDark * 0.45);
  float alpha = core * tw * uGalaxy * (vKind > 0.5 ? 0.85 : 1.15);
  alpha *= smoothstep(78.0, 18.0, vFog);
  if (vKind > 1.5) {
    float trail = smoothstep(0.2, 1.0, gl_PointCoord.x);
    alpha *= trail;
  }
  if (alpha < 0.02) discard;
  gl_FragColor = vec4(col, alpha);
}
`;

export const dustVert = /* glsl */ `
varying vec2 vUv;
varying float vFog;
void main() {
  vUv = uv;
  vec4 mv = viewMatrix * modelMatrix * vec4(position, 1.0);
  vFog = -mv.z;
  gl_Position = projectionMatrix * mv;
}
`;

export const dustFrag = /* glsl */ `
precision highp float;
varying vec2 vUv;
varying float vFog;
uniform vec3 uTransmit;
uniform float uGalaxy;
uniform float uSkyDark;
uniform float uTime;
void main() {
  float across = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
  float along = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
  float streak = 0.65 + 0.35 * sin(vUv.x * 40.0 + uTime * 0.15 + vUv.y * 8.0);
  float alpha = across * along * streak * uGalaxy * 0.18 * (1.0 - uSkyDark * 0.35);
  alpha *= smoothstep(90.0, 12.0, vFog);
  gl_FragColor = vec4(uTransmit, alpha);
}
`;

export const mistVert = /* glsl */ `
attribute vec3 aBase;
attribute float aSeed;
attribute float aSign;
uniform float uTime;
uniform float uPr;
varying float vLife;
varying float vSeed;
void main() {
  float life = fract(uTime * 0.065 + aSeed);
  vLife = life;
  vSeed = aSeed;
  vec3 p = aBase;
  p.y += life * 0.95;
  float ang = aSeed * 6.283 + life * 5.0 * aSign + uTime * 0.25;
  float rad = 0.05 + life * 0.34;
  p.x += cos(ang) * rad;
  p.z += sin(ang) * rad;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp((18.0 + life * 28.0) * uPr * (80.0 / max(1.0, -mv.z)), 2.0, 48.0);
}
`;

export const mistFrag = /* glsl */ `
precision highp float;
varying float vLife;
varying float vSeed;
uniform float uMist;
uniform vec3 uTransmit;
uniform float uSkyDark;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float d = dot(p, p);
  if (d > 1.0) discard;
  float a = smoothstep(1.0, 0.2, d) * sin(vLife * 3.1416) * (1.0 - vLife);
  a *= uMist * 0.22 * (1.0 - uSkyDark * 0.25);
  gl_FragColor = vec4(uTransmit, a);
}
`;

export const moteVert = /* glsl */ `
uniform float uPr;
uniform float uFade;
varying float vFade;
void main() {
  vec4 mv = viewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(7.0 * uPr * (90.0 / max(1.0, -mv.z)), 1.0, 16.0);
  vFade = uFade;
}
`;

export const moteFrag = /* glsl */ `
precision highp float;
varying float vFade;
uniform vec3 uTransmit;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float d = dot(p, p);
  if (d > 1.0) discard;
  float a = smoothstep(1.0, 0.0, d) * vFade;
  gl_FragColor = vec4(uTransmit, a);
}
`;

export const ashVert = /* glsl */ `
attribute float aSeed;
attribute float aSign;
attribute vec3 aNormal;
uniform float uAge;
uniform float uDur;
uniform float uPr;
varying float vAlpha;
varying float vSeed;
void main() {
  float h = clamp(uAge / max(0.001, uDur), 0.0, 1.0);
  float spread = smoothstep(0.0, 0.32, h);
  float fall = smoothstep(0.24, 1.0, h);
  vec3 p = position + aNormal * spread * 0.32;
  vec3 root = vec3(0.02, -2.48, 0.02);
  float ang = h * 8.0 * aSign + aSeed * 6.28318;
  float rad = mix(0.42, 0.02, fall);
  p = mix(p, root, fall);
  p.x += cos(ang) * rad;
  p.z += sin(ang) * rad;
  p.y += sin(h * 14.0 + aSeed * 9.0) * 0.06 * (1.0 - fall);
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp((4.0 + aSeed * 6.0) * uPr * (140.0 / max(1.0, -mv.z)), 1.0, 14.0);
  vAlpha = sin(clamp(h, 0.0, 1.0) * 3.14159) * smoothstep(0.0, 0.05, h);
  vSeed = aSeed;
}
`;

export const ashFrag = /* glsl */ `
precision highp float;
varying float vAlpha;
varying float vSeed;
uniform vec3 uTransmit;
uniform vec3 uRim;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float d = dot(p, p);
  if (d > 1.0) discard;
  vec3 col = mix(uTransmit, uRim, step(0.82, vSeed));
  float a = smoothstep(1.0, 0.1, d) * vAlpha;
  if (a < 0.02) discard;
  gl_FragColor = vec4(col, a);
}
`;

export const copyVert = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const copyFrag = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uTex;
void main() {
  gl_FragColor = texture2D(uTex, vUv);
}
`;

export const brightFrag = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform float uThreshold;
void main() {
  vec3 c = texture2D(uTex, vUv).rgb;
  float l = max(c.r, max(c.g, c.b));
  gl_FragColor = vec4(max(c - vec3(uThreshold), 0.0) * smoothstep(uThreshold, uThreshold + 0.35, l + 0.2), 1.0);
}
`;

export const blurFrag = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uDir;
void main() {
  vec3 s = texture2D(uTex, vUv).rgb * 0.227;
  s += texture2D(uTex, vUv + uDir * 1.4).rgb * 0.194;
  s += texture2D(uTex, vUv - uDir * 1.4).rgb * 0.194;
  s += texture2D(uTex, vUv + uDir * 3.2).rgb * 0.122;
  s += texture2D(uTex, vUv - uDir * 3.2).rgb * 0.122;
  s += texture2D(uTex, vUv + uDir * 5.4).rgb * 0.07;
  s += texture2D(uTex, vUv - uDir * 5.4).rgb * 0.07;
  gl_FragColor = vec4(s, 1.0);
}
`;

export const compFrag = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uScene;
uniform sampler2D uBloomA;
uniform sampler2D uBloomB;
uniform float uGlow;
uniform float uExposure;
uniform float uVignette;
void main() {
  vec3 scene = texture2D(uScene, vUv).rgb;
  vec3 bloom = texture2D(uBloomA, vUv).rgb * 0.65 + texture2D(uBloomB, vUv).rgb * 0.85;
  vec3 col = scene + bloom * uGlow;
  float expo = mix(0.55, 1.9, uExposure);
  col *= expo;
  col = col / (1.0 + col * 0.42);
  vec2 q = vUv - 0.5;
  float vig = smoothstep(0.95, 0.25, length(q * vec2(1.05, 1.15)));
  col *= mix(0.62, 1.0, mix(1.0, vig, uVignette));
  col = pow(max(col, 0.0), vec3(0.4545));
  gl_FragColor = vec4(col, 1.0);
}
`;
