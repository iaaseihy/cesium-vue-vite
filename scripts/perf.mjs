/** npm run build && node scripts/perf.mjs medium clouds ocean forest。需要本机安装 Chrome 和可用的硬件加速。 */
import { chromium } from 'playwright'
import { preview } from 'vite'

const [quality = 'medium', ...ids] = process.argv.slice(2)
if (!['low', 'medium', 'high'].includes(quality)) throw new Error('画质须为 low、medium 或 high')
const server = await preview({ preview: { port: 4200, strictPort: true } })
const args = ['--enable-gpu', '--window-size=1920,1080']
if (process.platform === 'darwin') args.push('--use-angle=metal')
let browser
try {
  browser = await chromium.launch({ channel: 'chrome', headless: false, args })
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
  await page.goto('http://localhost:4200/')
  await page.waitForFunction(() => window.__lab)
  for (const id of ids.length ? ids : ['clouds', 'ocean', 'forest']) {
    const result = await page.evaluate(async ({ id, quality }) => {
      await __lab.open(id, 0)
      if (__lab.status.value !== 'ready') throw new Error(__lab.message.value)
      __lab.setParam('quality', quality)
      const stage = __lab.stage.value
      const { scene, terrainProvider, canvas } = stage.viewer
      if (!terrainProvider.availability) throw new Error('全球地形不可用，不能评测')
      const gl = canvas.getContext('webgl2')
      const debug = gl.getExtension('WEBGL_debug_renderer_info')
      const gpu = debug && gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)
      if (!gpu || /swiftshader|llvmpipe|software/i.test(gpu)) throw new Error(`未启用硬件加速：${gpu}`)
      const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
      const deadline = performance.now() + 120000
      await wait(3000)
      while (!scene.globe.tilesLoaded && performance.now() < deadline) await wait(500)
      if (!scene.globe.tilesLoaded) throw new Error('地形或影像仍未加载完成')
      await wait(3000)
      const start = performance.now(), first = stage.frames()
      // 平均帧率会盖住偶发卡顿，另记每帧间隔的第 95 百分位。
      const gaps = []
      let last = start
      const stop = scene.postRender.addEventListener(() => {
        const now = performance.now()
        gaps.push(now - last)
        last = now
      })
      await wait(15000)
      stop()
      const fps = (stage.frames() - first) * 1000 / (performance.now() - start)
      const p95 = gaps.sort((a, b) => a - b)[Math.floor(gaps.length * 0.95)]
      return { gpu, buffer: `${canvas.width}×${canvas.height}`, fps: Number(fps.toFixed(1)), p95: Number(p95.toFixed(1)) }
    }, { id, quality })
    console.log(JSON.stringify({ id, quality, ...result }))
    if (result.fps < 55 || (quality === 'medium' && result.buffer !== '1920×1080')) process.exitCode = 1
  }
} finally {
  await browser?.close()
  await server.close()
}
