import {
  Cartesian2, Cartesian3, CustomShader, Matrix4, PixelFormat, TextureMagnificationFilter, TextureMinificationFilter,
  TextureUniform, Transforms, UniformType, type Cesium3DTileset,
} from 'cesium'
import type { FeatureContext } from '@/cesium/engine/FeatureContext'
import { pointInRing, type LngLat } from '@/lib/geo'

export interface FlattenHandle { setHeight(height: number): void }

/** 将 polygon 内的 tileset 顶点压到 height（椭球高，米）。遮罩存纹理，改高度只更新 uniform，不重编译着色器。 */
export function flattenTileset(ctx: FeatureContext, tileset: Cesium3DTileset, polygon: Cartesian3[], height: number): FlattenHandle {
  const size = 256
  const center = Cartesian3.multiplyByScalar(
    polygon.reduce((sum, p) => Cartesian3.add(sum, p, sum), new Cartesian3()), 1 / polygon.length, new Cartesian3())
  const originHeight = ctx.scene.globe.ellipsoid.cartesianToCartographic(center).height
  const localToWorld = Transforms.eastNorthUpToFixedFrame(center)
  const worldToLocal = Matrix4.inverseTransformation(localToWorld, new Matrix4())
  const ring = polygon.map((p): LngLat => {
    const q = Matrix4.multiplyByPoint(worldToLocal, p, new Cartesian3())
    return [q.x, q.y]
  })
  const minX = Math.min(...ring.map((p) => p[0])), maxX = Math.max(...ring.map((p) => p[0]))
  const minY = Math.min(...ring.map((p) => p[1])), maxY = Math.max(...ring.map((p) => p[1]))
  const mask = new Uint8Array(size * size * 4)
  for (let row = 0; row < size; row++) for (let column = 0; column < size; column++) {
    const x = minX + ((column + 0.5) / size) * (maxX - minX), y = minY + ((row + 0.5) / size) * (maxY - minY)
    mask.fill(pointInRing(x, y, ring) ? 255 : 0, (row * size + column) * 4, (row * size + column) * 4 + 4)
  }

  const eyeToLocal = new Matrix4()
  const updateEyeToLocal = () => Matrix4.multiply(worldToLocal, ctx.scene.camera.inverseViewMatrix, eyeToLocal)
  updateEyeToLocal()
  const shader = new CustomShader({
    uniforms: {
      u_eyeToLocal: { type: UniformType.MAT4, value: eyeToLocal },
      u_up: { type: UniformType.VEC3, value: Matrix4.multiplyByPointAsVector(localToWorld, Cartesian3.UNIT_Z, new Cartesian3()) },
      u_min: { type: UniformType.VEC2, value: new Cartesian2(minX, minY) },
      u_size: { type: UniformType.VEC2, value: new Cartesian2(maxX - minX, maxY - minY) },
      u_target: { type: UniformType.FLOAT, value: height - originHeight },
      u_mask: { type: UniformType.SAMPLER_2D, value: new TextureUniform({
        typedArray: mask, width: size, height: size, pixelFormat: PixelFormat.RGBA, repeat: false,
        minificationFilter: TextureMinificationFilter.NEAREST, magnificationFilter: TextureMagnificationFilter.NEAREST,
      }) },
    },
    vertexShaderText: /* glsl */ `
      void vertexMain(VertexInput vsInput, inout czm_modelVertexOutput vsOutput) {
        vec3 local = (u_eyeToLocal * (czm_modelView * vec4(vsInput.attributes.positionMC, 1.0))).xyz;
        vec2 uv = (local.xy - u_min) / u_size;
        if (all(greaterThanEqual(uv, vec2(0.0))) && all(lessThanEqual(uv, vec2(1.0))) && texture(u_mask, uv).r > 0.5) {
          vsOutput.positionMC += (czm_inverseModel * vec4(u_up, 0.0)).xyz * (u_target - local.z);
        }
      }`,
  })
  ctx.set(tileset, 'customShader', shader)
  ctx.onDispose(() => shader.destroy())
  ctx.listen(ctx.scene.preRender, () => { shader.setUniform('u_eyeToLocal', updateEyeToLocal()) })
  return { setHeight: (value) => shader.setUniform('u_target', value - originHeight) }
}
