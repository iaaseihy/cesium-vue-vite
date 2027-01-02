import type { FeatureMeta } from '@/cesium/types'

const meta: FeatureMeta = {
  id: 'compare',
  title: '影像卷帘',
  subtitle: '拖动对比两幅影像',
  category: 'analysis',
  summary: '左右两份影像用一条分界线对比，拖动滑块移动分界线。',
  view: { lng: 116.391, lat: 39.905, height: 12000, heading: 0, pitch: -90 },
  thumbView: { lng: 116.391, lat: 39.905, height: 6000, heading: 0, pitch: -90 },
  params: { position: { type: 'range', label: '分界位置', min: 0, max: 100, step: 1, default: 50, unit: '%' } },
}

export default meta
