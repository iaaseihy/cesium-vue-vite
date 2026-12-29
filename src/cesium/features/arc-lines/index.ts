import {
  ArcType, Cartesian3, Cartographic, EllipsoidGeodesic, GeometryInstance, PolylineGeometry, PolylineMaterialAppearance, Primitive,
} from 'cesium'
import { useNightLook } from '@/cesium/lib/looks'
import type { FeatureSetup } from '@/cesium/types'
import { FLOW, createAnimatedMaterial } from '@/cesium/lib/animatedMaterial'
import type { LngLat } from '@/lib/geo'

const ORIGIN: LngLat = [104.07, 30.67]
const TARGETS: LngLat[] = [
  [116.4, 39.9], [121.47, 31.23], [113.26, 23.13], [114.3, 30.6], [108.94, 34.34], [87.62, 43.82], [126.64, 45.76], [91.13, 29.65], [102.71, 25.04],
]
const SEGMENTS = 64

/** 大圆航线上按抛物线抬升，lift 为弧高与航线长度之比。 */
function arc(from: LngLat, to: LngLat, lift: number): Cartesian3[] {
  const geodesic = new EllipsoidGeodesic(Cartographic.fromDegrees(...from), Cartographic.fromDegrees(...to))
  return Array.from({ length: SEGMENTS + 1 }, (_, i) => {
    const t = i / SEGMENTS
    const point = geodesic.interpolateUsingFraction(t)
    return Cartesian3.fromRadians(point.longitude, point.latitude, geodesic.surfaceDistance * lift * 4 * t * (1 - t) + 2000)
  })
}

const setup: FeatureSetup = (ctx, params) => {
  useNightLook(ctx)
  const { scene } = ctx
  const { material, setColor } = createAnimatedMaterial(ctx, FLOW, params.color, () => params.speed)
  let lines: Primitive | undefined
  const remove = () => { if (lines) scene.primitives.remove(lines) }
  ctx.onDispose(remove)
  const build = () => {
    remove()
    lines = scene.primitives.add(new Primitive({
      asynchronous: false,
      geometryInstances: TARGETS.map((target) => new GeometryInstance({
        geometry: new PolylineGeometry({
          positions: arc(ORIGIN, target, params.lift), width: 12, arcType: ArcType.NONE, vertexFormat: PolylineMaterialAppearance.VERTEX_FORMAT,
        }),
      })),
      appearance: new PolylineMaterialAppearance({ material, translucent: true }),
    }))
  }
  build()
  return {
    onParam(key) {
      if (key === 'color') setColor(params.color)
      else if (key === 'lift') build()
    },
  }
}

export default setup
