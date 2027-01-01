import type { FeatureMeta } from '@/cesium/types'

const meta: FeatureMeta = {
  id: 'measure', title: '交互测量', subtitle: '距离、面积与两点高差', category: 'analysis',
  summary: '选择测量方式后，左键加点，右键结束。高差取两点后自动完成。退格撤销，Esc 取消。',
  view: { lng: 103.606, lat: 30.985, height: 2300, heading: 0, pitch: -38 },
  thumbView: { lng: 103.6055, lat: 30.99809, height: 1890, heading: 0, pitch: -60 },
  actions: [
    { id: 'distance', label: '测距离', primary: true }, { id: 'area', label: '测面积' },
    { id: 'height', label: '测高差' }, { id: 'clear', label: '清空' },
  ],
}
export default meta
