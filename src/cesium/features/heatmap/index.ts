import { Cartographic, GeometryInstance, MaterialAppearance, Primitive, sampleTerrain } from 'cesium'
import type { FeatureSetup } from '@/cesium/types'
import { heatField, heatGrid, type HeatPoint } from '@/lib/heatField'
import { columnMaterial, columns, palettes } from './columns'

const setup: FeatureSetup = async (ctx, params) => {
  const response = await ctx.guard(fetch('/data/heatmap.json', { signal: ctx.signal }))
  if (!response.ok) throw new Error('无法读取热力点集，请检查 /data/heatmap.json')
  const points: HeatPoint[] = await ctx.guard(response.json())
  const grid = heatGrid(points, 360, 4200)
  const corners = grid.corners.map(([lng, lat]) => Cartographic.fromDegrees(lng, lat))
  await ctx.guard(sampleTerrain(ctx.viewer.terrainProvider, 12, corners))
  if (corners.some(p => !Number.isFinite(p.height))) throw new Error('热力图地形采样失败，请检查网络后重试')
  ctx.set(ctx.viewer.imageryLayers.get(0), 'brightness', 0.53)
  const material = columnMaterial(params.palette, params.opacity)
  let primitive: Primitive | undefined
  let pending = 0
  const remove = () => { if (primitive) ctx.scene.primitives.remove(primitive) }
  ctx.onDispose(() => { clearTimeout(pending); remove() })
  const build = () => {
    const values = heatField(grid, points, params.radius, params.intensity)
    const geometry = columns(corners, grid.width, values)
    remove()
    if (!geometry) return
    primitive = ctx.scene.primitives.add(new Primitive({
      geometryInstances: new GeometryInstance({ geometry }), asynchronous: false, allowPicking: false,
      appearance: new MaterialAppearance({ flat: true, material }),
    }))
  }
  build()
  ctx.report([{ label: '加权点位', value: `${points.length} 个` }])
  return {
    onParam(key) {
      if (key === 'opacity' || key === 'palette') {
        material.uniforms.u_palette = palettes[params.palette]
        material.uniforms.u_opacity = params.opacity
      } else {
        clearTimeout(pending)
        pending = window.setTimeout(build, 120)
      }
    },
  }
}
export default setup
