import type { FeatureMeta } from '@/cesium/types'

const meta: FeatureMeta = {
  id: 'sightline', title: '地形通视分析', subtitle: '找出视线被山脊挡住的位置', category: 'analysis',
  summary: '单击两点确定视线，Esc 取消。绿色为可见段，红色为首个遮挡之后的部分。只分析地形，不含建筑、树木。',
  view: { lng: 103.584, lat: 30.972, height: 3320, heading: 0, pitch: -34 },
  thumbView: { lng: 103.59864, lat: 30.98956, height: 2053, heading: 320, pitch: -32 },
  params: {
    eye: { type: 'range', label: '观察离地', min: 1, max: 300, step: 1, default: 15, unit: 'm' },
    target: { type: 'range', label: '目标离地', min: 1, max: 300, step: 1, default: 30, unit: 'm' },
    ground: { type: 'toggle', label: '贴地轨迹', default: true },
  },
  actions: [{ id: 'pick', label: '重选两点', primary: true }, { id: 'reset', label: '恢复示例' }],
}
export default meta
