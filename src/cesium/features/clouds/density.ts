/** 云的形状：云量图决定哪里有云，三维噪声决定云的高低、团块和边缘。 */
export const DENSITY = /* glsl */ `
uniform sampler3D u_noise;
uniform sampler2D u_cover;
uniform vec3 u_invRadiiBase;
uniform vec3 u_invRadiiTop;
uniform float u_thickness;
uniform float u_coverage;
uniform float u_density;
uniform float u_time;

const float R = 6371000.0;
const float COLUMN_SIZE = 71000.0;
const float SHAPE_SIZE = 25000.0;
const float DETAIL_SIZE = 5300.0;
const float WISP_SIZE = 1170.0;
const float EXTINCTION = 0.014;

float remap(float v, float a, float b) { return clamp((v - a) / (b - a), 0.0, 1.0); }
float lod(float footprint, float size) { return log2(max(footprint * 128.0 / size, 1.0)); }
uniform vec2 u_spin;
// 绕地轴转一个角度，云在任何经度都是水平向东飘，不会上下流动。
vec3 drifted(vec3 p) { return vec3(p.x * u_spin.x + p.y * u_spin.y, p.y * u_spin.x - p.x * u_spin.y, p.z); }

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
  vec2 uv = vec2(atan(n.y, n.x) / czm_twoPi + 0.5 - u_time * 1.35e-7, asin(n.z) / czm_pi + 0.5);
  float w = textureLod(u_cover, uv, log2(max(footprint / 9800.0, 1.0))).r;
  // 拉开对比：薄雾收成晴空，厚云保持不透明，云缝才干净。
  w = mix(w, smoothstep(0.08, 1.0, w), 0.8);
  return clamp(w + (u_coverage - 0.5) * 1.3, 0.0, 1.0) * smoothstep(0.0, 0.08, u_coverage);
}

// 同一根云柱上下取同一个值，用来决定这里是矮云还是塔状高云。
float columnAt(vec3 p, float footprint) {
  if (footprint >= 6000.0) return 0.5;
  float column = textureLod(u_noise, drifted(normalize(p) * R) / COLUMN_SIZE, max(lod(footprint, COLUMN_SIZE), 1.0)).r;
  // 远到分不清云柱时取平均值，否则太空里的厚云会布满颗粒。
  return mix(column, 0.5, smoothstep(1500.0, 6000.0, footprint));
}

float topOf(float cover, float column) {
  return mix(0.22, 1.0, clamp(smoothstep(0.15, 0.95, cover) * 0.4 + smoothstep(0.38, 0.80, column) * 0.75, 0.0, 1.0));
}

// 大涡的两个通道同时扭曲小涡坐标。两级相对主体缓慢错动，云边会卷曲而不是整块平移。
float edgeErosion(vec3 p, float y, float footprint) {
  vec3 q = drifted(p);
  vec3 curl = q + vec3(0.7, -0.4, 1.1) * u_time;
  vec2 eddy = textureLod(u_noise, curl / DETAIL_SIZE, lod(footprint, DETAIL_SIZE)).rg - 0.5;
  float edge = eddy.y * 0.78 + eddy.x * 0.22;
  if (footprint < 100.0) {
    vec3 warp = vec3(eddy, eddy.x - eddy.y) * 165.0;
    vec3 wisp = q.zxy * vec3(1.0, -1.0, 1.0) + warp + vec3(-0.6, 0.3, 0.8) * u_time;
    float fine = textureLod(u_noise, wisp / WISP_SIZE, lod(footprint, WISP_SIZE)).g;
    edge += (fine - 0.5) * 0.46 * (1.0 - smoothstep(22.0, 100.0, footprint));
  }
  float erosion = 0.20 + 0.48 * edge * mix(1.0, -1.0, smoothstep(0.05, 0.35, y));
  return clamp(erosion, 0.0, 0.46) * (1.0 - smoothstep(90.0, 300.0, footprint));
}

// footprint 为一个像素（或一步）覆盖的米数，用来选纹理层级；看不清单朵云时直接用云量，画面不会闪烁。
float densityAt(vec3 p, float cover, float column, float footprint, bool detailed) {
  float h = heightFraction(p);
  if (h <= 0.0 || h >= 1.0 || cover <= 0.01) return 0.0;
  float top = topOf(cover, column);
  float y = h / top;
  if (y >= 1.0) return 0.0;
  float far = smoothstep(1200.0, 6000.0, footprint);
  float profile = smoothstep(0.0, 0.10, y) * (1.0 - smoothstep(0.40, 1.0, y));
  // 云量图就是俯视时的不透明度，反推出对应的密度，远看才与真实云图一致。
  float smooth_ = -log(1.0 - 0.97 * cover) * profile / (EXTINCTION * u_thickness * top * 0.65);
  if (far >= 1.0) return smooth_ * u_density;

  // 主体用模糊两级的噪声，只留大团块；碎粒交给下面的边缘侵蚀。
  float shape = textureLod(u_noise, drifted(p) / SHAPE_SIZE, max(lod(footprint, SHAPE_SIZE), 1.2)).r;
  float amount = mix(0.40, 0.98, cover) + (column - 0.5) * 0.55;
  float d = remap(shape * (0.30 + 0.70 * profile), 1.0 - amount, 1.0) * smoothstep(0.02, 0.25, cover) * smoothstep(0.0, 0.07, y);
  if (detailed && d > 0.0 && d < 0.6 && footprint < 300.0) {
    float erosion = edgeErosion(p, y, footprint) * (1.0 - smoothstep(0.1, 0.6, d));
    d = remap(d, erosion, 1.0);
  }
  return mix(smoothstep(0.06, 0.40, d) * mix(0.55, 1.15, y), smooth_, far) * u_density;
}`
