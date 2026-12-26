/**
 * V2 呼吸星尘与落水涟漪
 *
 * 呼吸时从花冠边缘抖落的星尘：每拍只落 1~2 颗，沿重力弧线落向水面，触水后
 * 扩散出一圈微弱涟漪。全部在顶点着色器中按时间计算，不占用 CPU；绘制只有一次。
 */
var Kd = __roseShaders.Kd
var Kf = __roseShaders.Kf
function Ddust(e) {
  let t = 5927,
    i = () => (t = (t * 16807) % 2147483647) / 2147483647,
    p = [],
    g = []
  // 0/1：呼吸落尘（每槽一颗落尘 + 一圈涟漪）；2/3：点按抖落（两颗落尘 + 两圈涟漪）
  for (let s = 0; s < 4; s++) {
    let r = i()
    ;(p.push(s, s, s), g.push(s, r, 0))
    ;(p.push(s, s, s), g.push(s, r, 1))
  }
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
