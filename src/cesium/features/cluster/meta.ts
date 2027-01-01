import type { FeatureMeta } from '@/cesium/types'

const meta: FeatureMeta = {
  id: 'cluster',
  title: '点聚合',
  subtitle: '按距离合并学校点位',
  category: 'data',
  summary: '相距很近的学校合并成一个数字，放大后自动散开，点击查看名称。',
  view: { lng: 120.321, lat: 36.215, height: 60000, heading: 0, pitch: -90 },
  thumbView: { lng: 121.03696, lat: 36.22681, height: 107104, heading: 279, pitch: -58 },
  params: {
    enabled: { type: 'toggle', label: '启用聚合', default: true },
    range: { type: 'range', label: '聚合距离', min: 10, max: 150, step: 5, default: 50, unit: 'px' },
  },
}

export default meta
