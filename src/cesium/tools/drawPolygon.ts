import {
  CallbackPositionProperty, CallbackProperty, Cartesian3, Color, ScreenSpaceEventType, type Cartesian2, type Entity,
} from 'cesium'
import type { FeatureContext } from '@/cesium/engine/FeatureContext'

const LINE = Color.fromCssColorString('#ffd166')

/** 左键加点，右键闭合（至少三点），Esc 取消并抛 AbortError。功能退出时自动清理，返回的 Promise 不再落定。 */
export function drawPolygon(ctx: FeatureContext): Promise<Cartesian3[]> {
  const { scene } = ctx
  const pick = (position: Cartesian2): Cartesian3 | undefined => {
    const hit = scene.pickPosition(position)
    if (hit) return hit
    const ray = scene.camera.getPickRay(position)
    return ray && scene.globe.pick(ray, scene)
  }
  return new Promise((resolve, reject) => {
    const points: Cartesian3[] = []
    const sketch: Entity[] = []
    let cursor: Cartesian3 | undefined
    sketch.push(ctx.addEntity({
      polyline: {
        positions: new CallbackProperty(() => (cursor ? [...points, cursor, ...points.slice(0, 1)] : [...points]), false),
        width: 2, material: LINE, clampToGround: true,
      },
    }))
    sketch.push(ctx.addEntity({
      position: new CallbackPositionProperty(() => cursor, false),
      point: { pixelSize: 7, color: LINE, disableDepthTestDistance: Number.POSITIVE_INFINITY },
    }))
    const finish = () => {
      releases.forEach((release) => release())
      sketch.forEach((entity) => ctx.entities.remove(entity))
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      finish()
      reject(new DOMException('已取消绘制', 'AbortError'))
    }
    window.addEventListener('keydown', onKey)
    const releaseKey = () => window.removeEventListener('keydown', onKey)
    ctx.onDispose(releaseKey)
    const releases = [
      releaseKey,
      ctx.onInput(ScreenSpaceEventType.LEFT_CLICK, ({ position }) => {
        const hit = pick(position)
        if (!hit) return
        points.push(hit)
        sketch.push(ctx.addEntity({
          position: hit, point: { pixelSize: 7, color: LINE, disableDepthTestDistance: Number.POSITIVE_INFINITY },
        }))
      }),
      ctx.onInput(ScreenSpaceEventType.MOUSE_MOVE, ({ endPosition }) => { cursor = pick(endPosition) }),
      ctx.onInput(ScreenSpaceEventType.RIGHT_CLICK, () => {
        if (points.length < 3) return
        finish()
        resolve(points)
      }),
    ]
  })
}
