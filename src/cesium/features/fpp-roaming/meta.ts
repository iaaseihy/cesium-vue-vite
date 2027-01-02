import type { FeatureMeta } from '@/cesium/types'

const meta: FeatureMeta = {
  id: 'fpp-roaming', title: '第一人称漫游', subtitle: '沿山间路标贴地行走', category: 'motion',
  summary: 'WASD 行走，拖动画面或按左右键转向。沿金色引导线寻找三个路标，可在 352 米见方的区域内自由探索。',
  view: { lng: 103.606, lat: 31.005, height: 695, heading: 0, pitch: -7 },
  thumbView: { lng: 103.60532, lat: 31.0051, height: 783.7, heading: 50, pitch: -50 },
  params: {
    speed: { type: 'range', label: '步行速度', min: 1, max: 15, step: 0.5, default: 4, unit: 'm/s' },
    eye: { type: 'range', label: '视点离地', min: 1.5, max: 25, step: 0.5, default: 4, unit: 'm' },
    auto: { type: 'toggle', label: '自动前进', default: false },
    guide: { type: 'toggle', label: '显示路标', default: true },
  },
  actions: [{ id: 'reset', label: '回到起点', primary: true }],
}
export default meta
