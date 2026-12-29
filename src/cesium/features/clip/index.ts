import {
  Cartesian3, Cartographic, Cesium3DTileStyle, ClippingPolygon, ClippingPolygonCollection, Color, ConstantProperty, PolygonHierarchy,
  createOsmBuildingsAsync, sampleTerrainMostDetailed,
} from 'cesium'
import { useCityLight } from '@/cesium/lib/looks'
import type { FeatureSetup } from '@/cesium/types'
import { densifyRing, squareRing, toRing } from '@/lib/geo'
import { drawPolygon } from '@/cesium/tools/drawPolygon'

const PIT_DEPTH = 60
const POINTS_PER_EDGE = 24

const setup: FeatureSetup = async (ctx, params) => {
  const { scene, viewer } = ctx
  const { globe } = scene
  useCityLight(ctx)
  const tileset = await ctx.addTileset(createOsmBuildingsAsync())
  tileset.style = new Cesium3DTileStyle({ color: "color('#e9e4da')" })
  // 一个 ClippingPolygonCollection 只能属于一个对象，地形和模型要各建一份。
  const forGlobe = new ClippingPolygonCollection()
  const forTiles = new ClippingPolygonCollection()
  const previous = globe.clippingPolygons
  globe.clippingPolygons = forGlobe
  tileset.clippingPolygons = forTiles
  ctx.onDispose(() => { globe.clippingPolygons = previous })

  // 挖开后下面是空的，会直接看到天空，因此补上坑壁和坑底。
  const soil = Color.fromCssColorString('#6b5a48')
  const wall = ctx.addEntity({ wall: { material: soil } })
  const floor = ctx.addEntity({ polygon: { material: soil } })
  const setInverse = (inverse: boolean) => {
    forGlobe.inverse = forTiles.inverse = inverse
    wall.show = floor.show = !inverse
  }

  const apply = async (positions: Cartesian3[]) => {
    const edge = densifyRing(toRing(positions), POINTS_PER_EDGE)
    const samples = await ctx.guard(sampleTerrainMostDetailed(viewer.terrainProvider, edge.map(([x, y]) => Cartographic.fromDegrees(x, y))))
    const tops = samples.map((sample) => sample.height)
    const bottom = Math.min(...tops) - PIT_DEPTH
    for (const collection of [forGlobe, forTiles]) {
      collection.removeAll()
      collection.add(new ClippingPolygon({ positions }))
    }
    wall.wall!.positions = new ConstantProperty(Cartesian3.fromDegreesArray(edge.flat()))
    wall.wall!.maximumHeights = new ConstantProperty(tops)
    wall.wall!.minimumHeights = new ConstantProperty(tops.map(() => bottom))
    floor.polygon!.hierarchy = new ConstantProperty(new PolygonHierarchy(positions))
    floor.polygon!.height = new ConstantProperty(bottom)
  }
  setInverse(params.inverse)
  await apply(Cartesian3.fromDegreesArray(squareRing(-74.0125, 40.7095, 0.0022).flat()))
  return {
    onParam: (_key, value) => setInverse(value as boolean),
    actions: { async draw() { await apply(await ctx.guard(drawPolygon(ctx))) } },
  }
}

export default setup
