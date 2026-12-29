/** 半分辨率光线步进。rgb 为预乘后的云光，a 为场景颜色要乘的系数（云的透过率乘以地面云影）。 */
export const MARCH = /* glsl */ `
uniform sampler2D colorTexture;
uniform sampler2D depthTexture;
uniform sampler3D u_noise;
uniform sampler2D u_cover;
uniform vec3 u_invRadiiBase;
uniform vec3 u_invRadiiTop;
uniform vec2 u_shellC;
uniform float u_thickness;
uniform float u_coverage;
uniform float u_density;
uniform float u_time;
uniform float u_steps;
uniform float u_pixelAngle;
uniform float u_cameraHeight;
in vec2 v_textureCoordinates;

const float R = 6371000.0;
const float SHAPE_SIZE = 42000.0;
const float DETAIL_SIZE = 5200.0;
const float EXTINCTION = 0.012;

float remap(float v, float a, float b) { return clamp((v - a) / (b - a), 0.0, 1.0); }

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

float heightFraction(vec3 p) { return (length(p * u_invRadiiBase) - 1.0) * R / u_thickness; }

float coverAt(vec3 p, float footprint) {
  vec3 n = normalize(p);
  vec2 uv = vec2(atan(n.y, n.x) / czm_twoPi + 0.5 - u_time * 2.0e-7, asin(n.z) / czm_pi + 0.5);
  float w = textureLod(u_cover, uv, log2(max(footprint / 9800.0, 1.0))).r;
  return clamp(w + (u_coverage - 0.5) * 1.3, 0.0, 1.0) * smoothstep(0.0, 0.08, u_coverage);
}

// footprint 为一个像素（或一步）覆盖的米数，用来选纹理层级；看不清单朵云时直接用云量，画面不会闪烁。
float densityAt(vec3 p, float cover, float footprint, bool detailed) {
  float h = heightFraction(p);
  if (h <= 0.0 || h >= 1.0 || cover <= 0.01) return 0.0;
  float top = mix(0.45, 1.0, smoothstep(0.15, 0.85, cover));
  float y = h / top;
  if (y >= 1.0) return 0.0;
  float profile = smoothstep(0.0, 0.10, y) * smoothstep(1.0, 0.45, y);
  float far = smoothstep(1200.0, 6000.0, footprint);
  // 云量图就是俯视时的不透明度，反推出对应的密度，远看才与真实云图一致。
  float smooth_ = -log(1.0 - 0.97 * cover) * profile / (EXTINCTION * u_thickness * top * 0.68);
  if (far >= 1.0) return smooth_ * u_density;

  vec3 wind = vec3(u_time * 14.0, u_time * 6.0, 0.0);
  float shape = textureLod(u_noise, (p + wind) / SHAPE_SIZE, log2(max(footprint / 328.0, 1.0))).r;
  float broad = textureLod(u_noise, (p + wind) / (SHAPE_SIZE * 4.3) + 0.31, log2(max(footprint / 1410.0, 1.0))).r;
  shape = mix(shape, broad, 0.28);
  float amount = mix(0.36, 0.92, cover) + (broad - 0.5) * 0.22;
  float d = remap(shape * (0.35 + 0.65 * profile), 1.0 - amount, 1.0) * smoothstep(0.02, 0.25, cover) * smoothstep(0.0, 0.10, y);
  if (detailed && d > 0.0 && footprint < 240.0) {
    float detail = textureLod(u_noise, (p + wind * 1.6) / DETAIL_SIZE, log2(max(footprint / 41.0, 1.0))).g;
    // 云底是丝状，云顶是团状。
    float erosion = mix(detail, 1.0 - detail, clamp(y * 4.0, 0.0, 1.0)) * 0.38 * (1.0 - smoothstep(60.0, 240.0, footprint));
    d = remap(d, erosion, 1.0);
  }
  return mix(smoothstep(0.0, 0.42, d), smooth_, far) * u_density;
}

float opticalDepthToSun(vec3 p, vec3 sun, float cover, float footprint) {
  float total = 0.0, travelled = 0.0;
  float stepSize = u_thickness * 0.022;
  for (int i = 0; i < 6; i++) {
    vec3 q = p + sun * (travelled + stepSize * 0.5);
    total += densityAt(q, cover, max(footprint, stepSize * 0.5), i < 2) * stepSize;
    travelled += stepSize;
    stepSize *= 1.75;
  }
  return total * EXTINCTION;
}

// 远处一步跨过整层云，算不出自遮挡，用朝太阳方向的云量差补出明暗起伏。
float relief(vec3 p, vec3 sun, float cover, float footprint) {
  vec3 up = normalize(p);
  vec3 along = sun - up * dot(sun, up);
  float reach = max(footprint * 2.5, 9000.0);
  float toward = coverAt(p + normalize(along + 1e-4) * reach, footprint);
  return 1.0 + clamp((cover - toward) * 0.9, -0.38, 0.22) * smoothstep(0.05, 0.5, length(along));
}

float henyey(float c, float g) { return (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * c, 1.5); }

// 多次散射近似：每一阶衰减更慢、方向性更弱，厚云内部因此不会发黑。
float scatter(float tau, float c) {
  float sum = 0.0, energy = 1.0, attenuation = 1.0, g = 1.0;
  for (int i = 0; i < 4; i++) {
    float phase = mix(henyey(c, -0.25 * g), henyey(c, 0.78 * g), 0.55);
    sum += energy * min(phase, 5.0) * exp(-tau * attenuation);
    energy *= 0.52;
    attenuation *= 0.28;
    g *= 0.45;
  }
  return sum;
}

float bayer4(vec2 pixel) {
  ivec2 p = ivec2(pixel) & 3;
  int a = p.x ^ p.y;
  int v = ((a & 1) << 3) | ((p.y & 1) << 2) | ((a & 2)) | ((p.y & 2) >> 1);
  return (float(v) + 0.5) / 16.0;
}

void main() {
  float depth = czm_unpackDepth(texture(depthTexture, v_textureCoordinates));
  bool isScene = depth > 0.0 && depth < 1.0;
  vec4 eye = czm_windowToEyeCoordinates(v_textureCoordinates * czm_viewport.zw, isScene ? depth : 1.0);
  eye /= eye.w;
  vec3 rd = normalize(czm_inverseViewRotation * normalize(eye.xyz));
  vec3 ro = czm_viewerPositionWC;
  float sceneT = isScene ? length(eye.xyz) : 1e12;
  vec3 sun = czm_sunDirectionWC;
  float jitter = bayer4(gl_FragCoord.xy);

  float shadow = 1.0;
  if (isScene) {
    vec3 ground = ro + rd * sceneT;
    float elevation = dot(normalize(ground), sun);
    vec2 lit;
    float c = dot(ground * u_invRadiiBase, ground * u_invRadiiBase) - 1.0;
    if (elevation > 0.02 && c < 0.0 && hitShell(ground, sun, u_invRadiiBase, c, lit)) {
      float slant = u_thickness / max(elevation, 0.2);
      float footprint = max(sceneT * u_pixelAngle, 150.0);
      float tau = 0.0;
      for (int i = 0; i < 4; i++) {
        vec3 q = ground + sun * (lit.y + slant * (float(i) + 0.25 + jitter * 0.5) * 0.25);
        tau += densityAt(q, coverAt(q, footprint), footprint, false) * slant * 0.25;
      }
      shadow = mix(1.0, 0.5 + 0.5 * exp(-tau * EXTINCTION * 0.6), smoothstep(0.02, 0.2, elevation));
    }
  }
  out_FragColor = vec4(0.0, 0.0, 0.0, shadow);

  vec2 top;
  if (!hitShell(ro, rd, u_invRadiiTop, u_shellC.y, top) || top.y <= 0.0) return;
  float tStart = max(top.x, 0.0);
  float tEnd = top.y;
  vec2 base;
  if (hitShell(ro, rd, u_invRadiiBase, u_shellC.x, base)) {
    if (u_shellC.x < 0.0) tStart = max(tStart, base.y);
    else if (base.x > 0.0) tEnd = min(tEnd, base.x);
  }
  tEnd = min(min(tEnd, sceneT), tStart + 320000.0);
  if (tEnd <= tStart) return;

  float span = tEnd - tStart;
  // 掠射时路径很长，把采样集中在近处。
  float power = mix(1.0, 2.2, smoothstep(15000.0, 120000.0, span) * step(tStart, 60000.0));
  float cosSun = dot(rd, sun);
  float transmittance = 1.0, distanceSum = 0.0, weightSum = 0.0;
  vec3 light = vec3(0.0);

  for (int i = 0; i < 160; i++) {
    if (float(i) >= u_steps || transmittance < 0.015) break;
    float x0 = float(i) / u_steps, x1 = float(i + 1) / u_steps;
    float a = pow(x0, power), b = pow(x1, power);
    float dt = (b - a) * span;
    float t = tStart + mix(a, b, jitter) * span;
    vec3 p = ro + rd * t;
    float footprint = max(t * u_pixelAngle, dt * 0.25);
    float cover = coverAt(p, footprint);
    float d = densityAt(p, cover, footprint, true);
    if (d <= 0.001) continue;

    float elevation = dot(normalize(p), sun);
    float day = smoothstep(-0.10, 0.12, elevation);
    float y = heightFraction(p);
    float tau = opticalDepthToSun(p, sun, cover, footprint);
    vec3 sunColor = mix(mix(vec3(1.25, 0.56, 0.24), vec3(0.85, 0.60, 0.44), smoothstep(300.0, 6000.0, footprint)), vec3(1.0, 0.97, 0.93), smoothstep(-0.05, 0.26, elevation)) * day;
    vec3 sky = mix(vec3(0.20, 0.25, 0.33), vec3(0.42, 0.54, 0.72), y) * mix(0.03, 1.0, day);
    float farShade = footprint > 300.0 ? mix(1.0, relief(p, sun, cover, footprint), smoothstep(300.0, 3000.0, footprint)) : 1.0;
    vec3 radiance = (sunColor * scatter(tau, cosSun) * 0.92 + sky * 0.52) * farShade;

    float stepT = exp(-d * dt * EXTINCTION);
    float weight = transmittance * (1.0 - stepT);
    light += radiance * weight;
    distanceSum += t * weight;
    weightSum += weight;
    transmittance *= stepT;
  }
  if (weightSum <= 0.0) return;

  // 只压缩高光，保留云的白色和暗部层次。
  vec3 color = light / weightSum;
  color = color * (1.0 + color / 6.25) / (1.0 + color * 0.72);
  light = min(color * 1.12, 1.0) * weightSum;
  float inside = exp(-max(u_cameraHeight, 0.0) / 9000.0);
  float haze = (1.0 - exp(-(distanceSum / weightSum) / 130000.0)) * inside;
  float dayHere = smoothstep(-0.10, 0.2, dot(normalize(ro), sun));
  light = mix(light, vec3(0.66, 0.78, 0.90) * dayHere * weightSum, haze);
  out_FragColor = vec4(light, transmittance * shadow);
}`

/** 按 4 像素宽的方框滤波，正好抵消 4×4 抖动；深度相差大的样本不参与，避免云从山脊边缘渗出。 */
export const COMPOSITE = /* glsl */ `
uniform sampler2D colorTexture;
uniform sampler2D depthTexture;
uniform sampler2D u_clouds;
in vec2 v_textureCoordinates;

float viewDistance(vec2 uv) {
  float depth = czm_unpackDepth(texture(depthTexture, uv));
  if (depth <= 0.0 || depth >= 1.0) return 1e8;
  vec4 eye = czm_windowToEyeCoordinates(uv * czm_viewport.zw, depth);
  return -eye.z / eye.w;
}

void main() {
  vec4 scene = texture(colorTexture, v_textureCoordinates);
  vec2 size = vec2(textureSize(u_clouds, 0));
  vec2 pixel = v_textureCoordinates * size - 0.5;
  vec2 corner = floor(pixel + 0.5) - 2.0;
  float here = viewDistance(v_textureCoordinates);
  vec4 sum = vec4(0.0);
  float total = 0.0;
  for (int y = 0; y < 5; y++) for (int x = 0; x < 5; x++) {
    vec2 at = corner + vec2(float(x), float(y));
    vec2 uv = (at + 0.5) / size;
    vec2 w = clamp(2.5 - abs(at - pixel), 0.0, 1.0);
    float weight = w.x * w.y / (1.0 + 40.0 * abs(viewDistance(uv) - here) / here);
    sum += texture(u_clouds, uv) * weight;
    total += weight;
  }
  sum /= max(total, 1e-5);
  out_FragColor = vec4(scene.rgb * sum.a + sum.rgb, scene.a);
}`
