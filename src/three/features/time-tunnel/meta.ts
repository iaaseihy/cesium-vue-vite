import type { FeatureMeta } from '@/three/types'

const meta: FeatureMeta = {
  id: 'time-tunnel',
  title: '时光隧道',
  subtitle: '穿行于流动的光影中',
  category: 'scene',
  summary: '站在金属平台上，沿着流动的隧道向前穿行。',
  view: { position: [0, 0, 500], target: [0, 0, 470], fov: 45 },
  params: {
    speed: { type: 'range', label: '穿行速度', min: 0, max: 3, step: 0.1, default: 1 },
    cycle: { type: 'toggle', label: '颜色循环', default: true },
    color: { type: 'color', label: '固定颜色', default: '#5fb3e0' },
  },
}

export default meta
