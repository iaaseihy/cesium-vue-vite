import {
  Cartesian3, Cartographic, CustomShader, Matrix4, Model, Transforms, UniformType, sampleTerrainMostDetailed,
} from 'cesium'
import type { FeatureSetup } from '@/cesium/types'
import { formatNumber } from '@/lib/format'
import { squareRing, toRing, type LngLat } from '@/lib/geo'
import { mulberry32, scatter } from '@/lib/scatter'
import { drawPolygon } from '@/cesium/tools/drawPolygon'
import { createForestGlb, type TreeInstance } from './treeGlb'

const MAX_TREES = 60000

const setup: FeatureSetup = async (ctx, params) => {
  const { scene, viewer } = ctx
  let ring: LngLat[] = squareRing(103.606, 31.005, 0.006)
  let model: Model | undefined
  let generation = 0

  const shader = new CustomShader({
    uniforms: { u_time: { type: UniformType.FLOAT, value: 0 }, u_wind: { type: UniformType.FLOAT, value: params.wind } },
    vertexShaderText: /* glsl */ `
      void vertexMain(VertexInput vsInput, inout czm_modelVertexOutput vsOutput) {
        vec3 p = vsInput.attributes.positionMC;
        float bend = pow(vsInput.attributes.texCoord_0.y, 2.0) * u_wind;
        float phase = dot(p.xz, vec2(0.021, 0.034));
        vsOutput.positionMC.x += sin(u_time * 1.4 + phase) * bend;
        vsOutput.positionMC.z += cos(u_time * 1.1 + phase * 1.7) * bend * 0.6;
      }`,
  })
  ctx.onDispose(() => shader.destroy())
  const removeModel = () => { if (model) scene.primitives.remove(model); model = undefined }
  ctx.onDispose(removeModel)

  const plant = async () => {
    const current = ++generation
    const points = scatter(ring, params.spacing, params.seed)
    if (points.length > MAX_TREES) throw new Error(`该范围需要 ${formatNumber(points.length)} 棵树，超过上限 ${formatNumber(MAX_TREES)}，请增大株距或缩小范围`)
    const samples = await ctx.guard(sampleTerrainMostDetailed(viewer.terrainProvider, points.map(([lng, lat]) => Cartographic.fromDegrees(lng, lat))))
    const center = Cartographic.fromDegrees(
      ring.reduce((sum, p) => sum + p[0], 0) / ring.length, ring.reduce((sum, p) => sum + p[1], 0) / ring.length, samples[0]?.height ?? 0)
    const modelMatrix = Transforms.eastNorthUpToFixedFrame(Cartographic.toCartesian(center))
    const toLocal = Matrix4.inverseTransformation(modelMatrix, new Matrix4())
    const random = mulberry32(params.seed + 1)
    const trees = samples.filter((sample) => sample.height <= params.maxAltitude).map((sample): TreeInstance => {
      // glTF 为 Y 轴朝上，Cesium 加载时转成 Z 轴朝上：东北天 (e, n, u) 对应 glTF 的 (n, u, e)。
      const enu = Matrix4.multiplyByPoint(toLocal, Cartographic.toCartesian(sample), new Cartesian3())
      return { position: [enu.y, enu.z, enu.x], yaw: random() * Math.PI * 2, scale: 0.65 + random() * 0.8 }
    })
    if (trees.length === 0) throw new Error('该范围全部高于林线，没有可种植的位置')
    const url = URL.createObjectURL(new Blob([createForestGlb(trees)], { type: 'model/gltf-binary' }))
    try {
      const next = await ctx.guard(Model.fromGltfAsync({ url, modelMatrix, customShader: shader }), (value) => value.destroy())
      if (current !== generation) { next.destroy(); return }
      removeModel()
      model = scene.primitives.add(next)
      ctx.report([{ label: '树木', value: `${formatNumber(trees.length)} 棵` }, { label: '高于林线未种', value: `${formatNumber(samples.length - trees.length)} 棵` }])
    } finally {
      URL.revokeObjectURL(url)
    }
  }

  await plant()
  const started = performance.now()
  ctx.listen(scene.preRender, () => shader.setUniform('u_time', (performance.now() - started) / 1000))
  let pending = 0
  ctx.onDispose(() => clearTimeout(pending))
  return {
    onParam(key, value) {
      if (key === 'wind') { shader.setUniform('u_wind', value as number); return }
      clearTimeout(pending)
      pending = window.setTimeout(() => plant().catch((error) => ctx.report([{ label: '未能重种', value: error.message }])), 250)
    },
    actions: {
      async draw() {
        ring = toRing(await ctx.guard(drawPolygon(ctx)))
        await plant()
      },
    },
  }
}

export default setup
