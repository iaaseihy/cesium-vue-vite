import { Matrix4 } from 'cesium'
import type { FeatureContext } from '@/cesium/engine/FeatureContext'

declare const GPUBufferUsage: { UNIFORM: number; COPY_DST: number; STORAGE: number }
declare const GPUTextureUsage: { RENDER_ATTACHMENT: number }

// 每个部件：中心与关节高度、半径与摆动方向、漫反射色。
const pieces = new Float32Array([
  0, 0, 0.99, 0, 0.21, 0.15, 0.24, 0, 0.13, 0.2, 0.3, 1,
  0, 0, 1.24, 0, 0.26, 0.18, 0.36, 0, 0.98, 0.39, 0.10, 1,
  0, 0, 1.54, 0, 0.19, 0.18, 0.11, 0, 1, 0.56, 0.13, 1,
  0, 0.01, 1.69, 0, 0.15, 0.15, 0.18, 0, 0.78, 0.48, 0.32, 1,
  0, -0.06, 1.69, 0, 0.155, 0.13, 0.14, 0, 0.20, 0.13, 0.12, 1,
  0, 0, 1.79, 0, 0.185, 0.18, 0.15, 0, 0.11, 0.50, 0.57, 1,
  0, 0, 1.76, 0, 0.26, 0.27, 0.032, 0, 0.18, 0.66, 0.64, 1,
  0, -0.17, 1.24, 0, 0.195, 0.13, 0.29, 0, 0.05, 0.19, 0.26, 1,
  0, -0.26, 1.16, 0, 0.14, 0.058, 0.13, 0, 0.14, 0.49, 0.54, 1,
  0, -0.22, 1.44, 0, 0.24, 0.09, 0.09, 0, 0.97, 0.72, 0.37, 1,
  ...[-1, 1].flatMap(s => [
    s * 0.25, 0, 1.2, 1.45, 0.096, 0.108, 0.31, -s, 0.98, 0.4, 0.08, 1,
    s * 0.25, 0.04, 0.92, 1.45, 0.08, 0.09, 0.11, -s, 0.14, 0.20, 0.26, 1,
    s * 0.11, 0, 0.59, 0.94, 0.10, 0.12, 0.43, s, 0.16, 0.25, 0.32, 1,
    s * 0.11, 0.045, 0.13, 0.94, 0.106, 0.165, 0.13, s, 0.24, 0.15, 0.13, 1,
  ]),
])

const code = /* wgsl */ `
struct Camera { mvp: mat4x4f, gait: vec4f }
struct Part { center: vec4f, radius: vec4f, color: vec4f }
struct Out { @builtin(position) position: vec4f, @location(0) rgb: vec3f }
@group(0) @binding(0) var<uniform> camera: Camera;
@group(0) @binding(1) var<storage, read> parts: array<Part>;
@vertex fn vs(@builtin(vertex_index) id: u32, @builtin(instance_index) index: u32) -> Out {
  let piece = parts[index];
  let u = id % 6u;
  let lon = (f32(id / 6u % 14u) + select(0., 1., u == 1u || u == 2u || u == 4u)) * 0.44879895;
  let lat = (f32(id / 84u) + select(0., 1., u == 2u || u == 4u || u == 5u)) * 0.39269908 - 1.57079633;
  let n = vec3f(cos(lat) * cos(lon), cos(lat) * sin(lon), sin(lat));
  let p = piece.center.xyz + piece.radius.xyz * n;
  let a = camera.gait.x * piece.radius.w;
  let z = p.z - piece.center.w;
  let pos = vec3f(p.x, cos(a)*p.y - sin(a)*z, sin(a)*p.y + cos(a)*z + piece.center.w + camera.gait.y);
  let clip = camera.mvp * vec4f(pos, 1.);
  var o: Out;
  o.position = vec4f(clip.xy, (clip.z + clip.w) * 0.5, clip.w);
  o.rgb = piece.color.rgb * (0.58 + 0.5 * max(0., dot(n, normalize(vec3f(-0.4,-0.6,0.8)))));
  return o;
}
@fragment fn fs(i: Out) -> @location(0) vec4f { return vec4f(i.rgb, 1.); }
`

export async function createHiker(ctx: FeatureContext) {
  if (!navigator.gpu) return
  const adapter = await ctx.guard(navigator.gpu.requestAdapter())
  if (!adapter) return
  const device = await ctx.guard(adapter.requestDevice(), d => d.destroy())
  ctx.onDispose(() => device.destroy())
  const canvas = document.createElement('canvas')
  const surface = canvas.getContext('webgpu') as GPUCanvasContext | null
  if (!surface) return
  const format = navigator.gpu.getPreferredCanvasFormat()
  const module = device.createShaderModule({ code })
  const pipeline = await ctx.guard(device.createRenderPipelineAsync({
    layout: 'auto', vertex: { module, entryPoint: 'vs' }, fragment: { module, entryPoint: 'fs', targets: [{ format }] },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' },
  }))
  surface.configure({ device, format, alphaMode: 'premultiplied' })
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'
  canvas.setAttribute('aria-hidden', 'true')
  ctx.scene.canvas.parentElement!.append(canvas)
  const u = new Float32Array(20)
  const camera = device.createBuffer({ size: u.byteLength, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
  const body = device.createBuffer({ size: pieces.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST })
  device.queue.writeBuffer(body, 0, pieces)
  const group = device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: [
    { binding: 0, resource: { buffer: camera } }, { binding: 1, resource: { buffer: body } },
  ] })
  let depth: GPUTexture | undefined, lost = false
  void device.lost.then(() => { lost = true; canvas.remove() })
  ctx.onDispose(() => { depth?.destroy(); camera.destroy(); body.destroy(); surface.unconfigure(); canvas.remove() })
  const mv = new Matrix4()
  return (model: Matrix4, stride: number) => {
    if (lost) return false
    const { camera: eye, canvas: base } = ctx.scene
    if (!depth || canvas.width !== base.width || canvas.height !== base.height) {
      canvas.width = base.width; canvas.height = base.height
      depth?.destroy()
      depth = device.createTexture({ size: [canvas.width, canvas.height], format: 'depth24plus', usage: GPUTextureUsage.RENDER_ATTACHMENT })
    }
    // 在双精度下先消去地心坐标的大数，再把局部投影矩阵送入 GPU。
    Matrix4.multiply(eye.viewMatrix, model, mv)
    Matrix4.multiply(eye.frustum.projectionMatrix, mv, mv)
    for (let i = 0; i < 16; i++) u[i] = mv[i]
    u[16] = stride * 0.48; u[17] = Math.abs(stride) * 0.04
    device.queue.writeBuffer(camera, 0, u)
    const encoder = device.createCommandEncoder()
    const pass = encoder.beginRenderPass({
      colorAttachments: [{ view: surface.getCurrentTexture().createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 0] }],
      depthStencilAttachment: { view: depth.createView(), depthLoadOp: 'clear', depthClearValue: 1, depthStoreOp: 'discard' },
    })
    pass.setPipeline(pipeline); pass.setBindGroup(0, group); pass.draw(14 * 8 * 6, pieces.length / 12); pass.end()
    device.queue.submit([encoder.finish()])
    return true
  }
}
