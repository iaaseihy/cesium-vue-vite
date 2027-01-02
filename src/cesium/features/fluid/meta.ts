import type { FeatureMeta } from '@/cesium/types'

const meta: FeatureMeta = {
  id: 'fluid', title: '山谷水流推演', subtitle: '移动水源，观察地形分流', category: 'analysis',
  summary: '在方框内单击布设水源。积水会沿低处扩散、绕过山脊。仅作流向演示，不可用于洪水预报。',
  view: { lng: 103.585, lat: 30.977, height: 3930, heading: 0, pitch: -45 },
  thumbView: { lng: 103.56152, lat: 30.98101, height: 2705, heading: 40, pitch: -36 },
  params: {
    inflow: { type: 'range', label: '补水强度', min: 0, max: 6, step: 0.2, default: 2.4 },
    spread: { type: 'range', label: '扩散速度', min: 0.1, max: 1, step: 0.1, default: 0.8 },
    opacity: { type: 'range', label: '不透明度', min: 0.1, max: 1, step: 0.05, default: 0.9 },
    pause: { type: 'toggle', label: '暂停推演', default: false },
  },
  actions: [{ id: 'reset', label: '从水源重演', primary: true }, { id: 'clear', label: '清空积水' }],
}
export default meta
