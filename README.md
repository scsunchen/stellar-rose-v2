# 星河玫瑰 · React 版

React + Three.js（TanStack Start）。推到 `main` 后，GitHub Actions 会打成静态站并发布到 GitHub Pages。

仓库：[scsunchen/stellar-rose-v2](https://github.com/scsunchen/stellar-rose-v2)（V1 保留在 [stellar-rose-react](https://github.com/scsunchen/stellar-rose-react)）

## V2 相对 V1 的变化

- **水面压暗 + 金环提亮**：水面主色更沉、饱和度更高，基部金色反光环与涟漪更亮。
- **水面倒影**：最终合成阶段以水线为轴做近场镜像（花茎、下层花瓣、基部辉光），叠加波纹扰动与蓝调染色。
- **呼吸星尘**：新增 `kernel/src/07b-dust.js` 与 `shaders/dust.*`，呼吸时从花冠边缘抖落星尘，落水处激出一圈涟漪，全部在顶点着色器里按时间计算。
- **双击推近**：双击（鼠标双击 / 手机双击 / `Z` 键）把镜头推近花心，再双击退回，`pt.zoom` 由主循环平滑跟随。

水面片元着色器已从 `03-water.js` 的内联字符串抽到 `kernel/shaders/water.frag.glsl`，以后直接改这个文件。

```bash
npm install
npm run dev
```

引擎在 `src/stellar/`，页面在 `src/components/stellar-app.tsx`。Pages 构建是 `npm run build:pages`（`GITHUB_PAGES=1`），产物在 `.output/public`。
