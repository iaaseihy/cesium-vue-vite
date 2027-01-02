import type { FeatureMeta } from '@/cesium/types'

const meta: FeatureMeta = {
  id: 'classification', title: '建筑单体化', subtitle: '圈出楼宇，逐层查看', category: 'tiles',
  summary: '悬停预览、单击选层。也可沿另一栋楼的屋顶圈选。层数和层高为示意，基底采用椭球高。',
  view: { lng: -74.0208, lat: 40.71274, height: 390, heading: 90, pitch: -20 },
  thumbView: { lng: -74.01889, lat: 40.71032, height: 655, heading: 60, pitch: -40 },
  params: {
    count: { type: 'range', label: '层数', min: 1, max: 40, step: 1, default: 20 },
    spacing: { type: 'range', label: '层高', min: 2, max: 25, step: 0.5, default: 21, unit: 'm' },
    base: { type: 'range', label: '基底高度', min: -80, max: 500, step: 1, default: -28, unit: 'm' },
    whole: { type: 'toggle', label: '整栋高亮', default: false },
  },
  actions: [{ id: 'draw', label: '圈选建筑', primary: true }, { id: 'reset', label: '恢复示例' }],
}
export default meta
