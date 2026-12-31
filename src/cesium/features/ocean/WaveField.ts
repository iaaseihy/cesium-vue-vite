import {
  Cartesian4, ComputeCommand, PixelDatatype, PixelFormat, Sampler, ShaderSource, Texture,
  TextureMagnificationFilter, TextureMinificationFilter, TextureWrap,
} from 'cesium'
import { mulberry32 } from '@/lib/scatter'

const SIZE = 256
const WAVES = 56
const GRAVITY = 9.81
/** 三级波面贴图的边长（米）：涌浪、风浪、细波。互不成整数倍，叠加后看不出重复。 */
export const TILES = [487, 83, 13.7] as const
/** 三级贴图各自的朝向（弧度）。平铺方向错开，重复的格子就不会对齐成规则纹；波浪本身仍顺着风。 */
export const TURNS = [0.35, -0.62, 1.13] as const

const BAKE = /* glsl */ `
uniform vec4 u_waves[${WAVES}];
uniform int u_count;
uniform float u_tile;
uniform float u_foam;
in vec2 v_textureCoordinates;

void main() {
  vec2 p = v_textureCoordinates * czm_twoPi;
  float k0 = czm_twoPi / u_tile;
  // 先算水平位移再取坡度，波峰变尖、波谷变平。
  vec2 shift = vec2(0.0);
  for (int i = 0; i < ${WAVES}; i++) {
    if (i >= u_count) break;
    vec4 w = u_waves[i];
    shift += normalize(w.xy) * w.z * sin(dot(w.xy, p) + w.w);
  }
  p += shift * k0 * 0.8;
  vec2 slope = vec2(0.0);
  float squeeze = 0.0;
  for (int i = 0; i < ${WAVES}; i++) {
    if (i >= u_count) break;
    vec4 w = u_waves[i];
    float phase = dot(w.xy, p) + w.w;
    slope -= w.xy * k0 * w.z * sin(phase);
    squeeze += length(w.xy) * k0 * w.z * cos(phase);
  }
  out_FragColor = vec4(slope, dot(slope, slope), smoothstep(u_foam, u_foam + 0.42, squeeze));
}`

interface Wave { x: number; y: number; amplitude: number; phase: number; omega: number }

/** 按对数波数均匀取样。每倍频程的坡度方差近似相等，总量取 Cox-Munk 实测公式。 */
function createWaves(tile: number, windSpeed: number, windAngle: number, seed: number, count: number): Wave[] {
  const random = mulberry32(seed)
  const slopeVariance = (0.003 + 0.00512 * windSpeed) / TILES.length
  const peak = (0.77 * GRAVITY) / Math.max(windSpeed, 1) ** 2
  return Array.from({ length: count }, (_, i) => {
    const cycles = 3.2 * (21 / 3.2) ** ((i + random()) / count)
    const spread = (random() + random() + random() - 1.5) * 1.15
    // 波数取整，贴图才能无缝平铺。
    const x = Math.round(Math.cos(windAngle + spread) * cycles), y = Math.round(Math.sin(windAngle + spread) * cycles)
    const k = (Math.hypot(x, y) * 2 * Math.PI) / tile
    if (k === 0) return { x: 1, y: 0, amplitude: 0, phase: 0, omega: 0 }
    const energy = Math.exp(-1.25 * (peak / k) ** 2)
    return { x, y, amplitude: Math.sqrt((2 * slopeVariance * energy) / count) / k, phase: random() * 2 * Math.PI, omega: Math.sqrt(GRAVITY * k) }
  })
}

/** 每帧在 GPU 上算出三张波面贴图：xy 坡度，z 坡度平方（求粗糙度用），w 浪花（低值是残留泡沫，高值是正在破碎的浪尖）。作为 primitive 加入场景。 */
export class WaveField {
  readonly textures: any[]
  private readonly commands: any[]
  private waves: Wave[][] = []
  private readonly packed = TILES.map(() => Array.from({ length: WAVES }, () => new Cartesian4()))
  private foam = 1
  private destroyed = false
  time = 0

  constructor(context: unknown) {
    this.textures = TILES.map(() => new Texture({
      context, width: SIZE, height: SIZE, pixelFormat: PixelFormat.RGBA, pixelDatatype: PixelDatatype.HALF_FLOAT,
      sampler: new Sampler({
        wrapS: TextureWrap.REPEAT, wrapT: TextureWrap.REPEAT, maximumAnisotropy: 8,
        minificationFilter: TextureMinificationFilter.LINEAR, magnificationFilter: TextureMagnificationFilter.LINEAR,
      }),
    }))
    const mipmapped = new Sampler({
      wrapS: TextureWrap.REPEAT, wrapT: TextureWrap.REPEAT, maximumAnisotropy: 8,
      minificationFilter: TextureMinificationFilter.LINEAR_MIPMAP_LINEAR, magnificationFilter: TextureMagnificationFilter.LINEAR,
    })
    this.commands = TILES.map((tile, i) => new ComputeCommand({
      fragmentShaderSource: new ShaderSource({ sources: [BAKE] }),
      outputTexture: this.textures[i],
      persists: true,
      owner: this,
      uniformMap: { u_waves: () => this.packed[i], u_count: () => this.waves[i].length, u_tile: () => tile, u_foam: () => this.foam },
      postExecute: (texture: any) => { texture.generateMipmap(); texture.sampler = mipmapped },
    }))
  }

  setWind(speed: number, direction: number, count: number): void {
    // 风向是风吹来的方向，波浪朝相反方向传播；贴图 x 朝东、y 朝北。
    const angle = ((270 - direction) * Math.PI) / 180
    this.waves = TILES.map((tile, i) => createWaves(tile, speed, angle - TURNS[i], 17 + i * 31, count))
    // 风速约 5 m/s 以上才出现浪花，越大越多。
    this.foam = 0.385 - 0.011 * Math.min(Math.max(speed - 5, 0), 17) + (speed < 5 ? 1 : 0)
  }

  update(frameState: any): void {
    if (!frameState.passes.render) return
    this.waves.forEach((waves, cascade) => waves.forEach((wave, i) => {
      const phase = (wave.phase - wave.omega * this.time) % (2 * Math.PI)
      Cartesian4.fromElements(wave.x, wave.y, wave.amplitude, phase, this.packed[cascade][i])
    }))
    frameState.commandList.push(...this.commands)
  }

  isDestroyed(): boolean { return this.destroyed }

  /** 贴图交给材质使用，由材质销毁。 */
  destroy(): void {
    for (const command of this.commands) command.shaderProgram?.destroy()
    this.destroyed = true
  }
}
