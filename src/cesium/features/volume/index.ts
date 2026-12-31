import {
  BlendingState, BoundingSphere, BoxGeometry, Cartesian3, CullFace, DrawCommand, GeometryPipeline, Matrix4, Pass,
  PixelDatatype, PixelFormat, RenderState, Sampler, ShaderProgram, Texture3D, TextureMagnificationFilter,
  TextureMinificationFilter, Transforms, VertexArray, VertexFormat,
} from 'cesium'
import type { FeatureSetup } from '@/cesium/types'
import { presets, qualityOf } from '@/lib/quality'
import { createDemoField } from './field'

const CENTER = { lng: 103.62, lat: 30.99, height: 2600 }
const EXTENT = new Cartesian3(9000, 9000, 3600)
const MAX_STEPS = 416

const VERTEX = /* glsl */ `
in vec3 position;
out vec3 v_position;
void main() {
  v_position = position;
  gl_Position = czm_modelViewProjection * vec4(position, 1.0);
}`

const FRAGMENT = /* glsl */ `
in vec3 v_position;
uniform sampler3D u_field;
uniform float u_threshold;
uniform float u_opacity;
uniform float u_top;
uniform float u_steps;
uniform bool u_surface;

float field(vec3 p) { return texture(u_field, p + 0.5).r; }

vec3 ramp(float v) {
  vec3 low = mix(vec3(0.10, 0.28, 0.62), vec3(0.13, 0.66, 0.66), smoothstep(0.0, 0.4, v));
  vec3 high = mix(vec3(0.98, 0.80, 0.30), vec3(0.86, 0.20, 0.16), smoothstep(0.65, 1.0, v));
  return mix(low, high, smoothstep(0.35, 0.65, v));
}

void main() {
  vec3 origin = (czm_inverseModelView * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  vec3 dir = normalize(v_position - origin);
  vec3 boxMax = vec3(0.5, 0.5, u_top - 0.5);
  vec3 a = (vec3(-0.5) - origin) / dir;
  vec3 b = (boxMax - origin) / dir;
  vec3 lo = min(a, b), hi = max(a, b);
  float t0 = max(max(lo.x, max(lo.y, lo.z)), 0.0);
  float t1 = min(hi.x, min(hi.y, hi.z));

  // 与地形、模型的遮挡：把场景深度换算成盒子局部坐标下的距离，光线到此为止。
  float depth = czm_unpackDepth(texture(czm_globeDepthTexture, gl_FragCoord.xy / czm_viewport.zw));
  if (depth > 0.0 && depth < 1.0) {
    vec4 eye = czm_windowToEyeCoordinates(gl_FragCoord.xy, depth);
    t1 = min(t1, dot((czm_inverseModelView * vec4(eye.xyz / eye.w, 1.0)).xyz - origin, dir));
  }
  if (t1 <= t0) discard;

  float dt = 1.7320508 / u_steps;
  float t = t0 + dt * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  vec4 sum = vec4(0.0);
  for (int i = 0; i < ${MAX_STEPS}; i++) {
    if (t >= t1 || sum.a > 0.98) break;
    vec3 p = origin + dir * t;
    float v = field(p);
    if (v >= u_threshold) {
      if (u_surface) {
        const float e = 0.012;
        vec3 n = -normalize(vec3(field(p + vec3(e, 0, 0)) - field(p - vec3(e, 0, 0)), field(p + vec3(0, e, 0)) - field(p - vec3(0, e, 0)),
          field(p + vec3(0, 0, e)) - field(p - vec3(0, 0, e))) + 1e-6);
        sum = vec4(ramp(v) * (0.45 + 0.55 * max(dot(n, normalize(vec3(0.4, -0.3, 0.85))), 0.0)), 1.0);
        break;
      }
      float alpha = 1.0 - exp(-(v - u_threshold + 0.04) * u_opacity * 26.0 * dt);
      sum.rgb += (1.0 - sum.a) * alpha * ramp(v);
      sum.a += (1.0 - sum.a) * alpha;
    }
    t += dt;
  }
  if (sum.a < 0.004) discard;
  out_FragColor = vec4(sum.rgb / sum.a, sum.a);
}`

const setup: FeatureSetup = (ctx, params) => {
  const { context } = ctx.scene as any
  const { data, width, height, depth } = createDemoField()
  const texture = new Texture3D({
    context, width, height, depth, flipY: false, pixelFormat: PixelFormat.RED, pixelDatatype: PixelDatatype.UNSIGNED_BYTE,
    source: { width, height, depth, arrayBufferView: data },
    sampler: new Sampler({ minificationFilter: TextureMinificationFilter.LINEAR, magnificationFilter: TextureMagnificationFilter.LINEAR }),
  })
  const geometry = BoxGeometry.createGeometry(BoxGeometry.fromDimensions({
    dimensions: new Cartesian3(1, 1, 1), vertexFormat: VertexFormat.POSITION_ONLY,
  }))!
  const attributeLocations = GeometryPipeline.createAttributeLocations(geometry)
  const vertexArray = VertexArray.fromGeometry({ context, geometry, attributeLocations })
  const shaderProgram = ShaderProgram.fromCache({ context, attributeLocations, vertexShaderSource: VERTEX, fragmentShaderSource: FRAGMENT })
  const center = Cartesian3.fromDegrees(CENTER.lng, CENTER.lat, CENTER.height)
  const command = new DrawCommand({
    vertexArray, shaderProgram, primitiveType: geometry.primitiveType, pass: Pass.TRANSLUCENT,
    modelMatrix: Matrix4.multiplyByScale(Transforms.eastNorthUpToFixedFrame(center), EXTENT, new Matrix4()),
    boundingVolume: new BoundingSphere(center, Cartesian3.magnitude(EXTENT) / 2),
    // 只画背面，相机进入体内时仍能看到；遮挡由着色器按场景深度处理，因此关闭深度测试。
    renderState: RenderState.fromCache({
      cull: { enabled: true, face: CullFace.FRONT }, depthTest: { enabled: false }, depthMask: false, blending: BlendingState.ALPHA_BLEND,
    }),
    uniformMap: {
      u_field: () => texture,
      u_threshold: () => params.threshold,
      u_opacity: () => params.opacity,
      u_top: () => params.top,
      u_steps: () => Math.min(params.steps * presets[qualityOf(params.quality)].volume, MAX_STEPS),
      u_surface: () => params.mode === 'surface',
    },
  })
  let destroyed = false
  ctx.addPrimitive({
    update(frameState: any) { if (frameState.passes.render) frameState.commandList.push(command) },
    isDestroyed: () => destroyed,
    destroy() {
      destroyed = true
      vertexArray.destroy()
      shaderProgram.destroy()
      texture.destroy()
    },
  })
  ctx.addEntity({
    position: center,
    box: { dimensions: EXTENT, fill: false, outline: true },
  })
}

export default setup
