import type { FeatureMeta } from '@/cesium/types'

const meta: FeatureMeta = {
  id: 'terrain-cut',
  title: '地形整平与量方',
  subtitle: '计算挖方与填方体积',
  category: 'terrain',
  summary: '圈一块地，设定标高，同时看到整平后的地形和挖填方量。',
  view: { lng: 103.606, lat: 30.985, height: 2300, heading: 0, pitch: -38 },
  thumbView: { lng: 103.59664, lat: 31.00446, height: 1455, heading: 85, pitch: -42 },
  params: {
    offset: { type: 'range', label: '相对平均高程', min: -100, max: 100, step: 1, default: 0, unit: 'm' },
    spacing: { type: 'range', label: '采样间距', min: 5, max: 50, step: 5, default: 20, unit: 'm' },
  },
  actions: [{ id: 'draw', label: '圈选范围', primary: true }, { id: 'balance', label: '挖填平衡' }],
}

export default meta
