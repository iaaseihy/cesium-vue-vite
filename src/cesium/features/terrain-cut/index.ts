import {
  Cartesian3, Cartographic, Color, ConstantProperty, Math as CesiumMath, Rectangle, sampleTerrainMostDetailed,
} from 'cesium'
import { EditableTerrainProvider, type TerrainEdit } from '@/cesium/engine/EditableTerrainProvider'
import type { FeatureSetup } from '@/cesium/types'
import { buildGrid, computeEarthwork, type GridCell } from '@/lib/earthwork'
import { formatArea, formatHeight, formatNumber, formatVolume } from '@/lib/format'
import { pointInRing, ringBounds, squareRing, toRing, type LngLat } from '@/lib/geo'
import { drawPolygon } from '@/cesium/tools/drawPolygon'

const setup: FeatureSetup = async (ctx, params) => {
  const { viewer } = ctx
  const original = viewer.terrainProvider
  ctx.onDispose(() => { viewer.terrainProvider = original })
  let ring: LngLat[] = squareRing(103.606, 31.005, 0.004)
  let cells: GridCell[] = []
  let heights: number[] = []
  let average = 0

  const apply = () => {
    const design = average + params.offset
    const { west, south, east, north } = ringBounds(ring)
    const edit: TerrainEdit = {
      rectangle: Rectangle.fromDegrees(west, south, east, north),
      apply: (lng, lat, h) => (pointInRing(CesiumMath.toDegrees(lng), CesiumMath.toDegrees(lat), ring) ? design : h),
    }
    viewer.terrainProvider = new EditableTerrainProvider(original, [edit]) as unknown as typeof original
    const result = computeEarthwork(cells, heights, design)
    ctx.report([
      { label: '挖方', value: formatVolume(result.cut) },
      { label: '填方', value: formatVolume(result.fill) },
      { label: '净方量（挖减填）', value: formatVolume(result.net) },
      { label: '面积', value: formatArea(result.area) },
      { label: '设计标高', value: formatHeight(design) },
      { label: '原始高程', value: `${formatNumber(result.minHeight)} 至 ${formatNumber(result.maxHeight)} m` },
      { label: '采样点', value: formatNumber(result.samples) },
    ])
  }
  const measure = async () => {
    const nextCells = buildGrid(ring, params.spacing)
    const samples = await ctx.guard(sampleTerrainMostDetailed(original, nextCells.map((c) => Cartographic.fromDegrees(c.longitude, c.latitude))))
    cells = nextCells
    heights = samples.map((sample) => sample.height)
    average = computeEarthwork(cells, heights, 0).averageHeight
    apply()
  }
  const outline = ctx.addEntity({
    polyline: { positions: [], width: 2, material: Color.fromCssColorString('#ffd166'), clampToGround: true },
  })
  const drawOutline = () => {
    outline.polyline!.positions = new ConstantProperty(Cartesian3.fromDegreesArray([...ring, ring[0]].flat()))
  }

  drawOutline()
  await measure()
  let pending = 0
  const debounced = (task: () => unknown) => { clearTimeout(pending); pending = window.setTimeout(task, 180) }
  ctx.onDispose(() => clearTimeout(pending))
  return {
    onParam: (key) => debounced(key === 'spacing' ? measure : apply),
    actions: {
      async draw() {
        ring = toRing(await ctx.guard(drawPolygon(ctx)))
        drawOutline()
        await measure()
      },
      balance() {
        params.offset = 0
        apply()
      },
    },
  }
}

export default setup
