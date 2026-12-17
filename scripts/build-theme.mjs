// 把 `vite build --mode theme` 的产物组装成可安装的兰空主题：release/leaf/
//   LeafTheme.php  views/index.blade.php  assets/  manifest.json  README.md  screenshot.png
import {cpSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync} from 'node:fs'
import {dirname, join} from 'node:path'
import {fileURLToPath} from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist-theme')
const out = join(root, 'release', 'leaf')

if (!existsSync(join(dist, 'index.html'))) {
  console.error('dist-theme/index.html 不存在，请先执行 vite build --mode theme --outDir dist-theme')
  process.exit(1)
}

rmSync(out, {recursive: true, force: true})
mkdirSync(join(out, 'views'), {recursive: true})

// 入口页面：Vite 已把 .env.theme 中的 Blade 表达式写进 index.html
writeFileSync(join(out, 'views', 'index.blade.php'), readFileSync(join(dist, 'index.html')))
// 静态资源：程序启用主题时会把 public/assets 链接到主题的 assets 目录
cpSync(join(dist, 'assets'), join(out, 'assets'), {recursive: true})

for (const file of ['LeafTheme.php', 'manifest.json', 'README.md', 'screenshot.png']) {
  const src = join(root, 'theme', file)
  if (existsSync(src)) cpSync(src, join(out, file))
}

console.log('主题已生成：release/leaf')
