import type { FeatureMeta } from '@/cesium/types'

const meta: FeatureMeta = {
  id: 'wms', title: 'WMS 图层', subtitle: '地形图、街道图与卫星底图', category: 'data',
  summary: '在阿尔卑斯山上叠加公开地图。调整不透明度或拖动分界线，对照卫星影像。',
  view: { lng: 8.2, lat: 46.6, height: 230000, heading: 0, pitch: -90 },
  thumbView: { lng: 8.2, lat: 45.98, height: 120000, heading: 0, pitch: -60 },
  params: {
    layer: { type: 'select', label: '地图', default: 'TOPO-WMS', options: [
      { label: '地形图', value: 'TOPO-WMS' }, { label: '街道图', value: 'OSM-WMS' },
    ] },
    opacity: { type: 'range', label: '不透明度', min: 0, max: 1, step: 0.05, default: 0.95 },
    compare: { type: 'toggle', label: '卷帘对照', default: true },
    split: { type: 'range', label: '分界位置', min: 0, max: 100, step: 1, default: 42, unit: '%' },
  },
}
export default meta
