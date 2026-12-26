#!/usr/bin/env node
/**
 * 把 `GITHUB_PAGES=1 npm run build:pages` 的产物（.output/public）合成一个可单独发布的 HTML。
 * 琴声可用 --audio-url 指向一个可跨域读取的地址；不传则仍按 __ROSE_ASSET_BASE__ 相对路径读取。
 *
 *   GITHUB_PAGES=1 npm run build:pages
 *   node scripts/build-single.mjs --audio-url https://.../rose-keys.mp3 --out dist-single/stellar-rose.html
 */
import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const pub = path.join(root, '.output/public')
const args = process.argv.slice(2)
const arg = (name) => {
  const i = args.indexOf(name)
  return i >= 0 ? args[i + 1] : undefined
}
const audioUrl = arg('--audio-url') || ''
const out = path.resolve(root, arg('--out') || 'dist-single/stellar-rose.html')

const read = (file) => fs.readFileSync(path.join(pub, file), 'utf8')
const inline = (code) => {
  if (/<\/script/i.test(code)) throw new Error('脚本里出现 </script，无法内联')
  return code
}

let html = read('pages/index.html')
// 资源文件名带内容哈希，每次构建都会变，这里按模式从 HTML 里取
const jsTag = html.match(/<script type="module" crossorigin src="(\/assets\/index-[^"]+\.js)"><\/script>/)
const cssTag = html.match(/<link rel="stylesheet" crossorigin href="(\/assets\/index-[^"]+\.css)">/)
if (!jsTag || !cssTag) throw new Error('找不到 bundle 的 script/link 标签')
const css = read(cssTag[1].replace(/^\//, ''))
const react = inline(read(jsTag[1].replace(/^\//, '')))
const kernel = inline(read('kernel/rose-stage.rebuilt.js'))
const icon = 'data:image/svg+xml,' + encodeURIComponent(fs.readFileSync(path.join(root, 'public/kernel/rose-icon.svg'), 'utf8').trim())
const favicon = 'data:image/svg+xml,' + encodeURIComponent(fs.readFileSync(path.join(root, 'public/favicon.svg'), 'utf8').trim())
const bootSrc = read('kernel/boot.js')
if (!/base\s*\+\s*'kernel\/rose-icon\.svg/.test(bootSrc)) throw new Error('boot.js 里的图标地址写法变了，需要同步 build-single')
const boot = inline(bootSrc.replace(/base\s*\+\s*'kernel\/rose-icon\.svg/, () => `${JSON.stringify(icon)} + '`))

const replaceOnce = (from, to) => {
  if (!html.includes(from)) throw new Error('找不到片段：' + from)
  html = html.replace(from, () => to)
}
replaceOnce('<link rel="icon" type="image/svg+xml" href="/favicon.svg" />', `<link rel="icon" type="image/svg+xml" href="${favicon}" />`)
replaceOnce('<link rel="preload" href="/kernel/rose-stage.rebuilt.js" as="script" />', '')
// 原来是 head 里的 defer 外链；内联后要放到 body 末尾，保证 document.body 已存在
replaceOnce('<script src="/kernel/rose-stage.rebuilt.js" defer></script>', '')
replaceOnce('<script src="/kernel/boot.js" defer></script>', '')
replaceOnce(jsTag[0], '')
replaceOnce(cssTag[0], '')
const scripts = [
  `<script>\n${kernel}\n</script>`,
  `<script>\nwindow.__ROSE_AUDIO_URL__ = ${JSON.stringify(audioUrl)};\n${boot}\n</script>`,
  `<script type="module">\n${react}\n</script>`,
].join('\n')
replaceOnce('</body>', `${scripts}\n</body>`)
replaceOnce('</head>', `<style>\n${css}\n</style>\n</head>`)

fs.mkdirSync(path.dirname(out), { recursive: true })
fs.writeFileSync(out, html)
console.log(`单文件已生成：${path.relative(root, out)} (${(Buffer.byteLength(html) / 1024).toFixed(0)} KB)`)
