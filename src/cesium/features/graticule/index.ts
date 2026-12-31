import { ArcType, Cartesian2, Cartesian3, Color, Math as C, Rectangle, ScreenSpaceEventType } from 'cesium'
import type { FeatureSetup } from '@/cesium/types'
import { angleLabel, gridStep } from '@/lib/graticule'
import { toRing } from '@/lib/geo'

const setup: FeatureSetup = (ctx, params) => {
  const camera = ctx.scene.camera
  let previous = '', spacing = 0
  const report = (value = '移动鼠标查看') => ctx.report([
    { label: '角度间隔', value: `${spacing}°` }, { label: '当前位置', value },
  ])
  const update = () => {
    const rect = camera.computeViewRectangle()
    if (!rect) return
    const width = C.toDegrees(Rectangle.computeWidth(rect)), height = C.toDegrees(Rectangle.computeHeight(rect))
    const step = gridStep(Math.max(width, height * 1.6), params.density)
    const left = Math.floor(C.toDegrees(rect.west) / step) - 1
    const bottom = Math.max(Math.floor(C.toDegrees(rect.south) / step) - 1, Math.ceil(-89.999 / step))
    const right = left + Math.min(Math.ceil(width / step) + 3, 360 / step)
    const top = Math.min(Math.ceil(C.toDegrees(rect.north) / step) + 1, Math.floor(89.999 / step))
    const key = [left, right, bottom, top, step, params.color, params.labels].join()
    if (previous === key) return
    previous = key
    spacing = step
    ctx.entities.removeAll()
    const color = Color.fromCssColorString(params.color)
    const label = (position: Cartesian3, i: number, latitude: boolean) => {
      if (!params.labels) return
      ctx.addEntity({ position, label: {
        text: angleLabel(i * step, latitude), font: 'bold 13px sans-serif', fillColor: color,
        showBackground: true, pixelOffset: new Cartesian2(0, -7), disableDepthTestDistance: Infinity,
      } })
    }
    const point = (i: number, j: number) => Cartesian3.fromDegrees(i * step, j * step)
    const line = (positions: Cartesian3[]) => ctx.addEntity({ polyline: {
      positions, arcType: ArcType.RHUMB, clampToGround: true, width: 1.6, material: color.withAlpha(0.75),
    } })
    if (top <= bottom) return
    for (let i = left; i <= right; i++) {
      line([point(i, bottom), point(i, top)])
      label(point(i, Math.floor((bottom + top) / 2) + 0.5), i, false)
    }
    for (let j = bottom; j <= top; j++) {
      line(Array.from({ length: right - left + 1 }, (_, i) => point(left + i, j)))
      label(point(Math.floor((left + right) / 2) + 0.5, j), j, true)
    }
    report()
  }
  ctx.listen(camera.moveEnd, update)
  ctx.set(camera, 'percentageChanged', 0.15)
  ctx.listen(camera.changed, update)
  ctx.onInput(ScreenSpaceEventType.MOUSE_MOVE, ({ endPosition }) => {
    const ray = camera.getPickRay(endPosition)
    const hit = ray && ctx.scene.globe.pick(ray, ctx.scene)
    if (!hit) return report()
    const [[lng, lat]] = toRing([hit])
    report(`${angleLabel(lng, false)}  ${angleLabel(lat, true)}`)
  })
  let init = true
  ctx.listen(ctx.scene.preUpdate, () => { if (init) { init = false; update() } })
  return { onParam: update }
}
export default setup
