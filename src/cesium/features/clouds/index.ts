import {
  Cartesian2, Cartesian3, Ellipsoid, PixelDatatype, PixelFormat, PostProcessStage, PostProcessStageComposite,
  Sampler, Texture3D, TextureMagnificationFilter, TextureMinificationFilter, TextureWrap,
} from 'cesium'
import type { FeatureSetup } from '@/cesium/types'
import { createCloudNoise } from './noise'

const RAYMARCH = /* glsl */ `
uniform sampler2D colorTexture;
uniform sampler2D depthTexture;
uniform sampler3D u_noise;
uniform vec3 u_invRadiiBase;
uniform vec3 u_invRadiiTop;
uniform vec2 u_shellC;
uniform float u_base;
uniform float u_thickness;
uniform float u_coverage;
uniform float u_density;
uniform float u_time;
uniform float u_steps;
in vec2 v_textureCoordinates;

const float R = 6371000.0;

// 相机到壳层二次方程的常数项 c 由 CPU 用双精度算好传入，避免 float32 相消误差。
bool hitShell(vec3 ro, vec3 rd, vec3 invRadii, float c, out vec2 t) {
  vec3 o = ro * invRadii;
  vec3 d = rd * invRadii * R;
  float a = dot(d, d);
  float b = dot(o, d);
  float disc = b * b - a * c;
  if (disc < 0.0) return false;
  float q = -(b + (b >= 0.0 ? 1.0 : -1.0) * sqrt(disc));
  float t0 = q / a;
  float t1 = abs(q) > 1e-12 ? c / q : t0;
  t = vec2(min(t0, t1), max(t0, t1)) * R;
  return true;
}

// dist 为到相机的距离：屏幕像素覆盖范围超过噪声周期时退回均值，否则高空俯视会出现锯齿。
float cloudDensity(vec3 p, float dist, bool detailed) {
  float h = (length(p * u_invRadiiBase) - 1.0) * R / u_thickness;
  if (h < 0.0 || h > 1.0) return 0.0;
  vec3 wind = vec3(u_time * 12.0, u_time * 5.0, 0.0);
  float weather = texture(u_noise, p / 2600000.0).r * 0.65 + texture(u_noise, p / 610000.0 + 0.37).r * 0.35;
  float threshold = mix(0.78, 0.22, u_coverage);
  float coverage = smoothstep(threshold, threshold + 0.16, weather);
  if (coverage <= 0.01) return 0.0;
  float profile = smoothstep(0.0, 0.12, h) * smoothstep(1.0, 0.35, h);
  float shape = mix(texture(u_noise, (p + wind) / 26000.0).r, 0.55, smoothstep(6.0e5, 2.5e6, dist));
  float d = clamp(shape * profile - (1.0 - coverage) * 0.75, 0.0, 1.0);
  if (detailed && d > 0.0 && dist < 5.0e5) {
    d -= (1.0 - texture(u_noise, (p + wind * 1.7) / 5200.0).g) * 0.22 * (1.0 - d) * smoothstep(5.0e5, 1.0e5, dist);
  }
  return clamp(d, 0.0, 1.0) * u_density;
}

float phase(float cosTheta) {
  float forward = 0.75 * (1.0 - 0.36) / pow(1.36 - 1.2 * cosTheta, 1.5);
  return mix(1.0, forward, 0.55);
}

void main() {
  float depth = czm_unpackDepth(texture(depthTexture, v_textureCoordinates));
  vec4 eye = czm_windowToEyeCoordinates(gl_FragCoord.xy, depth > 0.0 ? depth : 1.0);
  eye /= eye.w;
  vec3 rd = normalize(czm_inverseViewRotation * normalize(eye.xyz));
  vec3 ro = czm_viewerPositionWC;
  float sceneT = depth > 0.0 && depth < 1.0 ? length(eye.xyz) : 1e12;

  vec2 top;
  out_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
  if (!hitShell(ro, rd, u_invRadiiTop, u_shellC.y, top) || top.y <= 0.0) return;

  float tStart = max(top.x, 0.0);
  float tEnd = top.y;
  vec2 base;
  if (hitShell(ro, rd, u_invRadiiBase, u_shellC.x, base)) {
    if (u_shellC.x < 0.0) tStart = max(tStart, base.y);
    else if (base.x > 0.0) tEnd = min(tEnd, base.x);
  }
  tEnd = min(min(tEnd, sceneT), tStart + 260000.0);
  if (tEnd <= tStart) return;

  float dt = (tEnd - tStart) / u_steps;
  float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float t = tStart + dt * jitter;
  vec3 sun = czm_sunDirectionWC;
  float sunPhase = phase(dot(rd, sun));
  float transmittance = 1.0;
  vec3 light = vec3(0.0);

  for (int i = 0; i < 160; i++) {
    if (float(i) >= u_steps || transmittance < 0.02) break;
    vec3 p = ro + rd * t;
    float d = cloudDensity(p, t, true);
    if (d > 0.001) {
      float optical = 0.0;
      for (int j = 1; j <= 4; j++) {
        optical += cloudDensity(p + sun * u_thickness * 0.11 * float(j * j) * 0.5, t, false) * u_thickness * 0.11 * float(j);
      }
      float beer = exp(-optical * 0.0032) + 0.35 * exp(-optical * 0.0008);
      float day = smoothstep(-0.12, 0.2, dot(normalize(p), sun));
      vec3 sunColor = mix(vec3(1.0, 0.52, 0.28), vec3(1.0, 0.97, 0.92), smoothstep(0.0, 0.35, dot(normalize(p), sun)));
      vec3 radiance = sunColor * beer * sunPhase * day * 0.85 + mix(vec3(0.012, 0.016, 0.03), vec3(0.34, 0.42, 0.55), day);
      float stepT = exp(-d * dt * 0.0032);
      light += transmittance * radiance * (1.0 - stepT);
      transmittance *= stepT;
    }
    t += dt;
  }
  float haze = exp(-tStart / 900000.0 * step(u_shellC.y, 0.0));
  out_FragColor = vec4(light * haze, mix(1.0, transmittance, haze));
}`

const COMPOSITE = /* glsl */ `
uniform sampler2D colorTexture;
uniform sampler2D u_clouds;
in vec2 v_textureCoordinates;
void main() {
  vec4 scene = texture(colorTexture, v_textureCoordinates);
  vec4 clouds = texture(u_clouds, v_textureCoordinates);
  out_FragColor = vec4(scene.rgb * clouds.a + clouds.rgb, scene.a);
}`

const setup: FeatureSetup = (ctx, params) => {
  const { scene } = ctx
  const size = 64
  const noise = new Texture3D({
    context: (scene as any).context,
    width: size, height: size, depth: size, flipY: false,
    pixelFormat: PixelFormat.RG,
    pixelDatatype: PixelDatatype.UNSIGNED_BYTE,
    source: { width: size, height: size, depth: size, arrayBufferView: createCloudNoise(size) },
    sampler: new Sampler({
      wrapS: TextureWrap.REPEAT, wrapT: TextureWrap.REPEAT, wrapR: TextureWrap.REPEAT,
      minificationFilter: TextureMinificationFilter.LINEAR, magnificationFilter: TextureMagnificationFilter.LINEAR,
    }),
  })
  ctx.onDispose(() => noise.destroy())

  const radii = Ellipsoid.WGS84.radii
  const inverseRadii = (h: number) => new Cartesian3(1 / (radii.x + h), 1 / (radii.y + h), 1 / (radii.z + h))
  const shellC = (h: number) => {
    const p = scene.camera.positionWC
    return (p.x / (radii.x + h)) ** 2 + (p.y / (radii.y + h)) ** 2 + (p.z / (radii.z + h)) ** 2 - 1
  }
  const started = performance.now()
  const march = new PostProcessStage({
    name: 'lab_clouds_march',
    fragmentShader: RAYMARCH,
    textureScale: 0.5,
    uniforms: {
      u_noise: () => noise,
      u_invRadiiBase: () => inverseRadii(params.base),
      u_invRadiiTop: () => inverseRadii(params.base + params.thickness),
      u_shellC: () => new Cartesian2(shellC(params.base), shellC(params.base + params.thickness)),
      u_base: () => params.base,
      u_thickness: () => params.thickness,
      u_coverage: () => params.coverage,
      u_density: () => params.density,
      u_time: () => ((performance.now() - started) / 1000) * params.wind,
      u_steps: () => params.steps,
    },
  })
  const composite = new PostProcessStage({
    name: 'lab_clouds_composite',
    fragmentShader: COMPOSITE,
    uniforms: { u_clouds: march.name },
  })
  ctx.addPostProcess(new PostProcessStageComposite({
    name: 'lab_clouds', stages: [march, composite], inputPreviousStageTexture: false,
  }))
}

export default setup
