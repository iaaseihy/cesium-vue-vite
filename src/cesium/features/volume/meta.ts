import type { FeatureMeta } from '@/cesium/types'

const meta: FeatureMeta = {
  id: 'volume',
  title: '体渲染',
  subtitle: '剖切三维数据与等值面',
  category: 'data',
  summary: '看清一团三维数据的内部，可剖切、可切换等值面。当前为程序生成的演示数据。',
  view: { lng: 103.62, lat: 30.86, height: 7200, heading: 0, pitch: -20 },
  thumbView: { lng: 103.59748, lat: 31.07868, height: 7571, heading: 159, pitch: -28 },
  params: {
    mode: { type: 'select', label: '显示方式', options: [{ label: '半透明体', value: 'volume' }, { label: '等值面', value: 'surface' }], default: 'volume' },
    threshold: { type: 'range', label: '最低显示值', min: 0.02, max: 0.95, step: 0.01, default: 0.08 },
    opacity: { type: 'range', label: '浓度', min: 0.1, max: 3, step: 0.1, default: 1 },
    top: { type: 'range', label: '剖切高度', min: 0.05, max: 1, step: 0.01, default: 1 },
    steps: { type: 'range', label: '采样步数', min: 32, max: 256, step: 16, default: 128 },
  },
}

export default meta
