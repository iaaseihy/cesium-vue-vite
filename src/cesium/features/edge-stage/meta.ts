import type { FeatureMeta } from '@/cesium/types'

const meta: FeatureMeta = {
  id: 'edge-stage', title: '建筑描边', subtitle: '从街区轮廓中选中一栋楼', category: 'effects',
  summary: '初始显示整个街区的轮廓。单击楼宇仅描亮选中建筑，点击空处恢复全景。',
  view: { lng: -74.0125, lat: 40.697, height: 950, heading: 0, pitch: -31 },
  thumbView: { lng: -74.02032, lat: 40.69924, height: 572, heading: 30, pitch: -24 },
  params: {
    enabled: { type: 'toggle', label: '显示描边', default: true },
    color: { type: 'color', label: '轮廓颜色', default: '#39e5ff' },
    width: { type: 'range', label: '线宽', min: 1, max: 5, step: 0.5, default: 1.5, unit: 'px' },
    fill: { type: 'range', label: '选中填充', min: 0, max: 1, step: 0.05, default: 0.35 },
  },
  actions: [{ id: 'clear', label: '恢复全景' }],
}
export default meta
