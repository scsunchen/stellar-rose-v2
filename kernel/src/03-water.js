/**
 * 水面、倒影与水晶底座
 *
 * 来源：vendor/rose-stage.js 的共享闭包；保留压缩符号以便回溯。
 * 本文件由 scripts/build-kernel.mjs 按顺序拼回同一闭包，不是独立 ESM。
 */
function Iv(e) {
  let t = new Uint8Array(16384)
  for (let r = 0; r < t.length; r++) t[r] = e() * 256
  let i = new en(t, 128, 128, Hn)
  return (
    (i.wrapS = i.wrapT = gr),
    (i.minFilter = hi),
    (i.magFilter = wt),
    (i.generateMipmaps = !0),
    (i.needsUpdate = !0),
    i
  )
}
var Uv = __roseShaders.Uv
var Dc = __roseShaders.Dc
var Ov =
  Dc +
  __roseShaders.Wv
var Fv =
  Dc +
  "uniform vec3 lamp,warmLamp;uniform sampler2D backplate;uniform vec2 resolution;varying vec3 crystal;varying vec2 facet;float a(float d,float width){float x=d/width;return 1./(1.+x*x);}void main(){vec3 b=reflectedEdge();float e=haze();float f=crystal.x,height=crystal.y,seed=crystal.z;vec3 n=normalize(cross(dFdx(-eye),dFdy(-eye)));vec3 g=normalize(eye);vec3 h=reflect(-g,n);float i=pow(1.-clamp(dot(g,n),0.,1.),3.);float j=.92-.46*i;vec2 uv=gl_FragCoord.xy/resolution;vec2 k=(refract(-g,n,.657)+g).xy*vec2(resolution.y/resolution.x,1.);float l=(.048+.035*f)*(1.-.46*height);vec3 m=texture2D(backplate,clamp(uv+k*l,.002,.998)).rgb;vec3 o=texture2D(backplate,clamp(uv-k*.036-vec2(0.,.033*height),.002,.998)).rgb;float p=noiseAt(world.xz*6.1+world.y*vec2(3.2,1.9));float q=height+world.x*.61-world.z*.45+seed*.73+.11*p;float r=a(fract(q)-.42,.059)+.39*a(fract(q)-.54,.025);vec3 s=mix(vec3(.73,.61,.91),vec3(.52,.78,.96),seed);s+=.28*(petalTint-vec3(40.,91.,218.)/255.);float t=a(h.y-.46-.27*h.x,.15);float u=facet.x;float v=1.-smoothstep(0.,max(.012,.87*fwidth(facet.y)),abs(facet.y));float w=a(dot(h,vec3(.58,.41,-.67))+.13,.14);float A=smoothstep(-.7,.82,h.x+.21*h.z);vec3 c=mix(m,o,.21+.47*r)*s*j*(.48+.57*A);float B=pow(max(0.,dot(h,lamp)),26.);float C=pow(max(0.,dot(h,warmLamp)),36.);vec3 D=s*(.05+.115*p+.17*r+.19*t);D+=vec3(.79,.95,1.)*(.48*B+.35*i+.22*w+.16*r*t);float E=pow(.5+.5*sin(seed*8.1+height*5.6+time*.62),5.);D+=b*(.56*C+.18*a(h.x-.48*h.y-.43,.055));D+=mix(s,b,.53+.42*warmLamp.x)*(u*(.14+.53*E)+v*(.14+.28*A));D+=b*max(facet.y,0.)*(.22+.52*E);c+=D*(.36+.59*height+.18*f)*light*(1.+.12*peak);c*=.67+.33*smoothstep(-.07,.24,height);c=mix(c,horizonTint()*light,.51*e);if(height<0.)discard;c*=mix(vec3(1.),vec3(.85,.79,.68),grade);gl_FragColor=vec4(c,(1.-e*e)*(.83+.15*i)*smoothstep(1.16,2.09,birth)*(1.-smoothstep(.39,.86,dissolve)));}"
var Bv = __roseShaders.Bv
function zv(e) {
  let t = [],
    i = [],
    r = [],
    a = [],
    n = [],
    s = Math.PI * 2
  function o(d, u, p, m, _, g) {
    let f = e() * s,
      E = g * m,
      b = (e() - 0.5) * 0.28 * m,
      y = 0.62 + 0.36 * e(),
      T = [],
      A = [],
      v = [],
      M = [],
      C = e(),
      B = 0.1 + 0.31 * e(),
      L = (e() - 0.5) * 0.23
    for (let j = 0; j < 6; j++) {
      let P = f + (s * (j + 0.18 * e())) / 6,
        R = p * (0.88 + 0.22 * e())
      M.push([R * Math.cos(P), R * y * Math.sin(P)])
    }
    for (let j = 0; j < 6; j++) {
      let [P, R] = M[j],
        W = 0.57 + 0.12 * _ + 0.11 * e() + (0.063 * P) / p
      for (let I of [(j + 6 - 1) % 6, (j + 1) % 6]) {
        let J = P * 0.946 + M[I][0] * 0.054,
          k = R * 0.946 + M[I][1] * 0.054,
          X = ($, ve) => [d + J * ve + E * $, Wt + m * $, u + k * ve + b * $]
        ;(T.push(X(-0.07, 1.04)), A.push(X(W, 0.8)), v.push(X(0.97 + (L * J) / p, B)))
      }
    }
    function z(j, P, R, W, I, J, k) {
      ;(t.push(...j, ...P, ...R), r.push(W, I, W, J, W, k))
      for (let X of [j, P, R]) i.push(_, (X[1] - Wt) / m, C)
    }
    for (let j = 0; j < T.length; j++) {
      let P = (j + 1) % T.length
      for (let [R, W, I] of [
        [T, A, -1],
        [A, v, 0],
      ]) {
        let J = j % 2 === 0 ? 1 : 0
        ;(z(R[j], W[j], R[P], J, I, I + 1, I), z(W[j], W[P], R[P], J, I + 1, I + 1, I))
      }
      j > 0 && P !== 0 && z(v[0], v[P], v[j], 0, 1, 1, 1)
    }
  }
  let l = [
    [-4.73, 1.04, 0.48, 0.42, 0.26, -0.36],
    [4.86, 1.32, 0.55, 0.36, 0.17, 0.54],
    [-3.47, -1.23, 0.22, 0.65, 0.68, -0.32],
    [3.89, -1.05, 0.24, 0.91, 0.89, 0.13],
    [-5.49, -2.73, 0.42, 0.49, 0.38, 0.29],
    [5.2, -2.98, 0.38, 0.39, 0.34, 0.31],
    [-2.49, 0.64, 0.14, 0.22, 0.51, 0.23],
    [2.65, 0.21, 0.12, 0.27, 0.64, -0.19],
  ]
  for (let [d, u, p, m, _, g] of l) {
    o(d, u, p, m, _, g)
    for (let f of [-1, 1]) {
      let E = 0.48 + 0.25 * e(),
        b = f * g < 0
      o(
        d + f * p * 1.09,
        u + p * (0.13 + 0.58 * e()),
        p * E,
        m * E * (b ? 1.07 : 0.66),
        _ * 0.86,
        g * 0.5 + f * (0.29 + 0.43 * e()),
      )
    }
    for (let [f, E] of [
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ])
      (a.push(d + f * p * 3.04, Wt + 0.002, u + E * p * 1.97), n.push(f, E))
  }
  let c = new At()
  ;(c.setAttribute("position", new Je(t, 3)),
    c.setAttribute("ore", new Je(i, 3)),
    c.setAttribute("uv", new Je(r, 2)))
  let h = new At()
  return (
    h.setAttribute("position", new Je(a, 3)),
    h.setAttribute("uv", new Je(n, 2)),
    { geometry: c, shadows: h }
  )
}
function kv(e) {
  let t = 29107,
    i = () => (t = (t * 16807) % 2147483647) / 2147483647,
    r = new Wi(),
    a = {
      uniforms: { ...e, strata: { value: Iv(i) } },
      vertexShader: Uv,
      transparent: !0,
      toneMapped: !1,
    },
    n = new Ki(20, 20).rotateX(-Math.PI / 2).translate(0, Wt, 0),
    s = new Ut(n, new mt({ ...a, fragmentShader: Ov, depthWrite: !1 })),
    { geometry: o, shadows: l } = zv(i),
    c = new Ut(
      l,
      new mt({
        uniforms: { birth: e.birth, dissolve: e.dissolve },
        vertexShader:
          "varying vec2 offset;void main(){offset=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: Bv,
        transparent: !0,
        depthWrite: !1,
        toneMapped: !1,
      }),
    ),
    h = new Ut(o, new mt({ ...a, fragmentShader: Fv, defines: { MINERAL: 1 } }))
  return ((s.renderOrder = -17), (c.renderOrder = -16), (h.renderOrder = -15), r.add(s, c, h), r)
}
var lr = (...e) => new F(...e)
var gn = (e) => new Fl(e.map((t) => lr(...t)))
