import type { FeatureMeta } from '@/cesium/types'

const meta: FeatureMeta = {
  id: 'arc-lines',
  title: '飞线',
  subtitle: '城市之间的弧形流光',
  category: 'effects',
  summary: '从一座城市飞向多座城市的弧形流光线。',
  view: { lng: 108, lat: 14, height: 4200000, heading: 0, pitch: -62 },
  thumbView: { lng: 107, lat: 18.5, height: 2250000, heading: 0, pitch: -56 },
  params: {
    color: { type: 'color', label: '颜色', default: '#ffd166' },
    lift: { type: 'range', label: '弧高', min: 0.05, max: 0.5, step: 0.01, default: 0.2 },
    speed: { type: 'range', label: '速度', min: 0.1, max: 2, step: 0.1, default: 0.5 },
  },
}

export default meta
