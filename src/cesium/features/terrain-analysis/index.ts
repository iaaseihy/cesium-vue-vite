import { Color, Material } from 'cesium'
import { beijingTime } from '@/cesium/lib/beijingTime'
import type { FeatureSetup } from '@/cesium/types'

function createRamp(stops: [number, string][]): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 1
  const context = canvas.getContext('2d')!
  const gradient = context.createLinearGradient(0, 0, 256, 0)
  for (const [offset, color] of stops) gradient.addColorStop(offset, color)
  context.fillStyle = gradient
  context.fillRect(0, 0, 256, 1)
  return canvas
}

const SLOPE = createRamp([[0, '#1f4a5c'], [0.12, '#3f8f86'], [0.25, '#c9cf8a'], [0.38, '#ec9a4c'], [0.55, '#cf4a3a'], [1, '#6a1833']])
const ELEVATION = createRamp([[0, '#1d4e6b'], [0.25, '#4f8a5b'], [0.55, '#d9c27a'], [0.8, '#a8714a'], [1, '#f4f1ea']])

const setup: FeatureSetup = (ctx, params) => {
  const { globe } = ctx.scene
  const material = new Material({
    fabric: {
      materials: {
        slope: { type: 'SlopeRamp', uniforms: { image: SLOPE } },
        elevation: { type: 'ElevationRamp', uniforms: { image: ELEVATION, minimumHeight: 500, maximumHeight: 3000 } },
        contour: { type: 'ElevationContour', uniforms: { color: Color.fromCssColorString('#fff6e0').withAlpha(0.55), spacing: params.spacing, width: 1 } },
      },
      uniforms: { u_elevation: 0 },
      components: {
        diffuse: 'mix(mix(slope.diffuse, elevation.diffuse, u_elevation), contour.diffuse, contour.alpha)',
        alpha: 'max(0.62, contour.alpha)',
      },
    },
    translucent: false,
  }) as any
  // 斜射光照出山体起伏，颜色才不会糊成一片。
  ctx.set(globe, 'enableLighting', true)
  ctx.set(ctx.viewer.clock, 'currentTime', beijingTime(8.5))
  const previous = globe.material
  globe.material = material
  ctx.onDispose(() => { globe.material = previous })
  const apply = () => {
    material.uniforms.u_elevation = params.mode === 'elevation' ? 1 : 0
    material.materials.contour.uniforms.spacing = params.spacing
  }
  apply()
  return { onParam: apply }
}

export default setup
