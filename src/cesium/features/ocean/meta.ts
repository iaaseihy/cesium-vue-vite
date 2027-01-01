import type { FeatureMeta } from '@/cesium/types'

const meta: FeatureMeta = {
  id: 'ocean',
  title: '全球水体',
  subtitle: '海浪、浪花与日光',
  category: 'environment',
  summary: '海浪随风速和风向变化，阳光在海面铺出光带，从浪尖到太空都连续。',
  view: { lng: 122.9, lat: 24.2, height: 42, heading: 78, pitch: -7 },
  thumbView: { lng: 122.9, lat: 24.2, height: 28, heading: 78, pitch: -12 },
  params: {
    hour: { type: 'range', label: '北京时间', min: 0, max: 24, step: 0.25, default: 6.5, unit: '时' },
    wind: { type: 'range', label: '风速', min: 1, max: 22, step: 0.5, default: 8, unit: 'm/s' },
    direction: { type: 'range', label: '风向', min: 0, max: 359, step: 1, default: 60, unit: '°' },
    foam: { type: 'range', label: '浪花', min: 0, max: 2, step: 0.05, default: 1 },
    speed: { type: 'range', label: '时间流速', min: 0, max: 3, step: 0.1, default: 1 },
    opacity: { type: 'range', label: '不透明度', min: 0, max: 1, step: 0.01, default: 0.94 },
    deepColor: { type: 'color', label: '深水颜色', default: '#04283a' },
    scatterColor: { type: 'color', label: '透光颜色', default: '#1f8f8a' },
  },
}

export default meta
