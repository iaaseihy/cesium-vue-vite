/** 以下类有运行时导出但官方未提供类型（引擎标记为 private）。只在这里补声明，升级 Cesium 时优先核对本文件。 */
import 'cesium'

declare module 'cesium' {
  export const Buffer: any
  export const BufferUsage: any
  export const Texture: any
  export const Texture3D: any
  export const Sampler: any
  export const TextureWrap: any
  export const ComputeCommand: any
  export const DrawCommand: any
  export const ShaderSource: any
  export const VertexArray: any
  export const ShaderProgram: any
  export const RenderState: any
  export const Pass: any
}
