import { WindLayer, type WindData } from 'cesium-wind-layer'
import type { FeatureSetup } from '@/cesium/types'

interface GribRecord { header: { nx: number; ny: number }; data: number[] }

// cesium-wind-layer 0.10.1 的 destroy() 每次都重新 bind，解绑不掉构造时注册的监听。让 bind 对同一实例返回同一函数即可修正。
const update = (WindLayer.prototype as any).updateViewerParameters
const bound = new WeakMap<object, () => void>()
update.bind = (layer: object) => {
  if (!bound.has(layer)) bound.set(layer, () => update.call(layer))
  return bound.get(layer)
}

/** GFS 经度为 0 至 360，转换为 -180 至 180；行顺序保持从北到南，由 flipY 处理。 */
export function toWindData([u, v]: GribRecord[]): WindData {
  const { nx: width, ny: height } = u.header
  const shift = (source: number[]) => {
    const array = new Float32Array(source.length)
    for (let row = 0; row < height; row++) for (let column = 0; column < width; column++) {
      array[row * width + column] = source[row * width + ((column + width / 2) % width)]
    }
    return { array }
  }
  return { u: shift(u.data), v: shift(v.data), width, height, bounds: { west: -180, south: -90, east: 179, north: 90 } }
}

const setup: FeatureSetup = async (ctx, params) => {
  const response = await ctx.guard(fetch('/data/wind/gfs.json', { signal: ctx.signal }))
  if (!response.ok) throw new Error(`风场数据加载失败（${response.status}）`)
  // 该库会直接改写 percentageChanged 且不恢复，先登记原值。
  ctx.set(ctx.viewer.camera, 'percentageChanged', 0.01)
  const layer = new WindLayer(ctx.viewer, toWindData(await ctx.guard(response.json())), {
    particlesTextureSize: 128, particleHeight: 10000, flipY: true, useViewerBounds: true, dynamic: true,
    lineWidth: { min: 1, max: 2.5 }, lineLength: { min: 20, max: params.length }, speedFactor: params.speed,
    colors: ['#3b6ea8', '#5fb3b3', '#f2d16b', '#e2703a', '#b3263a'],
  })
  ctx.onDispose(() => layer.destroy())
  return {
    onParam: () => layer.updateOptions({ speedFactor: params.speed, lineLength: { min: 20, max: params.length } }),
  }
}

export default setup
