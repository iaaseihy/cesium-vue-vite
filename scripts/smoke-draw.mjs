/** 圈选交互测试：真实鼠标圈一块地，断言读数变化，并断言绘制中途切换功能不残留。 */
import { preview } from 'vite'
import { chromium } from 'playwright'

const server = await preview({ preview: { port: 4198, strictPort: true } })
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
page.setDefaultTimeout(120000)
const errors = []
page.on('pageerror', (error) => errors.push(error.message))
const area = () => page.locator('dl div', { hasText: '面积' }).locator('dd').innerText()
const problems = []

await page.goto('http://localhost:4198/#/f/terrain-cut')
await page.getByRole('button', { name: '圈选范围' }).waitFor()
await page.waitForTimeout(6000)
const before = await area()
await page.getByRole('button', { name: '圈选范围' }).click()
for (const [x, y] of [[480, 330], [680, 330], [680, 470], [480, 470]]) { await page.mouse.click(x, y); await page.waitForTimeout(700) }
await page.mouse.click(480, 470, { button: 'right' })
await page.waitForFunction((old) => [...document.querySelectorAll('dl div')].some((n) => n.textContent.includes('面积') && !n.textContent.includes(old)), before).catch(() => problems.push('圈选后面积没有变化'))
const after = await area()

const slider = page.locator('#param-offset')
await slider.fill('40')
await page.waitForTimeout(600)
await page.getByRole('button', { name: '挖填平衡' }).click()
if (await slider.inputValue() !== '0') problems.push('挖填平衡后滑块没有回到 0')

await page.getByRole('button', { name: '圈选范围' }).click()
if (await page.getByRole('button', { name: '圈选范围' }).isEnabled()) problems.push('绘制过程中仍可重复点击圈选')
await page.mouse.click(500, 350)
await page.keyboard.press('Escape')
await page.waitForTimeout(400)
if (!await page.getByRole('button', { name: '圈选范围' }).isEnabled()) problems.push('Esc 没有取消绘制')

await page.getByRole('button', { name: '圈选范围' }).click()
await page.mouse.click(500, 350)
await page.getByRole('link', { name: '全球体积云' }).click()
await page.waitForTimeout(4000)
const leftover = await page.evaluate(() => __lab.stage.value.viewer.dataSources.length)
if (leftover) problems.push(`绘制中途切换后残留 ${leftover} 个数据源`)
problems.push(...errors)
console.log(problems.length ? `失败  圈选\n      ${problems.join('\n      ')}` : `通过  圈选（面积 ${before} 变为 ${after}）`)
await browser.close()
await server.close()
process.exit(problems.length ? 1 : 0)
