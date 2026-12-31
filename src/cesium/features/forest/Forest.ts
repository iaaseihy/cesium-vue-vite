import {
  BlendingState, BoundingSphere, Cartesian2, Cartesian3, Cartesian4, DrawCommand, Matrix4, Pass, PrimitiveType, RenderState, ShaderProgram,
} from 'cesium'
import { presets, type Quality } from '@/lib/quality'
import type { ForestAssets } from './assets'
import { LOCATIONS, STRIDE, createMeshArray, createQuadArray, packTrees, type Tree } from './instances'
import { IMPOSTOR_FRAGMENT, IMPOSTOR_VERTEX, SHADOW_FRAGMENT, SHADOW_VERTEX, TREE_FRAGMENT, TREE_VERTEX } from './shaders'

/** 每个树种最多同时画多少棵完整网格和简化网格。按距离从近到远放不下的情况只在株距极小时出现。 */
const NEAR_LIMIT = 160
const MIDDLE_LIMIT = 1600

interface Level { command: any; instances: any; staging: Uint8Array; limit: number; count: number }

/** 近处画完整的树，中景画简化网格，远处画多角度贴图，三级之间逐渐过渡。作为 primitive 加入场景。 */
export class Forest {
  wind = 0
  time = 0
  /** 完整网格和简化网格的最远距离（米）。 */
  readonly range = new Cartesian2(55, 240)
  private readonly data: ArrayBuffer
  private readonly bySpecies: Uint32Array[]
  private readonly levels: [Level, Level][]
  private readonly shadow: any
  private readonly impostor: any
  private readonly disposables: { destroy(): void }[]
  private readonly toLocal: Matrix4
  private readonly eye = new Cartesian3()
  private readonly look = new Cartesian3()
  private readonly sortedFor = new Cartesian4(NaN)
  private destroyed = false

  constructor(context: unknown, assets: ForestAssets, trees: readonly Tree[], modelMatrix: Matrix4) {
    this.data = packTrees(trees)
    this.toLocal = Matrix4.inverseTransformation(modelMatrix, new Matrix4())
    this.bySpecies = assets.species.map((_, index) => Uint32Array.from(trees.flatMap((tree, i) => (tree.species === index ? [i] : []))))
    const local = BoundingSphere.fromPoints(trees.map((tree) => tree.position))
    local.radius += 60
    const sizes = assets.species.map((item) => new Cartesian4(item.height, item.radius, item.crown, 0))
    const uniforms = {
      u_time: () => this.time, u_wind: () => this.wind, u_range: () => this.range, u_species: () => sizes,
      u_leaves: () => assets.leaves, u_impostors: () => assets.impostors, u_normals: () => assets.normals,
    }
    const program = (vertexShaderSource: string, fragmentShaderSource: string, names: (keyof typeof LOCATIONS)[]) => ShaderProgram.fromCache({
      context, vertexShaderSource, fragmentShaderSource,
      attributeLocations: Object.fromEntries([...names, 'a_place', 'a_look', 'a_tint', 'a_ground'].map((name) => [name, LOCATIONS[name as keyof typeof LOCATIONS]])),
    })
    const solid = program(TREE_VERTEX, TREE_FRAGMENT, ['position', 'normal', 'st', 'color'])
    const impostor = program(IMPOSTOR_VERTEX, IMPOSTOR_FRAGMENT, ['corner'])
    const shadow = program(SHADOW_VERTEX, SHADOW_FRAGMENT, ['corner'])
    const opaque = RenderState.fromCache({ depthTest: { enabled: true }, depthMask: true })
    const base = { modelMatrix, boundingVolume: BoundingSphere.transform(local, modelMatrix), pass: Pass.OPAQUE, owner: this }

    this.levels = assets.species.map((item) => [false, true].map((simple): Level => {
      const limit = simple ? MIDDLE_LIMIT : NEAR_LIMIT
      const { vertexArray, instances } = createMeshArray(context, simple ? item.middle : item.near, limit)
      return {
        instances, limit, count: 0, staging: new Uint8Array(limit * STRIDE),
        command: new DrawCommand({
          ...base, vertexArray, shaderProgram: solid, renderState: opaque, primitiveType: PrimitiveType.TRIANGLES,
          uniformMap: { ...uniforms, u_bark: () => item.bark, u_simple: () => simple }, instanceCount: 1,
        }),
      }
    }) as [Level, Level])

    const vertexArray = createQuadArray(context, this.data)
    const quad = { ...base, vertexArray, uniformMap: uniforms, count: 4, instanceCount: trees.length, primitiveType: PrimitiveType.TRIANGLE_STRIP }
    const blended = RenderState.fromCache({ depthTest: { enabled: true }, depthMask: false, blending: BlendingState.ALPHA_BLEND })
    this.shadow = new DrawCommand({ ...quad, shaderProgram: shadow, renderState: blended })
    this.impostor = new DrawCommand({ ...quad, shaderProgram: impostor, renderState: opaque })
    this.disposables = [vertexArray, ...this.levels.flat().map((level) => level.command.vertexArray), solid, impostor, shadow]
  }

  setQuality(quality: Quality) {
    const { near, middle } = presets[quality]
    this.range.x = near
    this.range.y = middle
    this.sortedFor.w = NaN
  }

  /** 按距离把树分到完整网格和简化网格两组。镜头没动就沿用上一次的结果。 */
  private sort(): void {
    const { eye, look, sortedFor, data } = this
    const facing = Math.atan2(look.y, look.x) + look.z * 10
    if (sortedFor.w === facing && sortedFor.x === eye.x && sortedFor.y === eye.y && sortedFor.z === eye.z) return
    Cartesian4.fromElements(eye.x, eye.y, eye.z, facing, sortedFor)
    const place = new Float32Array(data), source = new Uint8Array(data)
    this.levels.forEach((pair, species) => {
      for (const level of pair) level.count = 0
      for (const i of this.bySpecies[species]) {
        const x = place[i * 8] - eye.x, y = place[i * 8 + 1] - eye.y, z = place[i * 8 + 2] - eye.z
        const distance = Math.hypot(x, y, z)
        if (distance > this.range.y) continue
        // 视线外的不画；近处放宽，避免树冠在画面边缘突然消失。
        if (distance > 40 && x * look.x + y * look.y + z * look.z < distance * 0.55) continue
        const bytes = source.subarray(i * STRIDE, (i + 1) * STRIDE)
        const wanted = [distance < this.range.x, distance > this.range.x * 0.88]
        pair.forEach((level, k) => { if (wanted[k] && level.count < level.limit) level.staging.set(bytes, level.count++ * STRIDE) })
      }
      for (const level of pair) if (level.count) level.instances.copyFromArrayView(level.staging.subarray(0, level.count * STRIDE))
    })
  }

  update(frameState: any): void {
    if (!frameState.passes.render) return
    const { camera, commandList } = frameState
    Matrix4.multiplyByPoint(this.toLocal, camera.positionWC, this.eye)
    Matrix4.multiplyByPointAsVector(this.toLocal, camera.directionWC, this.look)
    this.sort()
    commandList.push(this.shadow)
    for (const { command, count } of this.levels.flat()) {
      if (!count) continue
      command.instanceCount = count
      commandList.push(command)
    }
    commandList.push(this.impostor)
  }

  isDestroyed(): boolean { return this.destroyed }

  destroy(): void {
    this.destroyed = true
    for (const item of this.disposables) item.destroy()
  }
}
