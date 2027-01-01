/**
 * 从多个机位给一个 Cesium 功能截图，用来检查画面。先运行 npm run dev，再运行：
 *   node scripts/shot.mjs clouds docs/upgrade/shots/clouds.json
 * 截图在 .smoke/<功能id>-<机位名>.png。机位字段：name、lng、lat、height（椭球高）或 above（离地高）、heading、pitch、params、ui。
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'

const TIMEOUT = 60000
const [id, file] = process.argv.slice(2)
const shots = JSON.parse(readFileSync(file, 'utf8'))
mkdirSync('.smoke', { recursive: true })
const pathFor = (shot) => `.smoke/${id}-${shot.name}.png`
for (const shot of shots) rmSync(pathFor(shot), { force: true })

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
try {
  const page = await browser.newPage({ viewport: { width: Number(process.env.SHOT_WIDTH ?? 1280), height: Number(process.env.SHOT_HEIGHT ?? 720) } })
  page.setDefaultTimeout(180000)
  const problems = []
  const report = (type, message) => {
    const problem = `${type} ${message.slice(0, 600)}`
    problems.push(problem)
    console.log(problem)
  }
  page.on('pageerror', (error) => report('页面报错', error.message))
  page.on('console', (entry) => { if (entry.type() === 'error') report('控制台报错', entry.text()) })
  await page.goto(process.env.SHOT_URL ?? 'http://localhost:5173/')
  await page.waitForFunction(() => window.__lab)
  await page.evaluate((id) => __lab.open(id, 0), id)
  console.log(await page.evaluate(() => `${__lab.status.value} ${__lab.message.value}`))
  await page.evaluate(() => {
    if (__lab.status.value !== 'ready') throw new Error(`加载失败：${__lab.message.value}`)
    if (!__lab.stage.value?.viewer?.terrainProvider?.availability) throw new Error('全球地形没有加载')
  })
  for (const shot of shots) {
    await page.evaluate(async ({ s, timeout }) => {
      const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
      const radians = (degrees) => (degrees * Math.PI) / 180
      document.querySelector('.chrome').style.visibility = s.ui ? '' : 'hidden'
      for (const [key, value] of Object.entries(s.params ?? {})) __lab.setParam(key, value)
      const { camera, scene } = (await __lab.getStage('cesium')).viewer
      const settle = async () => {
        const end = performance.now() + timeout
        let since = performance.now()
        while (performance.now() - since < 3000 && performance.now() < end) {
          await wait(300)
          if (!scene.globe.tilesLoaded) since = performance.now()
        }
        if (performance.now() - since < 3000) throw new Error('地形或影像 60 秒内没有加载完')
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
    }, { s: shot, timeout: TIMEOUT })
    if (problems.length) throw new Error(problems.join('\n'))
    const image = await page.screenshot()
    if (problems.length) throw new Error(problems.join('\n'))
    writeFileSync(pathFor(shot), image)
    console.log(pathFor(shot))
  }
} finally {
  await browser.close()
}
