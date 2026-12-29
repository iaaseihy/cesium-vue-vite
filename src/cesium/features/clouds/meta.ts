import type { FeatureMeta } from '@/cesium/types'

const meta: FeatureMeta = {
  id: 'clouds',
  title: '全球体积云',
  category: 'environment',
  summary: '真实的全球云图，从太空一直飞进云层，云会在地面投下影子。',
  view: { lng: 112, lat: 28, height: 9000000, heading: 0, pitch: -90 },
  params: {
    hour: { type: 'range', label: '北京时间', min: 0, max: 24, step: 0.25, default: 9.5, unit: '时' },
    coverage: { type: 'range', label: '云量', min: 0, max: 1, step: 0.01, default: 0.5 },
    density: { type: 'range', label: '浓度', min: 0.1, max: 2, step: 0.05, default: 1 },
    base: { type: 'range', label: '云底高度', min: 500, max: 8000, step: 100, default: 1800, unit: 'm' },
    thickness: { type: 'range', label: '云层厚度', min: 500, max: 8000, step: 100, default: 3800, unit: 'm' },
    wind: { type: 'range', label: '风速', min: 0, max: 10, step: 0.1, default: 1 },
    quality: {
      type: 'select', label: '画质', default: 'medium',
      options: [{ label: '流畅', value: 'low' }, { label: '标准', value: 'medium' }, { label: '精细', value: 'high' }],
    },
  },
}

export default meta
