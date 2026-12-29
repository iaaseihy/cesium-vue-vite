import { Cartesian3, Cesium3DTileStyle, createOsmBuildingsAsync } from 'cesium'
import { useCityLight } from '@/cesium/lib/looks'
import type { FeatureSetup } from '@/cesium/types'
import { squareRing } from '@/lib/geo'
import { drawPolygon } from '@/cesium/tools/drawPolygon'
import { flattenTileset } from './flattenTileset'

const setup: FeatureSetup = async (ctx, params) => {
  useCityLight(ctx)
  const tileset = await ctx.addTileset(createOsmBuildingsAsync())
  tileset.style = new Cesium3DTileStyle({ color: "color('#e9e4da')" })
  const initial = Cartesian3.fromDegreesArray(squareRing(-74.0125, 40.7095, 0.0022).flat())
  let region = flattenTileset(ctx, tileset, initial, params.height)
  return {
    onParam: (_key, value) => region.setHeight(value as number),
    actions: {
      async draw() {
        const polygon = await ctx.guard(drawPolygon(ctx))
        region = flattenTileset(ctx, tileset, polygon, params.height)
      },
    },
  }
}

export default setup
