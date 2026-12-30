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
vec3 drift() { return vec3(u_time * 14.0, u_time * 6.0, 0.0); }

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
  // 拉开对比：薄雾收成晴空，厚云保持不透明，云缝才干净。
  w = mix(w, smoothstep(0.08, 1.0, w), 0.8);
  return clamp(w + (u_coverage - 0.5) * 1.3, 0.0, 1.0) * smoothstep(0.0, 0.08, u_coverage);
}

// 同一根云柱上下取同一个值，用来决定这里是矮云还是塔状高云。
float columnAt(vec3 p, float footprint) {
  if (footprint >= 6000.0) return 0.5;
  float column = textureLod(u_noise, (normalize(p) * R + drift()) / COLUMN_SIZE, max(lod(footprint, COLUMN_SIZE), 1.0)).r;
  // 远到分不清云柱时取平均值，否则太空里的厚云会布满颗粒。
  return mix(column, 0.5, smoothstep(1500.0, 6000.0, footprint));
}

float topOf(float cover, float column) {
  return mix(0.22, 1.0, clamp(smoothstep(0.15, 0.95, cover) * 0.4 + smoothstep(0.38, 0.80, column) * 0.75, 0.0, 1.0));
}

// footprint 为一个像素（或一步）覆盖的米数，用来选纹理层级；看不清单朵云时直接用云量，画面不会闪烁。
float densityAt(vec3 p, float cover, float column, float footprint, bool detailed) {
  float h = heightFraction(p);
  if (h <= 0.0 || h >= 1.0 || cover <= 0.01) return 0.0;
  float top = topOf(cover, column);
  float y = h / top;
  if (y >= 1.0) return 0.0;
  float far = smoothstep(1200.0, 6000.0, footprint);
  float profile = smoothstep(0.0, 0.10, y) * smoothstep(1.0, 0.40, y);
  // 云量图就是俯视时的不透明度，反推出对应的密度，远看才与真实云图一致。
  float smooth_ = -log(1.0 - 0.97 * cover) * profile / (EXTINCTION * u_thickness * top * 0.65);
  if (far >= 1.0) return smooth_ * u_density;

  // 主体用模糊两级的噪声，只留大团块；碎粒交给下面的边缘侵蚀。
  float shape = textureLod(u_noise, (p + drift()) / SHAPE_SIZE, max(lod(footprint, SHAPE_SIZE), 1.2)).r;
  float amount = mix(0.40, 0.98, cover) + (column - 0.5) * 0.55;
  float d = remap(shape * (0.30 + 0.70 * profile), 1.0 - amount, 1.0) * smoothstep(0.02, 0.25, cover) * smoothstep(0.0, 0.07, y);
  if (detailed && d > 0.0 && footprint < 260.0) {
    float detail = textureLod(u_noise, (p + drift() * 1.6) / DETAIL_SIZE, lod(footprint, DETAIL_SIZE)).g;
    if (footprint < 40.0) detail = mix(detail, textureLod(u_noise, (p + drift() * 2.2) / WISP_SIZE, lod(footprint, WISP_SIZE)).g, 0.32 * (1.0 - smoothstep(12.0, 40.0, footprint)));
    // 云底是丝状，云顶是团状；只啃边缘，不掏空云心。
    float erosion = mix(detail, 1.0 - detail, clamp(y * 4.0, 0.0, 1.0)) * 0.42 * (1.0 - smoothstep(0.1, 0.6, d)) * (1.0 - smoothstep(80.0, 260.0, footprint));
    d = remap(d, erosion, 1.0);
  }
  return mix(smoothstep(0.06, 0.40, d) * mix(0.55, 1.15, y), smooth_, far) * u_density;
}`
