import { Math as CesiumMath } from 'cesium'
import type { FeatureSetup } from '@/cesium/types'
import { presets, qualityOf, type Quality } from '@/lib/quality'
import type { WindGrid } from '@/lib/wind'
import { WindTrails } from './WindTrails'

const setup: FeatureSetup = async (ctx, params) => {
  const { scene, viewer } = ctx
  const response = await ctx.guard(fetch('/data/wind/gfs.json', { signal: ctx.signal }))
  if (!response.ok) throw new Error(`风场数据没有加载成功（${response.status}），请刷新重试`)
  const grid: WindGrid & { time: string } = await ctx.guard(response.json())

  // 压暗底图，细线才看得清。
  const base = viewer.imageryLayers.get(0)
  ctx.set(base, 'brightness', 0.42)
  ctx.set(base, 'saturation', 0.35)
  ctx.set(scene.globe, 'showWaterEffect', false)

  const { height } = viewer.camera.positionCartographic
  const trails = ctx.addPrimitive(new WindTrails((scene as any).context, grid, height))
  const apply = () => {
    trails.speed = params.speed
    trails.length = params.length
    trails.width = params.width
    trails.density = params.density
  }
  apply()
  ctx.listen(scene.preUpdate, () => {
    const { camera } = viewer
    trails.cameraHeight = Math.min(camera.positionCartographic.height, 1.2e7)
    const view = camera.computeViewRectangle(scene.globe.ellipsoid)
    if (view) {
      const [west, east, south, north] = [view.west, view.east, view.south, view.north].map(CesiumMath.toDegrees)
      trails.area = { west, east, south, north }
    }
  })
  let fastest = 0
  for (let i = 0; i < grid.nx * grid.ny; i++) fastest = Math.max(fastest, Math.hypot(grid.u[i], grid.v[i]))
  ctx.report([{ label: '数据时间', value: grid.time }, { label: '全球最大风速', value: `${fastest.toFixed(1)} m/s` }])
  const onQuality = (quality: Quality) => { trails.share = presets[quality].trails }
  onQuality(qualityOf(params.quality))
  return { onParam: apply, onQuality }
}

export default setup
