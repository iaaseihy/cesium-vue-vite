import type { FeatureMeta } from '@/cesium/types'

const meta: FeatureMeta = {
  id: 'light-wall',
  title: '泛光墙',
  subtitle: '沿地形升起发光边界',
  category: 'effects',
  summary: '沿圈选边界升起一圈发光的墙，底边贴合地形。',
  view: { lng: 103.606, lat: 30.975, height: 3400, heading: 0, pitch: -36 },
  thumbView: { lng: 103.61937, lat: 30.99135, height: 1506, heading: 320, pitch: -24 },
  params: {
    color: { type: 'color', label: '颜色', default: '#ff9a3c' },
    height: { type: 'range', label: '墙高', min: 50, max: 1000, step: 10, default: 300, unit: 'm' },
    speed: { type: 'range', label: '速度', min: 0.1, max: 2, step: 0.1, default: 0.5 },
  },
  actions: [{ id: 'draw', label: '圈选边界', primary: true }],
}

export default meta
