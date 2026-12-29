/**
 * 冒烟测试：逐个打开功能，断言能就绪、每个参数取到极值都不报错、退出后场景恢复原样。
 * 用法：npm run build && npm run smoke [-- 功能id ...]
 */
import { mkdirSync, readdirSync } from 'node:fs'
import { preview } from 'vite'
import { chromium } from 'playwright'

const requested = process.argv.slice(2)
const ids = requested.length ? requested : readdirSync('src/features')
mkdirSync('.smoke', { recursive: true })
const server = await preview({ preview: { port: 4199, strictPort: true } })
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
page.setDefaultTimeout(120000)
let errors = []
page.on('pageerror', (error) => errors.push(error.message))
page.on('console', (entry) => { if (entry.type() === 'error' && !entry.text().startsWith('Failed to load resource')) errors.push(entry.text().slice(0, 600)) })

await page.goto('http://localhost:4199/')
await page.waitForFunction(() => window.__lab)
// Cesium 在首次添加实体时才创建内部图元集合，先触发一次，避免被误判为泄漏。
await page.evaluate(() => { const { entities } = __lab.viewer; entities.remove(entities.add({})) })
await page.waitForTimeout(6000)

let failed = 0
for (const id of ids) {
  errors = []
  const problems = await page.evaluate(async (id) => {
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
    __lab.close()
    await wait(300)
    const before = __lab.census()
    await __lab.open(id, 0)
    if (__lab.status.value !== 'ready') return [`状态为 ${__lab.status.value}：${__lab.message.value}`]
    const end = performance.now() + 20000
    await wait(2500)
    while (performance.now() < end && !__lab.viewer.scene.globe.tilesLoaded) await wait(300)
    window.__before = before
    return []
  }, id)
  await page.screenshot({ path: `.smoke/${id}.png` })
  if (!problems.length) {
    problems.push(...await page.evaluate(async () => {
      const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
      const extremes = { range: (s) => [s.min, s.max], toggle: (s) => [!s.default], select: (s) => s.options.map((o) => o.value), color: () => ['#ff0000'] }
      for (const [key, spec] of Object.entries(__lab.active.value.params ?? {})) {
        for (const value of [...extremes[spec.type](spec), spec.default]) { __lab.setParam(key, value); await wait(500) }
      }
      await wait(1500)
      if (__lab.message.value) return [`调整参数后报错：${__lab.message.value}`]
      __lab.close()
      await new Promise((resolve) => setTimeout(resolve, 500))
      const after = __lab.census()
      return Object.keys(after).filter((key) => after[key] !== window.__before[key]).map((key) => `退出后 ${key} 未恢复：${window.__before[key]} 变为 ${after[key]}`)
    }))
  }
  problems.push(...errors)
  if (problems.length) failed++
  console.log(problems.length ? `失败  ${id}\n      ${problems.join('\n      ')}` : `通过  ${id}`)
}
await browser.close()
await server.close()
console.log(`\n${ids.length - failed}/${ids.length} 通过，截图在 .smoke/`)
process.exit(failed ? 1 : 0)
