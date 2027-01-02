import type { FeatureMeta } from '@/cesium/types'

const meta: FeatureMeta = {
  id: 'terrain-analysis',
  title: '坡度与等高线',
  subtitle: '查看地势起伏与高程',
  category: 'analysis',
  summary: '给地形按坡度或高程上色，并叠加等高线。',
  view: { lng: 103.606, lat: 30.96, height: 5200, heading: 0, pitch: -38 },
  thumbView: { lng: 103.63084, lat: 30.97963, height: 2548, heading: 320, pitch: -34 },
  params: {
    mode: { type: 'select', label: '着色', options: [{ label: '坡度', value: 'slope' }, { label: '高程', value: 'elevation' }], default: 'slope' },
    spacing: { type: 'range', label: '等高距', min: 10, max: 200, step: 10, default: 50, unit: 'm' },
  },
}

export default meta
