# 星河玫瑰 · React 版

React + Three.js（TanStack Start）。推到 `main` 后，GitHub Actions 会打成静态站并发布到 GitHub Pages。

仓库：[scsunchen/stellar-rose-react](https://github.com/scsunchen/stellar-rose-react)

```bash
npm install
npm run dev
```

引擎在 `src/stellar/`，页面在 `src/components/stellar-app.tsx`。Pages 构建是 `npm run build:pages`（`GITHUB_PAGES=1`），产物在 `.output/public`。
