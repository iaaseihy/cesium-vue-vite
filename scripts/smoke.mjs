/**
 * 冒烟测试：逐个打开功能，断言能就绪、每个参数取到极值都不报错、退出后场景恢复原样。
 * 用法：npm run build && npm run smoke [-- 功能id ...]
 */
import { mkdirSync } from 'node:fs'
import { preview } from 'vite'
import { chromium } from 'playwright'

const requested = process.argv.slice(2)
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
await page.evaluate(async () => { const { entities } = (await __lab.getStage('cesium')).viewer; entities.remove(entities.add({})) })
await page.waitForTimeout(6000)

const all = await page.evaluate(() => __lab.features.map(({ id, block }) => ({ id, block })))
const targets = requested.length ? requested.map((id) => all.find((item) => item.id === id) ?? { id, block: '未知' }) : all
const duplicated = all.filter((item, index) => all.findIndex((other) => other.id === item.id) !== index)
if (duplicated.length) throw new Error(`功能 id 重复：${duplicated.map((item) => item.id)}`)

let failed = 0
for (const { id, block } of targets) {
  errors = []
  const problems = await page.evaluate(async ({ id, block }) => {
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
    const settle = async () => { __lab.close(); await wait(300) }
    await settle()
    const stage = block === 'pages' ? undefined : await __lab.getStage(block)
    // Three.js 首次用到某些能力时会创建常驻的内部资源，先完整进出一次再取基准。
    if (block === 'three') { await __lab.open(id, 0); await wait(1500); await settle() }
    window.__before = stage?.census() ?? {}
    await __lab.open(id, 0)
    if (__lab.status.value !== 'ready') return [`状态为 ${__lab.status.value}：${__lab.message.value}`]
    await wait(2500)
    const end = performance.now() + 20000
    while (block === 'cesium' && performance.now() < end && !stage.viewer.scene.globe.tilesLoaded) await wait(300)
    return []
  }, { id, block })
  await page.screenshot({ path: `.smoke/${id}.png` })
  if (!problems.length) {
    problems.push(...await page.evaluate(async (block) => {
      const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
      const extremes = { text: () => ['西湖 01', ''], range: (s) => [s.min, s.max], toggle: (s) => [!s.default], select: (s) => s.options.map((o) => o.value), color: () => ['#ff0000'] }
      for (const [key, spec] of Object.entries(__lab.active.value.params ?? {})) {
        for (const value of [...extremes[spec.type](spec), spec.default]) { __lab.setParam(key, value); await wait(500) }
      }
      await wait(1500)
      if (__lab.message.value) return [`调整参数后报错：${__lab.message.value}`]
      __lab.close()
      await wait(500)
      if (block === 'pages') return []
      const after = (await __lab.getStage(block)).census()
      return Object.keys(after).filter((key) => after[key] !== window.__before[key]).map((key) => `退出后 ${key} 未恢复：${window.__before[key]} 变为 ${after[key]}`)
    }, block))
  }
  problems.push(...errors)
  if (problems.length) failed++
  console.log(problems.length ? `失败  ${id}\n      ${problems.join('\n      ')}` : `通过  ${id}`)
}
await browser.close()
await server.close()
console.log(`\n${targets.length - failed}/${targets.length} 通过，截图在 .smoke/`)
process.exit(failed ? 1 : 0)
