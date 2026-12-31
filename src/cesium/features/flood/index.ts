import { CallbackProperty, Cartesian3, Cartographic, Color, PolygonHierarchy, sampleTerrainMostDetailed } from 'cesium'
import { drawPolygon } from '@/cesium/tools/drawPolygon'
import type { FeatureSetup } from '@/cesium/types'
import { floodGrid, floodStats } from '@/lib/flood'
import { formatArea, formatHeight, formatVolume } from '@/lib/format'
import { squareRing, toRing, type LngLat } from '@/lib/geo'
import { MAX_LEVEL } from './meta'

const setup: FeatureSetup = async (ctx, params) => {
  let running = false, last = 0, level = params.level
  let refresh: () => void
  const place = async (ring: LngLat[]) => {
    const cells = floodGrid(ring)
    const samples = cells.map(p => Cartographic.fromDegrees(p.longitude, p.latitude))
    await ctx.guard(sampleTerrainMostDetailed(ctx.viewer.terrainProvider, samples))
    const heights = samples.map(p => p.height)
    if (heights.some(h => !Number.isFinite(h))) throw new Error('地形采样不完整，请缩小范围后重试')
    const base = Math.min(...heights)
    ctx.entities.removeAll()
    ctx.addEntity({ polyline: {
      positions: Cartesian3.fromDegreesArray([...ring, ring[0]].flat()), width: 2,
      clampToGround: true, material: Color.fromCssColorString('#ffd166'),
    } })
    const water = ctx.addEntity({ polygon: {
      hierarchy: new PolygonHierarchy(Cartesian3.fromDegreesArray(ring.flat())),
      height: new CallbackProperty(() => base + params.level, false),
      material: Color.fromCssColorString('#0aacf5').withAlpha(0.74),
    } })
    refresh = () => {
      const surface = base + params.level
      water.show = params.level > 0
      const { volume, area } = floodStats(cells, heights, surface)
      ctx.report([
        { label: '水面高程', value: formatHeight(surface) }, { label: '淹没面积', value: formatArea(area) },
        { label: '估算水量', value: formatVolume(volume) }, { label: '状态', value: running ? '上涨中' : '静止' },
      ])
    }
    refresh()
  }
  await ctx.guard(place(squareRing(103.585, 31.005, 0.009)))
  const pause = () => { running = false; refresh() }
  ctx.listen(ctx.scene.preUpdate, () => {
    if (!running) return
    const now = performance.now()
    level = Math.min(MAX_LEVEL, level + params.speed * (now - last) / 1000)
    last = now
    params.level = Math.round(level * 10) / 10
    if (params.level >= MAX_LEVEL) running = false
    refresh()
  })
  return {
    onParam(key) { if (key === 'level') pause() },
    actions: {
      start() {
        if (running) return
        if (params.level >= MAX_LEVEL) params.level = 0
        level = params.level
        last = performance.now()
        running = true
        refresh()
      },
      pause,
      reset() { params.level = 0; pause() },
      async draw() {
        pause()
        const ring = toRing(await ctx.guard(drawPolygon(ctx)))
        await ctx.guard(place(ring))
      },
    },
  }
}
export default setup
