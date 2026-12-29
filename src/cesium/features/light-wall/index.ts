import { Cartesian3, Cartographic, GeometryInstance, MaterialAppearance, Primitive, WallGeometry, sampleTerrainMostDetailed } from 'cesium'
import { useNightLook } from '@/cesium/lib/looks'
import type { FeatureSetup } from '@/cesium/types'
import { WALL, createAnimatedMaterial } from '@/cesium/lib/animatedMaterial'
import { densifyRing, squareRing, toRing, type LngLat } from '@/lib/geo'
import { drawPolygon } from '@/cesium/tools/drawPolygon'

const setup: FeatureSetup = async (ctx, params) => {
  useNightLook(ctx)
  const { scene, viewer } = ctx
  const { material, setColor } = createAnimatedMaterial(ctx, WALL, params.color, () => params.speed)
  let edge: LngLat[] = []
  let ground: number[] = []
  let wall: Primitive | undefined
  const remove = () => { if (wall) scene.primitives.remove(wall) }
  ctx.onDispose(remove)

  const build = () => {
    remove()
    wall = scene.primitives.add(new Primitive({
      asynchronous: false,
      geometryInstances: new GeometryInstance({
        geometry: new WallGeometry({
          positions: Cartesian3.fromDegreesArray(edge.flat()),
          minimumHeights: ground,
          maximumHeights: ground.map((height) => height + params.height),
          vertexFormat: MaterialAppearance.MaterialSupport.TEXTURED.vertexFormat,
        }),
      }),
      appearance: new MaterialAppearance({ material, translucent: true, closed: false, faceForward: true }),
    }))
  }
  const place = async (ring: LngLat[]) => {
    edge = densifyRing(ring, 32)
    const samples = await ctx.guard(sampleTerrainMostDetailed(viewer.terrainProvider, edge.map(([x, y]) => Cartographic.fromDegrees(x, y))))
    ground = samples.map((sample) => sample.height)
    build()
  }
  await place(squareRing(103.606, 31.005, 0.007))
  return {
    onParam(key) {
      if (key === 'color') setColor(params.color)
      else if (key === 'height') build()
    },
    actions: { async draw() { await place(toRing(await ctx.guard(drawPolygon(ctx)))) } },
  }
}

export default setup
