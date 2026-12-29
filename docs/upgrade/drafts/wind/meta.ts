import type { FeatureMeta } from '@/engine/types'

const meta: FeatureMeta = {
  id: 'wind',
  title: '全球风场',
  category: 'data',
  summary: '粒子沿真实气象数据的风向流动，颜色表示风速。',
  view: { lng: 125, lat: 25, height: 12000000, heading: 0, pitch: -90 },
  params: {
    speed: { type: 'range', label: '流动速度', min: 0.1, max: 5, step: 0.1, default: 1 },
    length: { type: 'range', label: '尾迹长度', min: 20, max: 200, step: 10, default: 100 },
  },
}

export default meta
