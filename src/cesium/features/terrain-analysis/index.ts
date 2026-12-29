import { Color, Material } from 'cesium'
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

const SLOPE = createRamp([[0, '#2f6b4f'], [0.17, '#a9b665'], [0.33, '#e0a458'], [0.5, '#c8553d'], [1, '#5c1a1b']])
const ELEVATION = createRamp([[0, '#1d4e6b'], [0.25, '#4f8a5b'], [0.55, '#d9c27a'], [0.8, '#a8714a'], [1, '#f4f1ea']])

const setup: FeatureSetup = (ctx, params) => {
  const { globe } = ctx.scene
  const material = new Material({
    fabric: {
      materials: {
        slope: { type: 'SlopeRamp', uniforms: { image: SLOPE } },
        elevation: { type: 'ElevationRamp', uniforms: { image: ELEVATION, minimumHeight: 500, maximumHeight: 3000 } },
        contour: { type: 'ElevationContour', uniforms: { color: Color.fromCssColorString('#1c1206'), spacing: params.spacing, width: 1.2 } },
      },
      uniforms: { u_elevation: 0 },
      components: {
        diffuse: 'mix(mix(slope.diffuse, elevation.diffuse, u_elevation), contour.diffuse, contour.alpha)',
        alpha: 'max(0.72, contour.alpha)',
      },
    },
    translucent: false,
  }) as any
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
