import type { FeatureMeta } from '@/engine/types'

const meta: FeatureMeta = {
  id: 'ocean',
  title: '全球水体',
  category: 'environment',
  summary: '全球海洋和大型湖泊有波浪、反光与昼夜变化。',
  view: { lng: 122.4, lat: 24.6, height: 60, heading: 120, pitch: -6 },
  params: {
    waveHeight: { type: 'range', label: '波浪强度', min: 0, max: 3, step: 0.05, default: 1 },
    speed: { type: 'range', label: '波速', min: 0, max: 3, step: 0.1, default: 1 },
    opacity: { type: 'range', label: '不透明度', min: 0, max: 1, step: 0.01, default: 0.92 },
    deepColor: { type: 'color', label: '深水颜色', default: '#06263d' },
    shallowColor: { type: 'color', label: '受光颜色', default: '#1b6f86' },
  },
}

export default meta
