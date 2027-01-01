import type { FeatureMeta } from '@/cesium/types'

const meta: FeatureMeta = {
  id: 'wind',
  title: '全球风场',
  subtitle: '追踪气流方向与风速',
  category: 'data',
  summary: '气流沿真实气象数据的风向流动，颜色从蓝到红表示风速从低到高。',
  view: { lng: 128, lat: 24, height: 11000000, heading: 0, pitch: -90 },
  thumbView: { lng: 138, lat: 8, height: 4500000, heading: 335, pitch: -68 },
  params: {
    speed: { type: 'range', label: '流动速度', min: 0.2, max: 3, step: 0.1, default: 1 },
    length: { type: 'range', label: '尾迹长度', min: 0.1, max: 1, step: 0.05, default: 0.8 },
    width: { type: 'range', label: '线宽', min: 1, max: 5, step: 0.5, default: 2, unit: '像素' },
    density: { type: 'range', label: '气流密度', min: 0.1, max: 1, step: 0.05, default: 0.8 },
  },
}

export default meta
