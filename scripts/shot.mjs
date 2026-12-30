/**
 * 从多个机位给一个 Cesium 功能截图，用来检查画面。先运行 npm run dev，再运行：
 *   node scripts/shot.mjs clouds docs/upgrade/shots/clouds.json
 * 截图在 .smoke/<功能id>-<机位名>.png。机位字段：name、lng、lat、height（椭球高）或 above（离地高）、heading、pitch、params、ui。
 */
import { mkdirSync, readFileSync } from 'node:fs'
import { chromium } from 'playwright'

const [id, file] = process.argv.slice(2)
const shots = JSON.parse(readFileSync(file, 'utf8'))
mkdirSync('.smoke', { recursive: true })
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: Number(process.env.SHOT_WIDTH ?? 1280), height: Number(process.env.SHOT_HEIGHT ?? 720) } })
page.setDefaultTimeout(180000)
page.on('pageerror', (error) => console.log('页面报错', error.message.slice(0, 600)))
page.on('console', (entry) => { if (entry.type() === 'error') console.log('控制台报错', entry.text().slice(0, 600)) })
await page.goto(process.env.SHOT_URL ?? 'http://localhost:5173/')
await page.waitForFunction(() => window.__lab)
await page.evaluate((id) => __lab.open(id, 0), id)
console.log(await page.evaluate(() => `${__lab.status.value} ${__lab.message.value}`))
for (const shot of shots) {
  await page.evaluate(async (s) => {
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
    const radians = (degrees) => (degrees * Math.PI) / 180
    document.querySelector('.chrome').style.visibility = s.ui ? '' : 'hidden'
    for (const [key, value] of Object.entries(s.params ?? {})) __lab.setParam(key, value)
    const { camera, scene } = (await __lab.getStage('cesium')).viewer
    const settle = async () => {
      const end = performance.now() + 60000
      let since = performance.now()
      while (performance.now() - since < 3000 && performance.now() < end) {
        await wait(300)
        if (!scene.globe.tilesLoaded) since = performance.now()
      }
    }
    const move = (height) => camera.setView({
      destination: scene.globe.ellipsoid.cartographicToCartesian({ longitude: radians(s.lng), latitude: radians(s.lat), height }),
      orientation: { heading: radians(s.heading ?? 0), pitch: radians(s.pitch ?? -20), roll: 0 },
    })
    if (s.lng !== undefined) {
      move(s.height ?? 3000)
      await settle()
      if (s.above !== undefined) move((scene.globe.getHeight(camera.positionCartographic) ?? 0) + s.above)
    }
    await settle()
    await wait(2500)
  }, shot)
  await page.screenshot({ path: `.smoke/${id}-${shot.name}.png` })
  console.log(`.smoke/${id}-${shot.name}.png`)
}
await browser.close()
