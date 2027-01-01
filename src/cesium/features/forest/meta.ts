import type { FeatureMeta } from '@/cesium/types'

const meta: FeatureMeta = {
  id: 'forest',
  title: '自动植被',
  subtitle: '在山地种植混交林',
  category: 'environment',
  summary: '圈一片山地，自动长出松、阔叶和灌木混交的森林，走近能看清枝叶。',
  view: { lng: 103.6075, lat: 30.9985, height: 1420, heading: -8, pitch: -20 },
  thumbView: { lng: 103.5917, lat: 30.99039, height: 1848, heading: 40, pitch: -34 },
  params: {
    mix: {
      type: 'select', label: '林型', default: 'mixed',
      options: [{ label: '混交', value: 'mixed' }, { label: '针叶', value: 'conifer' }, { label: '阔叶', value: 'broadleaf' }],
    },
    hour: { type: 'range', label: '北京时间', min: 0, max: 24, step: 0.25, default: 9, unit: '时' },
    spacing: { type: 'range', label: '平均株距', min: 8, max: 40, step: 1, default: 10, unit: 'm' },
    wind: { type: 'range', label: '风力', min: 0, max: 1.5, step: 0.05, default: 0.35 },
    maxSlope: { type: 'range', label: '最大坡度', min: 10, max: 70, step: 1, default: 48, unit: '°' },
    maxAltitude: { type: 'range', label: '林线高度', min: 500, max: 5000, step: 50, default: 4000, unit: 'm' },
    followImagery: { type: 'toggle', label: '只种在有植被处', default: true },
    seed: { type: 'range', label: '随机种子', min: 1, max: 99, step: 1, default: 7 },
  },
  actions: [{ id: 'draw', label: '圈选种植范围', primary: true }],
}

export default meta
