import type { FeatureMeta } from '@/cesium/types'

const meta: FeatureMeta = {
  id: 'walker', title: '青城山 · 林间漫游', subtitle: '第三人称贴地行走', category: 'motion',
  summary: 'WASD 移动，拖动画面转向。在林间沿步道行走。',
  view: { lng: 103.606, lat: 31.005, height: 695, heading: 0, pitch: -17 },
  thumbView: { lng: 103.605988, lat: 31.004961, height: 693.6, heading: 15, pitch: -11 },
  params: {
    speed: { type: 'range', label: '行走速度', min: 0.5, max: 5, step: 0.5, default: 2, unit: 'm/s' },
    range: { type: 'range', label: '跟随距离', min: 4, max: 10, step: 0.5, default: 6, unit: 'm' },
    auto: { type: 'toggle', label: '自动前进', default: false },
    trail: { type: 'toggle', label: '显示步道', default: true },
  },
  actions: [{ id: 'reset', label: '回到起点', primary: true }],
}
export default meta
