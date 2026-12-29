import { Cartographic, type Viewer } from 'cesium'
import type { LngLat } from '@/lib/geo'
import { ringBounds } from '@/lib/geo'

const MAX_LEVEL = 17
const MAX_TILES = 36
/** 每张瓦片缩成这么多像素，17 级时约 4 米一个像素，正好是一个树冠的大小。 */
const TILE_PIXELS = 64

export type ImagerySampler = (lng: number, lat: number) => [number, number, number]

/** 读取底图影像在范围内的颜色，用来判断哪里有植被。底图必须是 Web 墨卡托投影。 */
export async function readImagery(viewer: Viewer, ring: readonly LngLat[]): Promise<ImagerySampler> {
  const provider = viewer.imageryLayers.get(0).imageryProvider
  const { tilingScheme } = provider
  const { west, east, south, north } = ringBounds(ring)
  const range = (level: number) => {
    const from = tilingScheme.positionToTileXY(Cartographic.fromDegrees(west, north), level)
    const to = tilingScheme.positionToTileXY(Cartographic.fromDegrees(east, south), level)
    return { x: from.x, y: from.y, columns: to.x - from.x + 1, rows: to.y - from.y + 1 }
  }
  let level = MAX_LEVEL
  while (range(level).columns * range(level).rows > MAX_TILES) level--
  const { x, y, columns, rows } = range(level)

  const canvas = new OffscreenCanvas(columns * TILE_PIXELS, rows * TILE_PIXELS)
  const context = canvas.getContext('2d', { willReadFrequently: true })!
  context.imageSmoothingQuality = 'high'
  await Promise.all(Array.from({ length: columns * rows }, async (_, i) => {
    const column = i % columns, row = Math.floor(i / columns)
    const image = await provider.requestImage(x + column, y + row, level) as ImageBitmap | HTMLImageElement
    const left = column * TILE_PIXELS, top = row * TILE_PIXELS
    if (image instanceof ImageBitmap) {
      // Cesium 解码 ImageBitmap 时已上下翻转，这里翻回来。
      context.setTransform(1, 0, 0, -1, left, top + TILE_PIXELS)
      context.drawImage(image, 0, 0, TILE_PIXELS, TILE_PIXELS)
      context.resetTransform()
    } else {
      context.drawImage(image, left, top, TILE_PIXELS, TILE_PIXELS)
    }
  }))

  const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height)
  const first = tilingScheme.tileXYToNativeRectangle(x, y, level)
  const metersPerPixel = (first.east - first.west) / TILE_PIXELS
  return (lng, lat) => {
    const point = tilingScheme.projection.project(Cartographic.fromDegrees(lng, lat))
    const px = Math.min(width - 1, Math.max(0, Math.floor((point.x - first.west) / metersPerPixel)))
    const py = Math.min(height - 1, Math.max(0, Math.floor((first.north - point.y) / metersPerPixel)))
    const i = (py * width + px) * 4
    return [data[i], data[i + 1], data[i + 2]]
  }
}
