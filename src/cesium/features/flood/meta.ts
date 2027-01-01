import type { FeatureMeta } from '@/cesium/types'

export const MAX_LEVEL = 200
const meta: FeatureMeta = {
  id: 'flood', title: '淹没分析', subtitle: '观察水位上涨与淹没范围', category: 'analysis',
  summary: '水位相对范围内最低采样点。仅按地形高程估算，不考虑水流、堤坝或水域连通性。',
  view: { lng: 103.585, lat: 30.976, height: 3400, heading: 0, pitch: -40 },
  thumbView: { lng: 103.60175, lat: 30.98789, height: 1917, heading: 320, pitch: -30 },
  params: {
    level: { type: 'range', label: '相对水位', min: 0, max: MAX_LEVEL, step: 0.1, default: 45, unit: 'm' },
    speed: { type: 'range', label: '上涨速度', min: 0.5, max: 20, step: 0.5, default: 4, unit: 'm/s' },
  },
  actions: [
    { id: 'start', label: '开始上涨', primary: true }, { id: 'pause', label: '暂停' },
    { id: 'reset', label: '水位归零' }, { id: 'draw', label: '圈选范围' },
  ],
}
export default meta
