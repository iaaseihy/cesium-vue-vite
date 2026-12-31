import {
  Cartesian2, Cartesian3, Color, ConstantProperty, HeightReference, SceneTransforms, ScreenSpaceEventType, VerticalOrigin,
  type Entity,
} from 'cesium'
import type { FeatureSetup } from '@/cesium/types'
import { toRing } from '@/lib/geo'

const setup: FeatureSetup = (ctx, params) => {
  const labels = new Map<Entity, { point: Cartesian3; text: string }>()
  let selected: Entity | undefined, serial = 1
  const active = () => selected && labels.get(selected)
  const report = () => {
    const entry = active()
    const readings = [{ label: '标注数量', value: String(labels.size) }]
    if (entry) {
      const [[x, y]] = toRing([entry.point])
      readings.push({ label: '经纬度', value: `${x.toFixed(5)}°, ${y.toFixed(5)}°` })
    }
    ctx.report(readings)
  }
  const style = () => {
    const color = Color.fromCssColorString(params.color)
    labels.forEach((entry, entity) => {
      const focus = selected === entity
      entity.point!.color = new ConstantProperty(color)
      entity.point!.pixelSize = new ConstantProperty(focus ? 15 : 9)
      entity.label!.font = new ConstantProperty(`600 ${params.size}px sans-serif`)
      entity.label!.fillColor = new ConstantProperty(focus ? Color.WHITE : color)
      entity.label!.text = new ConstantProperty(entry.text)
    })
  }
  const add = (point: Cartesian3, text: string) => {
    selected = ctx.addEntity({ position: point,
      point: { heightReference: HeightReference.CLAMP_TO_GROUND, outlineColor: Color.WHITE, outlineWidth: 2 },
      label: { heightReference: HeightReference.CLAMP_TO_GROUND, showBackground: true, backgroundColor: Color.BLACK.withAlpha(0.75),
        pixelOffset: new Cartesian2(0, -12), verticalOrigin: VerticalOrigin.BOTTOM, disableDepthTestDistance: Infinity },
    })
    labels.set(selected, { point, text })
  }
  const reset = () => {
    ctx.entities.removeAll(); labels.clear(); serial = 1
    add(Cartesian3.fromDegrees(120.1481, 30.2574), '断桥残雪')
    add(Cartesian3.fromDegrees(120.1317, 30.2344), '花港观鱼')
    add(Cartesian3.fromDegrees(120.1489, 30.2310), '雷峰塔')
    add(Cartesian3.fromDegrees(120.1400, 30.2393), '三潭印月')
    add(Cartesian3.fromDegrees(120.1593, 30.2518), '湖滨公园')
    params.name = ''; selected = undefined; style(); report()
  }
  ctx.listen(ctx.scene.preRender, () => {
    const boxes: { x: number; y: number; half: number }[] = []
    const order = [...labels.keys()].reverse()
    if (selected) order.unshift(...order.splice(order.indexOf(selected), 1))
    for (const entity of order) {
      const data = labels.get(entity)!
      const p = SceneTransforms.worldToWindowCoordinates(ctx.scene, data.point)
      if (!p) continue
      const half = data.text.length * params.size / 2 + 10
      const visible = !params.avoid || !boxes.some(b => Math.abs(b.x - p.x) < half + b.half && Math.abs(b.y - p.y) < params.size + 14)
      if (entity.label!.show?.getValue(ctx.viewer.clock.currentTime) !== visible) entity.label!.show = new ConstantProperty(visible)
      if (visible) boxes.push({ x: p.x, y: p.y, half })
    }
  })
  ctx.onInput(ScreenSpaceEventType.LEFT_CLICK, ({ position }) => {
    const entity = ctx.scene.pick(position)?.id
    if (labels.has(entity)) {
      selected = entity
      params.name = labels.get(entity)!.text
    } else {
      const ray = ctx.scene.camera.getPickRay(position)
      const hit = ray && ctx.scene.globe.pick(ray, ctx.scene)
      if (!hit) return
      add(hit, params.name.trim() || `标注 ${serial++}`)
      params.name = ''
    }
    style(); report()
  })
  reset()
  return { onParam(key) { if (key !== 'name') style() }, actions: {
    rename() {
      const entry = active()
      if (!entry || !params.name.trim()) throw new Error('请先选中标注并输入新名称')
      entry.text = params.name.trim(); params.name = ''; style()
    },
    remove() {
      if (!selected) return
      ctx.entities.remove(selected); labels.delete(selected); selected = undefined; params.name = ''; report()
    }, reset,
  } }
}
export default setup
