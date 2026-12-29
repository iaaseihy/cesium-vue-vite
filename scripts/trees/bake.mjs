/**
 * 重新生成 public/textures/forest/ 和 src/cesium/features/forest/catalog.ts。平时不用运行，只有想换树种或调树形时才需要。
 * ez-tree 只在烘焙时使用，不进项目依赖：
 *   npm i --no-save @dgreenheck/ez-tree@1.1.0
 *   node scripts/trees/bake.mjs
 */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'vite'
import { chromium } from 'playwright'

const library = 'node_modules/@dgreenheck/ez-tree'
const output = 'public/textures/forest'
const inline = (file, type) => `data:image/${type};base64,${readFileSync(`${library}/src/lib/assets/${file}`).toString('base64')}`
const pick = (names, make) => Object.fromEntries(names.map((name) => [name, make(name)]))
const sources = {
  leaves: pick(['ash', 'aspen', 'oak', 'pine'], (name) => inline(`leaves/${name}_color.png`, 'png')),
  bark: pick(['oak', 'pine', 'birch'], (name) => inline(`bark/${name}_color_1k.jpg`, 'jpeg')),
}

const server = await createServer({ configFile: false, root: '.', server: { port: 4401, strictPort: true }, optimizeDeps: { entries: ['scripts/trees/bake.html'] } })
await server.listen()
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const page = await browser.newPage()
page.setDefaultTimeout(0)
page.on('pageerror', (error) => console.error(error.message))
page.on('console', (entry) => console.log(entry.text().slice(0, 300)))
await page.goto('http://localhost:4401/scripts/trees/bake.html')
await page.waitForFunction(() => window.loaded)
const { catalog, files } = await page.evaluate((input) => window.bake(input), sources)
await browser.close()
await server.close()

mkdirSync(output, { recursive: true })
for (const [name, data] of Object.entries(files)) {
  writeFileSync(`${output}/${name}`, Buffer.from(data, 'base64'))
  console.log(name, Math.round((data.length * 0.75) / 1024), 'KB')
}
copyFileSync(`${library}/LICENSE`, `${output}/LICENSE.txt`)
const fields = (object) => Object.entries(object).map(([k, v]) => `${k}: ${typeof v === 'string' ? `'${v}'` : v}`).join(', ')
const entry = ({ near, middle, ...size }) => `  {\n    ${fields(size)},\n    near: { ${fields(near)} },\n    middle: { ${fields(middle)} },\n  },\n`
writeFileSync('src/cesium/features/forest/catalog.ts', `/** 由 scripts/trees/bake.mjs 生成，不要手改。顺序就是树种编号；height 树高，radius 远景贴图半径，crown 树冠半径，单位米。 */
export const CATALOG = [\n${catalog.map(entry).join('')}] as const\n`)
