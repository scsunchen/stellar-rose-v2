/**
 * V2 呼吸星尘与落水涟漪
 *
 * 呼吸时从花冠边缘抖落的细小星尘，沿重力弧线落向水面，触水后扩散出一圈
 * 微弱涟漪。全部在顶点着色器中按时间计算，不占用 CPU；绘制只有一次。
 */
var Kd = __roseShaders.Kd
var Kf = __roseShaders.Kf
function Ddust(e) {
  let t = 5927,
    i = () => (t = (t * 16807) % 2147483647) / 2147483647,
    p = [],
    g = []
  for (let s = 0; s < 270; s++) (p.push(i(), i(), i()), g.push(i(), i(), 0))
  for (let s = 0; s < 22; s++) (p.push(i(), i(), i()), g.push(i(), i(), 1))
  let o = new At()
  ;(o.setAttribute("position", new Je(p, 3)), o.setAttribute("grain", new Je(g, 3)))
  let l = new ra(
    o,
    new mt({
      uniforms: { ...e, waterLevel: { value: Wt } },
      vertexShader: Kd,
      fragmentShader: Kf,
      transparent: !0,
      depthWrite: !1,
      blending: Ti,
      toneMapped: !1,
    }),
  )
  return ((l.frustumCulled = !1), (l.renderOrder = 4), l)
}
