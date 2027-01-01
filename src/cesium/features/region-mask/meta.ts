import type { FeatureMeta } from '@/cesium/types'

const meta: FeatureMeta = {
  id: 'region-mask', title: '区域遮罩', subtitle: '突出显示边界内的影像', category: 'effects',
  summary: '江苏省及离散小岛保持清晰，周围区域压暗。在中国东部范围内也可自绘边界。',
  view: { lng: 119.5, lat: 32.9, height: 1110000, heading: 0, pitch: -90 },
  thumbView: { lng: 119.05, lat: 29.4, height: 372750, heading: 9, pitch: -49 },
  params: {
    color: { type: 'color', label: '遮罩颜色', default: '#061c36' },
    opacity: { type: 'range', label: '不透明度', min: 0, max: 1, step: 0.05, default: 0.85 },
    outline: { type: 'toggle', label: '显示边界', default: true },
    inverse: { type: 'toggle', label: '反向遮罩', default: false },
  },
  actions: [{ id: 'draw', label: '圈选范围', primary: true }, { id: 'reset', label: '恢复江苏边界' }],
}
export default meta
