import {
  Cartesian3, Cesium3DTileStyle, ClassificationPrimitive, ClassificationType, Color, ColorGeometryInstanceAttribute,
  GeometryInstance, PolygonGeometry, PolygonHierarchy, PrimitiveCollection, ScreenSpaceEventType, createOsmBuildingsAsync,
  type Cartesian2,
} from 'cesium'
import { drawPolygon } from '@/cesium/tools/drawPolygon'
import type { FeatureSetup } from '@/cesium/types'

const setup: FeatureSetup = async (ctx, params) => {
  const tiles = await ctx.addTileset(createOsmBuildingsAsync())
  tiles.style = new Cesium3DTileStyle({ color: "color('#aebdcd')" })
  const group = ctx.addPrimitive(new PrimitiveCollection())
  const tower = Cartesian3.fromDegreesArray([
    -74.01396, 40.71257, -74.01318, 40.71227, -74.01277, 40.71291, -74.01357, 40.71320,
  ])
  let footprint = tower, selected = 9, hover = -1
  const color = (i: number) => Color.fromCssColorString(i === hover ? '#fffad1' : i === selected || params.whole
    ? '#ffae42' : i % 2 ? '#0677cd' : '#24ded6').withAlpha(0.86)
  const report = () => {
    const i = hover >= 0 ? hover : selected
    const bottom = params.base + (params.whole ? 0 : i * params.spacing)
    const top = bottom + params.spacing * (params.whole ? params.count : 1)
    ctx.report([{ label: hover >= 0 ? '预览' : '选中', value: params.whole ? '整栋' : `第 ${i + 1} 层` },
      { label: '高程范围', value: `${bottom} 至 ${top} m` }])
  }
  const rebuild = () => {
    group.removeAll()
    hover = -1
    selected = Math.min(selected, params.count - 1)
    for (let i = 0; i < (params.whole ? 1 : params.count); i++) {
      const bottom = params.base + i * params.spacing
      group.add(new ClassificationPrimitive({
        classificationType: ClassificationType.CESIUM_3D_TILE,
        geometryInstances: new GeometryInstance({
          id: `level:${i}`, attributes: { color: ColorGeometryInstanceAttribute.fromColor(color(i)) },
          geometry: new PolygonGeometry({
            polygonHierarchy: new PolygonHierarchy(footprint), height: bottom,
            extrudedHeight: bottom + params.spacing * (params.whole ? params.count : 1),
          }),
        }),
      }))
    }
    report()
  }
  const pick = (position: Cartesian2, click: boolean) => {
    const id = ctx.scene.pick(position)?.id
    const i = typeof id === 'string' && id.startsWith('level:') ? Number(id.slice(6)) : -1
    if (!click && hover === i) return
    const previous = [hover, selected]
    hover = click ? -1 : i
    if (click && i >= 0) selected = i
    for (const j of new Set([...previous, hover, selected])) {
      if (j < 0 || j >= group.length) continue
      const layer: ClassificationPrimitive = group.get(j)
      if (layer.ready) layer.getGeometryInstanceAttributes(`level:${j}`).color = ColorGeometryInstanceAttribute.toValue(color(j))
    }
    report()
  }
  rebuild()
  ctx.onInput(ScreenSpaceEventType.MOUSE_MOVE, e => pick(e.endPosition, false))
  ctx.onInput(ScreenSpaceEventType.LEFT_CLICK, e => pick(e.position, true))
  return { onParam: rebuild, actions: {
    async draw() { footprint = await ctx.guard(drawPolygon(ctx)); selected = 0; rebuild() },
    reset() { footprint = tower; selected = 9; Object.assign(params, { count: 20, spacing: 21, base: -28, whole: false }); rebuild() },
  } }
}
export default setup
