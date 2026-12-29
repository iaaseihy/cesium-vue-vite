/** 跨块测试：三块之间来回切换后只有当前画布可见，并走通一次注册和登录。 */
import { preview } from 'vite'
import { chromium } from 'playwright'

const server = await preview({ preview: { port: 4197, strictPort: true } })
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
page.setDefaultTimeout(60000)
const problems = []
page.on('pageerror', (error) => problems.push(error.message))
const visible = () => page.evaluate(() => [...document.querySelectorAll('.canvas')].map((node) => getComputedStyle(node).visibility === 'visible'))
const expectVisible = async (name, expected) => {
  const actual = await visible()
  if (String(actual) !== String(expected)) problems.push(`${name}：画布可见状态应为 ${expected}，实际为 ${actual}`)
}
const ready = (id) => page.waitForFunction((id) => __lab.active.value?.id === id && __lab.status.value === 'ready', id)

// 只打开过 Cesium 时，还没创建的 Three.js 画布不能挡住地球。
const first = await browser.newPage({ viewport: { width: 1280, height: 720 } })
await first.goto('http://localhost:4197/#/f/ripple')
await first.waitForFunction(() => window.__lab?.status.value === 'ready')
if (await first.evaluate(() => document.elementFromPoint(640, 400)?.tagName) !== 'CANVAS') problems.push('地球被其他元素挡住，鼠标点不到')
await first.close()

await page.goto('http://localhost:4197/#/f/time-tunnel')
await ready('time-tunnel')
await expectVisible('Three.js', [false, true])
if (await page.evaluate(() => performance.getEntriesByType('resource').some((item) => item.name.includes('/cesium/')))) problems.push('只打开 Three.js 功能时加载了 Cesium')

await page.evaluate(() => { location.hash = '#/f/ripple' })
await ready('ripple')
await expectVisible('Cesium', [true, false])

// 连续快速切换，最后停在哪个就显示哪个。
await page.evaluate(() => { for (const id of ['time-tunnel', 'account', 'ripple', 'time-tunnel', 'account']) location.hash = `#/f/${id}` })
await ready('account')
await page.waitForTimeout(1500)
await expectVisible('通用能力', [false, false])

await page.getByRole('button', { name: '没有账号，去注册' }).click()
await page.getByLabel('邮箱').fill('demo@example.com')
await page.getByRole('button', { name: '获取验证码' }).click()
const code = (await page.getByText('演示验证码').innerText()).match(/\d{6}/)[0]
await page.locator('input[autocomplete="one-time-code"]').fill(code)
await page.getByLabel('密码', { exact: true }).fill('abcd1234')
await page.getByLabel('确认密码').fill('abcd1234')
await page.getByRole('button', { name: '注册', exact: true }).click()
await page.getByText('注册成功，请登录').waitFor()
await page.getByLabel('密码', { exact: true }).fill('wrong1234')
await page.getByRole('button', { name: '登录', exact: true }).click()
await page.getByText('邮箱或密码不正确').waitFor()
await page.getByLabel('密码', { exact: true }).fill('abcd1234')
await page.getByRole('button', { name: '登录', exact: true }).click()
await page.getByRole('heading', { name: '已登录' }).waitFor()

console.log(problems.length ? `失败  跨块切换\n      ${problems.join('\n      ')}` : '通过  跨块切换与登录注册')
await browser.close()
await server.close()
process.exit(problems.length ? 1 : 0)
