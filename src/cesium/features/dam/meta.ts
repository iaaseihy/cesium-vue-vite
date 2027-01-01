import type { FeatureMeta } from '@/cesium/types'

const meta: FeatureMeta = {
  id: 'dam', title: '水坝开闸', subtitle: '八孔闸门与泄洪水流', category: 'tiles',
  summary: '选择闸门组并调节开度，观察水流和上下游水位差。水量变化仅为示意，非水力计算。',
  view: { lng: 109.00705, lat: 30.93588, height: 384, heading: 270, pitch: -12 },
  thumbView: { lng: 109.00635, lat: 30.93547, height: 371, heading: 275, pitch: -13 },
  params: {
    gates: { type: 'select', label: '闸门', default: 'all', options: [
      { label: '全部', value: 'all' }, { label: '表孔 1–4', value: 'upper' }, { label: '底孔 5–8', value: 'lower' },
    ] },
    opening: { type: 'range', label: '开度', min: 0, max: 100, step: 5, default: 75, unit: '%' },
    upper: { type: 'range', label: '上游初始', min: 244, max: 315, step: 1, default: 308, unit: 'm' },
    lower: { type: 'range', label: '下游初始', min: 165, max: 220, step: 1, default: 175, unit: 'm' },
  },
  actions: [{ id: 'toggle', label: '开闸 / 关闸', primary: true }, { id: 'reset', label: '恢复初始水位' }],
}
export default meta
