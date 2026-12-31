import { SplitDirection, WebMapServiceImageryProvider } from 'cesium'
import type { FeatureSetup } from '@/cesium/types'

const setup: FeatureSetup = (ctx, params) => {
  ctx.set(ctx.scene, 'splitPosition', params.split / 100)
  const maps = ['TOPO-WMS', 'OSM-WMS'].map(name => {
    const source = new WebMapServiceImageryProvider({
      url: 'https://ows.terrestris.de/osm/service', layers: name,
      parameters: { version: '1.1.1', format: 'image/png', transparent: true },
      maximumLevel: 16, enablePickFeatures: false,
      credit: '© OpenStreetMap contributors · terrestris · SRTM',
    })
    ctx.listen(source.errorEvent, () => {
      if (params.layer === name) ctx.report([{ label: '瓦片加载失败', value: '请检查网络或切换地图' }])
    })
    return { name, layer: ctx.addImagery(source) }
  })
  const update = () => {
    ctx.scene.splitPosition = params.split / 100
    for (const { name, layer } of maps) {
      layer.show = params.layer === name
      layer.alpha = params.opacity
      layer.splitDirection = params.compare ? SplitDirection.RIGHT : SplitDirection.NONE
    }
    ctx.report([{ label: '地图服务', value: `terrestris · ${params.layer}` }])
  }
  update()
  return { onParam: update }
}
export default setup
