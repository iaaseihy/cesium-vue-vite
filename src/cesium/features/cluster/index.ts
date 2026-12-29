import {
  Color, ConstantProperty, Entity, GeoJsonDataSource, HeightReference, PointGraphics, ScreenSpaceEventType, VerticalOrigin,
} from 'cesium'
import type { FeatureSetup } from '@/cesium/types'

const ACCENT = Color.fromCssColorString('#ff7a45')
const INK = Color.fromCssColorString('#ffffff')

const badgeSize = (count: number) => 30 + Math.min(24, count)

/** 数字直接画进图标：点与文字分开绘制时，关闭深度测试后圆点会盖住文字。 */
function createBadge(count: number): HTMLCanvasElement {
  const size = badgeSize(count) * 2
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const context = canvas.getContext('2d')!
  const circle = (radius: number, color: Color) => {
    context.fillStyle = color.toCssColorString()
    context.beginPath()
    context.arc(size / 2, size / 2, radius, 0, Math.PI * 2)
    context.fill()
  }
  circle(size / 2, ACCENT.withAlpha(0.35))
  circle(size / 2 - 8, ACCENT)
  context.fillStyle = INK.toCssColorString()
  context.font = '600 26px sans-serif'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillText(String(count), size / 2, size / 2 + 1)
  return canvas
}

const setup: FeatureSetup = async (ctx, params) => {
  const base = ctx.viewer.imageryLayers.get(0)
  ctx.set(base, 'brightness', 0.62)
  ctx.set(base, 'saturation', 0.5)
  ctx.set(ctx.scene.globe, 'showWaterEffect', false)
  const source = await ctx.addDataSource(GeoJsonDataSource.load('/data/middle-schools.geojson'))
  for (const entity of source.entities.values) {
    entity.billboard = undefined
    entity.point = new PointGraphics({
      pixelSize: 10, color: ACCENT, outlineColor: INK, outlineWidth: 2,
      heightReference: HeightReference.CLAMP_TO_GROUND, disableDepthTestDistance: Number.POSITIVE_INFINITY,
    })
  }

  const { clustering } = source
  clustering.minimumClusterSize = 2
  const apply = () => {
    clustering.enabled = params.enabled
    clustering.pixelRange = params.range
  }
  ctx.listen(clustering.clusterEvent, (members, cluster) => {
    cluster.label.show = false
    cluster.point.show = false
    cluster.billboard.show = true
    // 引擎只给聚合的 label 挂了 id，图标要自己挂，否则点击拾取不到。
    cluster.billboard.id = members
    cluster.billboard.setImage(`cluster-${members.length}`, createBadge(members.length))
    cluster.billboard.width = cluster.billboard.height = badgeSize(members.length)
    cluster.billboard.verticalOrigin = VerticalOrigin.CENTER
    cluster.billboard.disableDepthTestDistance = Number.POSITIVE_INFINITY
  })
  apply()

  const total = { label: '学校总数', value: `${source.entities.values.length} 所` }
  ctx.report([total])
  let selected: Entity | undefined
  ctx.onInput(ScreenSpaceEventType.LEFT_CLICK, ({ position }) => {
    if (selected?.point) selected.point.pixelSize = new ConstantProperty(10)
    selected = undefined
    const picked = ctx.scene.pick(position)?.id
    if (Array.isArray(picked)) ctx.report([total, { label: '此处聚合', value: `${picked.length} 所` }])
    else if (picked instanceof Entity && picked.point) {
      selected = picked
      picked.point.pixelSize = new ConstantProperty(16)
      ctx.report([total, { label: '已选中', value: picked.name ?? '未命名' }])
    } else ctx.report([total])
  })
  return { onParam: apply }
}

export default setup
