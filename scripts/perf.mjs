/** npm run build && node scripts/perf.mjs medium clouds ocean forest wind。需要本机安装 Chrome 和可用的硬件加速。 */
import { chromium } from 'playwright'
import { preview } from 'vite'

const [quality = 'medium', ...ids] = process.argv.slice(2)
if (!['low', 'medium', 'high'].includes(quality)) throw new Error('画质须为 low、medium 或 high')
const size = process.env.PERF_SIZE ?? '1920x1080'
if (!/^[1-9]\d*x[1-9]\d*$/.test(size)) throw new Error('PERF_SIZE 须为宽x高，例如 2560x1440')
const [width, height] = size.split('x').map(Number)
const server = await preview({ preview: { port: 4200, strictPort: true } })
const args = ['--enable-gpu', `--window-size=${width},${height}`]
if (process.platform === 'darwin') args.push('--use-angle=metal')
let browser
try {
  browser = await chromium.launch({ channel: 'chrome', headless: false, args })
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
  await page.goto('http://localhost:4200/')
  await page.waitForFunction(() => window.__lab)
  for (const id of ids.length ? ids : ['clouds', 'ocean', 'forest', 'wind']) {
    const result = await page.evaluate(async ({ id, quality }) => {
      const stage = await __lab.getStage('cesium')
      const { scene, canvas } = stage.viewer
      const gl = canvas.getContext('webgl2')
      const debug = gl.getExtension('WEBGL_debug_renderer_info')
      const gpu = debug && gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)
      if (!gpu || /swiftshader|llvmpipe|software/i.test(gpu)) throw new Error(`未启用硬件加速：${gpu}`)
      const timer = gl.getExtension('EXT_disjoint_timer_query_webgl2')
      if (!timer) throw new Error(`显卡计时扩展不可用，无法测 GPU 耗时：${gpu}。请换用支持 EXT_disjoint_timer_query_webgl2 的浏览器或显卡`)

      const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
      const gaps = [], cpu = [], gpuTimes = [], pending = []
      let sampling = false, began = 0, last = 0, query
      const clearPending = () => pending.splice(0).forEach(q => gl.deleteQuery(q))
      const collect = () => {
        if (gl.getParameter(timer.GPU_DISJOINT_EXT)) return clearPending()
        while (pending.length && gl.getQueryParameter(pending[0], gl.QUERY_RESULT_AVAILABLE)) {
          const done = pending.shift()
          const ns = gl.getQueryParameter(done, gl.QUERY_RESULT)
          if (Number.isFinite(ns)) gpuTimes.push(ns / 1e6)
          gl.deleteQuery(done)
        }
      }
      // 先于功能注册，才能计入风场和水体在 preUpdate 中的计算。
      const stopUpdate = scene.preUpdate.addEventListener(() => {
        collect()
        if (!sampling || query) return
        query = gl.createQuery()
        if (query) gl.beginQuery(timer.TIME_ELAPSED_EXT, query)
        began = performance.now()
      })
      const stopRender = scene.postRender.addEventListener(() => {
        if (sampling) cpu.push(performance.now() - began)
        if (!query) return
        gl.endQuery(timer.TIME_ELAPSED_EXT)
        pending.push(query)
        query = undefined
      })
      const stopGaps = scene.postRender.addEventListener(() => {
        if (!sampling) return
        const now = performance.now()
        gaps.push(now - last)
        last = now
      })
      try {
        await __lab.open(id, 0)
        if (__lab.status.value !== 'ready') throw new Error(__lab.message.value)
        __lab.setParam('quality', quality)
        if (!stage.viewer.terrainProvider.availability) throw new Error('全球地形不可用，不能评测')
        const deadline = performance.now() + 120000
        await wait(3000)
        while (!scene.globe.tilesLoaded && performance.now() < deadline) await wait(500)
        if (!scene.globe.tilesLoaded) throw new Error('地形或影像仍未加载完成')
        await wait(3000)
        const start = performance.now(), first = stage.frames()
        last = start
        sampling = true
        await wait(15000)
        sampling = false
        const fps = (stage.frames() - first) * 1000 / (performance.now() - start)
        await wait(1000)
        collect()
        if (gpuTimes.length < cpu.length * 0.5 || !gpuTimes.some(ms => ms > 0)) throw new Error('GPU 计时结果无效')
        const p95 = times => Number(times.sort((a, b) => a - b)[Math.floor(times.length * 0.95)].toFixed(2))
        const gapP95 = p95(gaps), cpuP95 = p95(cpu), gpuP95 = p95(gpuTimes)
        if (gpuP95 <= 0) throw new Error('GPU 计时结果无效')
        if (cpuP95 <= 0 || gapP95 <= 0) throw new Error('CPU 耗时或帧间隔无效')
        return {
          gpu, buffer: `${canvas.width}×${canvas.height}`, fps: Number(fps.toFixed(1)),
          gapP95, cpuP95, gpuP95, samples: { cpu: cpu.length, gpu: gpuTimes.length },
        }
      } finally {
        stopUpdate()
        stopRender()
        stopGaps()
        if (query) {
          gl.endQuery(timer.TIME_ELAPSED_EXT)
          gl.deleteQuery(query)
        }
        clearPending()
      }
    }, { id, quality })
    console.log(JSON.stringify({ id, quality, ...result }))
    if (result.fps < 55 || (quality === 'medium' && result.buffer !== `${width}×${height}`)) process.exitCode = 1
  }
} finally {
  await browser?.close()
  await server.close()
}
