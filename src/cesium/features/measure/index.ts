import {
  ArcType, Cartesian2, Cartesian3, Cartographic, Color, PolygonHierarchy, VerticalOrigin, sampleTerrainMostDetailed,
} from 'cesium'
import { drawPath } from '@/cesium/tools/drawPath'
import type { FeatureSetup, Reading } from '@/cesium/types'
import { formatArea, formatHeight } from '@/lib/format'
import { groundPath, heightDifference, projectedArea, spaceDistance } from '@/lib/measure'

const gold = Color.fromCssColorString('#ffd166')
const world = (p: Cartographic) => Cartesian3.fromRadians(p.longitude, p.latitude, p.height)
type Mode = 'distance' | 'area' | 'height'

const setup: FeatureSetup = async ctx => {
  const sample = async (path: Cartographic[]) => {
    const points = await ctx.guard(sampleTerrainMostDetailed(ctx.viewer.terrainProvider, path))
    if (points.some(p => !Number.isFinite(p.height))) throw new Error('地形高程缺失，请缩小范围或稍后重试')
    return points
  }
  const clear = () => { ctx.entities.removeAll(); ctx.report([]) }
  const show = async (mode: Mode, points: Cartographic[]) => {
    const positions = points.map(world)
    const readings: Reading[] = []
    let line = positions
    if (mode === 'distance') {
      const ground = await ctx.guard(sample(groundPath(points)))
      readings.push({ label: '沿地表距离', value: formatHeight(spaceDistance(ground.map(world))) },
        { label: '空间折线', value: formatHeight(spaceDistance(positions)) })
    } else if (mode === 'area') {
      const area = projectedArea(points)
      if (area < 0.01) throw new Error('面积过小，请重新圈选不共线的点')
      readings.push({ label: '水平面积', value: formatArea(area) })
      line = [...positions, positions[0]]
    } else {
      const [a, b] = points
      const { horizontal, vertical } = heightDifference(a, b)
      readings.push({ label: '高差', value: formatHeight(vertical) }, { label: '水平距离', value: formatHeight(horizontal) },
        { label: '起点高程', value: formatHeight(a.height) }, { label: '终点高程', value: formatHeight(b.height) })
      const low = a.height < b.height ? a : b
      const corner = Cartesian3.fromRadians(low.longitude, low.latitude, Math.max(a.height, b.height))
      line = [positions[0], corner, positions[1]]
    }
    clear()
    if (mode === 'area') ctx.addEntity({ polygon: { hierarchy: new PolygonHierarchy(positions), material: gold.withAlpha(0.28) } })
    ctx.addEntity({ polyline: {
      positions: line, width: 4, material: gold, clampToGround: mode !== 'height',
      arcType: mode === 'height' ? ArcType.NONE : ArcType.GEODESIC, depthFailMaterial: gold.withAlpha(0.45),
    } })
    for (const position of positions) ctx.addEntity({
      position, point: { pixelSize: 10, color: gold, outlineWidth: 2, outlineColor: Color.WHITE, disableDepthTestDistance: Infinity },
    })
    ctx.addEntity({ position: positions.at(-1), label: {
      text: `${readings[0].label}  ${readings[0].value}`, font: 'bold 16px sans-serif', showBackground: true,
      verticalOrigin: VerticalOrigin.BOTTOM, pixelOffset: new Cartesian2(0, -14), disableDepthTestDistance: Infinity,
    } })
    ctx.report(readings)
  }
  const measure = async (mode: Mode) => {
    const path = await ctx.guard(drawPath(ctx, mode))
    await ctx.guard(show(mode, path.map(p => Cartographic.fromCartesian(p))))
  }
  const example = await ctx.guard(sample([
    Cartographic.fromDegrees(103.599, 31.001), Cartographic.fromDegrees(103.604, 31.006),
    Cartographic.fromDegrees(103.608, 31.003), Cartographic.fromDegrees(103.612, 31.007),
  ]))
  await ctx.guard(show('distance', example))
  return { actions: { distance: () => measure('distance'), area: () => measure('area'), height: () => measure('height'), clear } }
}
export default setup
