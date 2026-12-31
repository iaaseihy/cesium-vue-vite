import { Color, HeightReference, PolylineGlowMaterialProperty } from 'cesium'
import { groundWalk } from '@/cesium/tools/groundWalk'
import type { FeatureSetup } from '@/cesium/types'

const setup: FeatureSetup = async (ctx, params) => {
  const walk = await ctx.guard(groundWalk(ctx, params, 103.606, 31.005))
  const gold = Color.fromCssColorString('#ffd166')
  const route = [[0, 0], [-3, 22], [8, 63], [-8, 130]]
  ctx.addEntity({ polyline: {
    positions: route.map(([x, y]) => walk.position(x, y)), width: 10, clampToGround: true,
    material: new PolylineGlowMaterialProperty({ color: gold, glowPower: 0.32 }),
  } })
  route.slice(1).forEach(([x, y], i) => {
    ctx.addEntity({ position: walk.position(x, y, 3), label: {
      text: `路标 0${i + 1}`, showBackground: true, fillColor: gold, font: 'bold 16px sans-serif',
      disableDepthTestDistance: Infinity,
    } })
    ctx.addEntity({ position: walk.position(x, y), point: {
      color: gold, outlineColor: Color.WHITE, outlineWidth: 2, pixelSize: 11, heightReference: HeightReference.CLAMP_TO_GROUND,
    } })
  })
  ctx.entities.show = params.guide
  return { onParam() { ctx.entities.show = params.guide }, actions: { reset: walk.reset } }
}
export default setup
