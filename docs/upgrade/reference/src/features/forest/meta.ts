import type { FeatureMeta } from '@/engine/types'

const meta: FeatureMeta = {
  id: 'forest',
  title: '自动植被',
  category: 'environment',
  summary: '在地形上圈一片范围，自动种出随风摆动的针叶林。',
  view: { lng: 103.606, lat: 30.992, height: 1500, heading: 0, pitch: -32 },
  params: {
    spacing: { type: 'range', label: '平均株距', min: 8, max: 40, step: 1, default: 14, unit: 'm' },
    maxAltitude: { type: 'range', label: '林线高度', min: 500, max: 5000, step: 50, default: 4000, unit: 'm' },
    wind: { type: 'range', label: '风力', min: 0, max: 1.5, step: 0.05, default: 0.35 },
    seed: { type: 'range', label: '随机种子', min: 1, max: 99, step: 1, default: 7 },
  },
  actions: [{ id: 'draw', label: '圈选种植范围', primary: true }],
}

export default meta
