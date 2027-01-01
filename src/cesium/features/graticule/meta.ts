import type { FeatureMeta } from '@/cesium/types'

const meta: FeatureMeta = {
  id: 'graticule', title: '经纬网格', subtitle: '缩放时自动调整间隔', category: 'data',
  summary: '经纬线随地图缩放自动加密。移动鼠标查看所在位置的经纬度。',
  view: { lng: 112, lat: 25.5, height: 6200000, heading: 0, pitch: -90 },
  thumbView: { lng: 108, lat: 15, height: 3500000, heading: 15, pitch: -65 },
  params: {
    density: { type: 'range', label: '网格密度', min: 5, max: 18, step: 1, default: 11 },
    color: { type: 'color', label: '网格颜色', default: '#92efff' },
    labels: { type: 'toggle', label: '显示度数', default: true },
  },
}
export default meta
