import type { FeatureMeta } from '@/cesium/types'

const meta: FeatureMeta = {
  id: 'clouds',
  title: '全球体积云',
  category: 'environment',
  summary: '从太空一直飞进云层，云随太阳方向变亮变暗。',
  view: { lng: 112, lat: 28, height: 9000000, heading: 0, pitch: -90 },
  params: {
    coverage: { type: 'range', label: '云量', min: 0, max: 1, step: 0.01, default: 0.5 },
    density: { type: 'range', label: '浓度', min: 0.1, max: 2, step: 0.05, default: 1 },
    base: { type: 'range', label: '云底高度', min: 500, max: 8000, step: 100, default: 1800, unit: 'm' },
    thickness: { type: 'range', label: '云层厚度', min: 500, max: 8000, step: 100, default: 3800, unit: 'm' },
    wind: { type: 'range', label: '风速', min: 0, max: 10, step: 0.1, default: 1 },
    steps: { type: 'range', label: '采样步数', min: 24, max: 128, step: 8, default: 48 },
  },
}

export default meta
