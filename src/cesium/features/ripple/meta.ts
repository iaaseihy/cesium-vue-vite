import type { FeatureMeta } from '@/cesium/types'

const meta: FeatureMeta = {
  id: 'ripple',
  title: '扩散与雷达扫描',
  subtitle: '贴地圆环与扇形扫掠',
  category: 'effects',
  summary: '贴着地形起伏的扩散圆环和雷达扫描。',
  view: { lng: 103.606, lat: 30.965, height: 4800, heading: 0, pitch: -40 },
  thumbView: { lng: 103.62399, lat: 30.98668, height: 2216, heading: 320, pitch: -36 },
  params: {
    mode: { type: 'select', label: '样式', options: [{ label: '扩散圆环', value: 'ripple' }, { label: '雷达扫描', value: 'radar' }], default: 'ripple' },
    color: { type: 'color', label: '颜色', default: '#5fe0c8' },
    radius: { type: 'range', label: '半径', min: 200, max: 3000, step: 100, default: 1500, unit: 'm' },
    speed: { type: 'range', label: '速度', min: 0.1, max: 2, step: 0.1, default: 0.4 },
  },
}

export default meta
