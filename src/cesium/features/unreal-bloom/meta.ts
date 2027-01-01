import type { FeatureMeta } from '@/cesium/types'

const meta: FeatureMeta = {
  id: 'unreal-bloom', title: '城市泛光', subtitle: '高楼灯光与柔和光晕', category: 'effects',
  summary: '曼哈顿高楼在夜色中发光。提高阈值可让光晕只留在最亮的楼宇周围。',
  view: { lng: -74.0125, lat: 40.692, height: 1100, heading: 0, pitch: -25 },
  thumbView: { lng: -74.00468, lat: 40.69924, height: 572, heading: 330, pitch: -24 },
  params: {
    enabled: { type: 'toggle', label: '开启泛光', default: true },
    threshold: { type: 'range', label: '亮度阈值', min: 0, max: 1, step: 0.01, default: 0.46 },
    strength: { type: 'range', label: '泛光强度', min: 0, max: 3, step: 0.05, default: 1.35 },
    radius: { type: 'range', label: '光晕半径', min: 2, max: 48, step: 1, default: 21, unit: 'px' },
    glowOnly: { type: 'toggle', label: '仅看光晕', default: false },
  },
}
export default meta
