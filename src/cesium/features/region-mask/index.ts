import { ArcType, Cartesian3, Color, ColorMaterialProperty, ConstantProperty, PolygonHierarchy, type Entity } from 'cesium'
import { drawPolygon } from '@/cesium/tools/drawPolygon'
import type { FeatureSetup } from '@/cesium/types'
import { toRing, type LngLat } from '@/lib/geo'

const setup: FeatureSetup = async (ctx, params) => {
  const response = await ctx.guard(fetch('/data/jiangsu.json', { signal: ctx.signal }))
  if (!response.ok) throw new Error('无法读取江苏边界，请检查地图数据')
  const boundary: { coordinates: LngLat[][][] } = await ctx.guard(response.json())
  const province = boundary.coordinates.map(([ring]) => Cartesian3.fromDegreesArray(ring.slice(0, -1).flat()))
  let rings = province
  const outer = Cartesian3.fromDegreesArray([90, 10, 145, 10, 145, 55, 90, 55])
  const tint = new ConstantProperty(Color.TRANSPARENT)
  const material = new ColorMaterialProperty(tint)
  const lines: Entity[] = []
  const update = () => {
    tint.setValue(Color.fromCssColorString(params.color).withAlpha(params.opacity))
    lines.forEach(line => { line.show = params.outline })
  }
  const draw = () => {
    ctx.entities.removeAll()
    lines.length = 0
    const holes = rings.map(ring => new PolygonHierarchy(ring))
    const areas = params.inverse ? holes : [new PolygonHierarchy(outer, holes)]
    for (const hierarchy of areas) ctx.addEntity({ polygon: { hierarchy, material, arcType: ArcType.RHUMB } })
    for (const ring of rings) lines.push(ctx.addEntity({ polyline: {
      positions: [...ring, ring[0]], width: 3, arcType: ArcType.RHUMB,
      clampToGround: true, material: Color.fromCssColorString('#55eaff'),
    } }))
    update()
  }
  draw()
  return { onParam(key) { if (key === 'inverse') draw(); else update() }, actions: {
    async draw() {
      const next = await ctx.guard(drawPolygon(ctx))
      if (toRing(next).some(([x, y]) => x <= 90 || x >= 145 || y <= 10 || y >= 55)) {
        throw new Error('请在东经 90° 至 145°、北纬 10° 至 55° 范围内圈选')
      }
      rings = [next]
      draw()
    },
    reset() { rings = province; params.inverse = false; draw() },
  } }
}
export default setup
