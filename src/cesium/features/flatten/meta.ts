import type { FeatureMeta } from '@/cesium/types'

const meta: FeatureMeta = {
  id: 'flatten',
  title: '模型压平',
  subtitle: '按指定高度压平建筑',
  category: 'tiles',
  summary: '圈选范围内的建筑被压到指定高度，给新方案腾出位置。',
  view: { lng: -74.0125, lat: 40.697, height: 900, heading: 0, pitch: -32 },
  thumbView: { lng: -74.007822, lat: 40.707027, height: 592.8, heading: 305, pitch: -56 },
  params: { height: { type: 'range', label: '压平高度', min: -60, max: 200, step: 1, default: -30, unit: 'm' } },
  actions: [{ id: 'draw', label: '圈选压平范围', primary: true }],
}

export default meta
