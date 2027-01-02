import type { FeatureMeta } from '@/cesium/types'

const meta: FeatureMeta = {
  id: 'city-transit', title: '数字城市 · 公交', subtitle: '武汉白模与早高峰轨迹', category: 'motion',
  summary: '回放 2017 年 8 月 1 日武汉的 18 条历史公交轨迹，并非实时定位。点击车辆跟随，点击空处退出。',
  view: { lng: 114.392, lat: 30.476, height: 3550, heading: 0, pitch: -47 },
  thumbView: { lng: 114.37547, lat: 30.48034, height: 1996, heading: 30, pitch: -38 },
  params: {
    minute: { type: 'range', label: '距 06:22', min: 0, max: 156, step: 1, default: 38, unit: 'min' },
    speed: { type: 'range', label: '回放倍速', min: 1, max: 120, step: 1, default: 12, unit: '×' },
    paths: { type: 'toggle', label: '显示线路', default: true },
    buildings: { type: 'toggle', label: '白模建筑', default: true },
  },
  actions: [{ id: 'play', label: '播放 / 暂停', primary: true }, { id: 'overview', label: '全市总览' }],
}
export default meta
