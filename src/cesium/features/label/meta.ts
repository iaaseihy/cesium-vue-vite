import type { FeatureMeta } from '@/cesium/types'

const meta: FeatureMeta = {
  id: 'label', title: '地图标注', subtitle: '点选位置，添加地名与说明', category: 'data',
  summary: '填写名称后点击地图添加标注，留空自动编号。点击已有标注可改名或删除，离开页面不保存。',
  view: { lng: 120.145, lat: 30.225, height: 6200, heading: 0, pitch: -68 },
  thumbView: { lng: 120.15877, lat: 30.222, height: 1947, heading: 330, pitch: -40 },
  params: {
    name: { type: 'text', label: '名称', default: '', placeholder: '输入标注名称' },
    color: { type: 'color', label: '标注颜色', default: '#ffbc55' },
    size: { type: 'range', label: '字号', min: 12, max: 24, step: 1, default: 16, unit: 'px' },
    avoid: { type: 'toggle', label: '自动避让', default: true },
  },
  actions: [{ id: 'rename', label: '修改名称', primary: true }, { id: 'remove', label: '删除选中' }, { id: 'reset', label: '恢复示例' }],
}
export default meta
