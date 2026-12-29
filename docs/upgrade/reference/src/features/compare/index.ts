import { SplitDirection, UrlTemplateImageryProvider } from 'cesium'
import type { FeatureSetup } from '@/engine/types'

const setup: FeatureSetup = (ctx, params) => {
  const layer = ctx.addImagery(new UrlTemplateImageryProvider({
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', maximumLevel: 19, credit: '© OpenStreetMap contributors',
  }))
  layer.splitDirection = SplitDirection.RIGHT
  ctx.set(ctx.scene, 'splitPosition', params.position / 100)
  return { onParam: (_key, value) => { ctx.scene.splitPosition = (value as number) / 100 } }
}

export default setup
