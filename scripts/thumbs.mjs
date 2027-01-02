/**
 * 生成功能列表里的缩略图。先运行 npm run dev，再运行：
 *   npm run thumbs            全部重拍
 *   npm run thumbs -- clouds  只拍指定功能
 * 只在截图时隐藏版权标识，页面上的必须保留。
 */
import { writeFileSync } from 'node:fs'
import { chromium } from 'playwright'

const TIMEOUT = 150000
const WIDTH = 288, HEIGHT = 160
const viewport = { width: 1080, height: 600 }
const base = process.env.THUMBS_URL ?? 'http://localhost:5173/'
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport })
page.setDefaultTimeout(180000)
const problems = []
page.on('pageerror', (error) => problems.push(`页面报错 ${error.message.slice(0, 600)}`))
page.on('console', (entry) => { if (entry.type() === 'error') problems.push(`控制台报错 ${entry.text().slice(0, 600)}`) })
await page.goto(base)
await page.waitForFunction(() => window.__lab?.features)
// 画布的可见性写在元素的 style 上，这里必须用 display 才能盖过。
await page.addStyleTag({ content: '.credits { display: none !important } .chrome > :not(.page) { visibility: hidden !important }' })

const all = await page.evaluate(() => __lab.features.map(({ id, block }) => ({ id, block })))
const wanted = process.argv.slice(2)
let failed = 0
for (const { id, block } of all.filter((item) => !wanted.length || wanted.includes(item.id))) {
  problems.length = 0
  const error = await page.evaluate(async (id) => {
    window.__unpin?.()
    delete window.__unpin
    await __lab.open(id, 0)
    if (__lab.status.value !== 'ready') return __lab.message.value || '加载失败'
    const feature = __lab.active.value
    if (id === 'forest') __lab.setParam('hour', 15) // 下午光从镜头背后来，树冠才亮
    if (feature.thumbView) {
      const { camera, scene } = __lab.stage.value.viewer
      const radians = (degrees) => (degrees * Math.PI) / 180
      const { lng, lat, height, heading, pitch } = feature.thumbView
      const pin = () => camera.setView({
        destination: scene.globe.ellipsoid.cartographicToCartesian({ longitude: radians(lng), latitude: radians(lat), height }),
        orientation: { heading: radians(heading), pitch: radians(pitch), roll: 0 },
      })
      window.__unpin = scene.preRender.addEventListener(pin)
      pin()
    }
    // 在光带接近终点时暂停，避免缩小后只看得见出发城市。
    if (id === 'arc-lines') {
      await new Promise((resolve) => setTimeout(resolve, 1700))
      __lab.setParam('speed', 0)
    }
  }, id)
  if (error) {
    console.log(`失败  ${id}：${error}`)
    failed++
    continue
  }
  let clip = { x: 0, y: 0, ...viewport }
  if (block === 'pages') {
    const card = page.locator('.page .panel').first()
    await card.waitFor()
    const box = await card.boundingBox()
    const height = box.height + 48, width = (height * WIDTH) / HEIGHT
    clip = { x: box.x + box.width / 2 - width / 2, y: box.y - 24, width, height }
  } else {
    // tilesLoaded 会在两批瓦片之间短暂变成 true，连续保持 6 秒才算加载完。
    const loaded = await page.evaluate(async (timeout) => {
      const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
      const { globe, primitives } = __lab.stage.value?.viewer?.scene ?? {}
      const building = () => primitives && Array.from({ length: primitives.length }, (_, i) => primitives.get(i))
        .some((item) => item.show !== false && item.tilesLoaded === false)
      const end = performance.now() + timeout
      let since = performance.now()
      while (performance.now() - since < 6000) {
        await wait(300)
        if (globe?.tilesLoaded === false || building()) since = performance.now()
        if (performance.now() > end) return false
      }
      return true
    }, TIMEOUT)
    if (!loaded) problems.push('地形、影像或建筑 150 秒内没有加载完')
  }
  if (problems.length) {
    console.log(`失败  ${id}：${problems.join('\n')}`)
    failed++
    continue
  }
  const shot = (await page.screenshot({ type: 'png', clip })).toString('base64')
  const { data, deviation } = await page.evaluate(async ({ shot, WIDTH, HEIGHT }) => {
    const image = new Image()
    image.src = `data:image/png;base64,${shot}`
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = WIDTH
    canvas.height = HEIGHT
    const context = canvas.getContext('2d')
    context.imageSmoothingQuality = 'high'
    const width = Math.min(image.width, (image.height * WIDTH) / HEIGHT), height = (width * HEIGHT) / WIDTH
    context.drawImage(image, (image.width - width) / 2, (image.height - height) / 2, width, height, 0, 0, WIDTH, HEIGHT)
    const { data } = context.getImageData(0, 0, WIDTH, HEIGHT)
    const light = Array.from({ length: WIDTH * HEIGHT }, (_, i) => data[i * 4] * 0.3 + data[i * 4 + 1] * 0.59 + data[i * 4 + 2] * 0.11)
    const mean = light.reduce((sum, value) => sum + value, 0) / light.length
    return {
      data: canvas.toDataURL('image/webp', 0.84).split(',')[1],
      deviation: Math.sqrt(light.reduce((sum, value) => sum + (value - mean) ** 2, 0) / light.length),
    }
  }, { shot, WIDTH, HEIGHT })
  const file = `src/${block === 'pages' ? 'pages' : `${block}/features`}/${id}/thumb.webp`
  const bytes = Buffer.from(data, 'base64')
  const problem = problems.join('\n') || (deviation < 6 ? '画面空白' : bytes.length > 25000 ? '超过 25 KB' : '')
  if (problem) failed++
  else writeFileSync(file, bytes)
  console.log(`${problem ? `失败（${problem}）` : '已生成'}  ${file}  ${(bytes.length / 1024).toFixed(1)} KB  明暗差 ${deviation.toFixed(1)}`)
}
await browser.close()
process.exit(failed ? 1 : 0)
