import {
  ArcType, Cartesian2, Cartesian3, Cartographic, Color, EllipsoidGeodesic, PolylineDashMaterialProperty,
  VerticalOrigin, sampleTerrainMostDetailed,
} from 'cesium'
import { drawPath } from '@/cesium/tools/drawPath'
import type { FeatureSetup } from '@/cesium/types'
import { groundPath } from '@/lib/measure'
import { formatHeight } from '@/lib/format'
import { sightline } from '@/lib/sightline'

const visible = Color.fromCssColorString('#4affa6'), hidden = Color.fromCssColorString('#ff5747')
const setup: FeatureSetup = async (ctx, params) => {
  let samples: Cartographic[]
  const line = (positions: Cartesian3[], color: Color, width: number) => ctx.addEntity({ polyline: {
    positions, width, material: color, arcType: ArcType.NONE,
    depthFailMaterial: new PolylineDashMaterialProperty({ color, dashLength: 14 }),
  } })
  const mark = (position: Cartesian3, text: string, color: Color) => ctx.addEntity({
    position, point: { pixelSize: 12, color, outlineColor: Color.WHITE, outlineWidth: 2, disableDepthTestDistance: Infinity },
    label: { text, fillColor: color, font: 'bold 15px sans-serif', showBackground: true,
      pixelOffset: new Cartesian2(0, -14), verticalOrigin: VerticalOrigin.BOTTOM, disableDepthTestDistance: Infinity },
  })
  const update = () => {
    const { start, end, hit, length, clearance } = sightline(samples, params.eye, params.target)
    ctx.entities.removeAll()
    const feet = samples.map(p => Cartesian3.fromRadians(p.longitude, p.latitude, p.height))
    if (params.ground) ctx.addEntity({ polyline: { positions: feet, clampToGround: true, width: 2, material: Color.GOLD } })
    line([feet[0], start], Color.WHITE, 2)
    line([end, feet[feet.length - 1]], Color.WHITE, 2)
    line([start, hit ?? end], visible, 5)
    mark(start, '观察点', visible)
    mark(end, '目标点', hit ? hidden : visible)
    if (hit) {
      line([hit, end], hidden, 5)
      mark(hit, '首个遮挡', Color.GOLD)
    }
    ctx.report([{ label: '结果', value: hit ? '地形遮挡' : '两点通视' }, { label: '视线长度', value: formatHeight(length) },
      { label: '最小净空', value: formatHeight(clearance) },
      { label: '距首个遮挡', value: hit ? formatHeight(Cartesian3.distance(start, hit)) : '无遮挡' }])
  }
  const sample = async (a: Cartographic, b: Cartographic) => {
    const d = new EllipsoidGeodesic(a, b).surfaceDistance
    if (!(d >= 1 && d <= 50000)) throw new Error('请选择相距 1 米至 50 公里的两个位置')
    const path = groundPath([a, b], Math.min(d / 4, Math.max(10, d / 1000)))
    const next = await ctx.guard(sampleTerrainMostDetailed(ctx.viewer.terrainProvider, path))
    if (next.some(p => !Number.isFinite(p.height))) throw new Error('地形高程不完整，请缩短距离后重试')
    samples = next
    update()
  }
  const reset = () => sample(Cartographic.fromDegrees(103.571, 31.005), Cartographic.fromDegrees(103.598, 31.003))
  await ctx.guard(reset())
  return { onParam: update, actions: {
    async pick() {
      const [a, b] = await ctx.guard(drawPath(ctx, 'height'))
      await ctx.guard(sample(Cartographic.fromCartesian(a), Cartographic.fromCartesian(b)))
    }, reset,
  } }
}
export default setup
