import type { FeatureMeta } from '@/cesium/types'

const meta: FeatureMeta = {
  id: 'heatmap', title: '3D 热力图', subtitle: '从地形上升起的密度柱', category: 'data',
  summary: '点位越密、权重越大，热力柱就越高。调大半径可看到相邻热点连成一片。',
  view: { lng: 118.061, lat: 36.557, height: 17400, heading: 0, pitch: -34 },
  thumbView: { lng: 118.18676, lat: 36.66105, height: 16020, heading: 328, pitch: -42 },
  params: {
    radius: { type: 'range', label: '半径', min: 600, max: 4200, step: 100, default: 2100, unit: 'm' },
    intensity: { type: 'range', label: '强度', min: 0.1, max: 3, step: 0.1, default: 1 },
    opacity: { type: 'range', label: '不透明度', min: 0, max: 1, step: 0.05, default: 0.9 },
    palette: { type: 'select', label: '色带', default: 'fire', options: [
      { label: '热力红黄', value: 'fire' }, { label: '蓝绿', value: 'ocean' }, { label: '紫粉', value: 'orchid' },
    ] },
  },
}
export default meta
