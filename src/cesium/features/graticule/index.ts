import { ArcType, Cartesian2, Cartesian3, Color, Math as C, type PerspectiveFrustum, ScreenSpaceEventType } from 'cesium'
import type { FeatureSetup } from '@/cesium/types'
import { angleLabel, arcBetween, gridStep, horizonAngle, viewSpan } from '@/lib/graticule'
import { toRing } from '@/lib/geo'

const setup: FeatureSetup = (ctx, params) => {
  const camera = ctx.scene.camera
  let previous = '', spacing = 0
  const report = (value = '移动鼠标查看') => ctx.report([
    { label: '角度间隔', value: `${spacing}°` }, { label: '当前位置', value },
  ])
  const update = () => {
    const { longitude, latitude, height } = camera.positionCartographic
    const lng = C.toDegrees(longitude), lat = C.toDegrees(latitude)
    const horizon = horizonAngle(height)
    const step = gridStep(viewSpan(height, (camera.frustum as PerspectiveFrustum).fov!), params.density)
    // 多画出画面一段，镜头倾斜时前方仍有网格。
    const reach = 18 * step, around = Math.min(horizon, reach)
    const column = Math.floor(lng / step), row = Math.floor(lat / step)
    const half = Math.ceil(Math.min(180, reach) / step)
    const left = column - half, right = left + Math.min(2 * half + 1, 360 / step)
    const bottom = Math.max(Math.floor((lat - around) / step), Math.ceil(-89.999 / step))
    const top = Math.min(Math.ceil((lat + around) / step), Math.floor(89.999 / step))
    const key = [left, right, bottom, top, column, row, step, params.color, params.labels].join()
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
    const facing = (i: number, j: number) => arcBetween(i * step, j * step, lng, lat) < horizon
    for (let i = left; i <= right; i++) {
      line([point(i, bottom), point(i, top)])
      if (i < left + 360 / step && facing(i, row + 0.5)) label(point(i, row + 0.5), i, false)
    }
    for (let j = bottom; j <= top; j++) {
      line(Array.from({ length: right - left + 1 }, (_, i) => point(left + i, j)))
      if (facing(column + 0.5, j)) label(point(column + 0.5, j), j, true)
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
