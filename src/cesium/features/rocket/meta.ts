import type { FeatureMeta } from '@/cesium/types'

const meta: FeatureMeta = {
  id: 'rocket', title: '火箭发射', subtitle: '点火升空与多级分离', category: 'motion',
  summary: '从发射台跟随升空，观察助推器、整流罩和级间分离。拖动进度可逐段回看，轨迹与时间为演示值。',
  view: { lng: 104.2004, lat: 30.3948, height: 650, heading: 0, pitch: -10 },
  thumbView: { lng: 104.200007, lat: 30.395058, height: 666.5, heading: 18, pitch: -11 },
  params: {
    time: { type: 'range', label: '进度', min: 0, max: 60, step: 0.1, default: 6, unit: 's' },
    speed: { type: 'range', label: '播放速度', min: 0.25, max: 3, step: 0.25, default: 1, unit: '×' },
    follow: { type: 'toggle', label: '跟随火箭', default: true },
  },
  actions: [{ id: 'play', label: '播放 / 暂停', primary: true }, { id: 'launch', label: '重新发射' }],
}
export default meta
