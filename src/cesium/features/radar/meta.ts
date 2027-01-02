import type { FeatureMeta } from '@/cesium/types'

const meta: FeatureMeta = {
  id: 'radar', title: '气象雷达回波', subtitle: '剖看强对流核心', category: 'environment',
  summary: '合成雷达回波，非实测天气。由弱到强依次为蓝、绿、黄、红、紫。降低剖切高度可查看内部。',
  view: { lng: 104.1, lat: 30.05, height: 39500, heading: 0, pitch: -25 },
  thumbView: { lng: 103.79415, lat: 30.41497, height: 32695, heading: 40, pitch: -36 },
  params: {
    threshold: { type: 'range', label: '最低反射率', min: 5, max: 60, step: 1, default: 17, unit: 'dBZ' },
    top: { type: 'range', label: '剖切高度', min: 1, max: 16, step: 0.5, default: 16, unit: 'km' },
    opacity: { type: 'range', label: '浓度', min: 0.1, max: 2, step: 0.1, default: 0.7 },
    steps: { type: 'range', label: '采样步数', min: 48, max: 256, step: 16, default: 144 },
  },
}
export default meta
