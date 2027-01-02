import type { FeatureMeta } from '@/cesium/types'

const meta: FeatureMeta = {
  id: 'clip',
  title: '裁剪挖洞',
  subtitle: '圈选并裁剪地形与建筑',
  category: 'tiles',
  summary: '圈选范围内的地形和建筑被挖掉，也可以反过来只保留范围内的部分。',
  view: { lng: -74.0125, lat: 40.697, height: 900, heading: 0, pitch: -32 },
  thumbView: { lng: -74.017178, lat: 40.707027, height: 592.8, heading: 55, pitch: -56 },
  params: { inverse: { type: 'toggle', label: '只保留范围内', default: false } },
  actions: [{ id: 'draw', label: '圈选裁剪范围', primary: true }],
}

export default meta
