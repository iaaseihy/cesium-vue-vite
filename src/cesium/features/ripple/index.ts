import { Cartesian3, CircleGeometry, EllipsoidSurfaceAppearance, GeometryInstance, GroundPrimitive } from 'cesium'
import { useNightLook } from '@/cesium/lib/looks'
import type { FeatureSetup } from '@/cesium/types'
import { RADAR, RIPPLE, createAnimatedMaterial } from '@/cesium/lib/animatedMaterial'

const setup: FeatureSetup = async (ctx, params) => {
  useNightLook(ctx)
  await ctx.guard(GroundPrimitive.initializeTerrainHeights())
  const materials = {
    ripple: createAnimatedMaterial(ctx, RIPPLE, params.color, () => params.speed),
    radar: createAnimatedMaterial(ctx, RADAR, params.color, () => params.speed),
  }
  const { primitives } = ctx.scene
  let circle: GroundPrimitive | undefined
  const remove = () => { if (circle) primitives.remove(circle) }
  ctx.onDispose(remove)
  const build = () => {
    remove()
    circle = primitives.add(new GroundPrimitive({
      geometryInstances: new GeometryInstance({
        geometry: new CircleGeometry({
          center: Cartesian3.fromDegrees(103.606, 31.005), radius: params.radius, vertexFormat: EllipsoidSurfaceAppearance.VERTEX_FORMAT,
        }),
      }),
      appearance: new EllipsoidSurfaceAppearance({ aboveGround: false, material: materials[params.mode as 'ripple' | 'radar'].material }),
    }))
  }
  build()
  return {
    onParam(key) {
      if (key === 'color') Object.values(materials).forEach((item) => item.setColor(params.color))
      else if (key !== 'speed') build()
    },
  }
}

export default setup
