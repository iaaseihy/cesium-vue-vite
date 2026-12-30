/** 尾迹保留的位置数，和一个粒子从出生到重生的步数。 */
export const HISTORY = 40
export const LIFE = 130

/** 贴图每行是一个时刻，每列是一个粒子：xy 经纬度（弧度），z 风速，w 已存活步数。 */
export const WIND_VERTEX = /* glsl */ `
uniform highp sampler2D u_trails;
uniform float u_head;
uniform float u_fraction;
uniform float u_length;
uniform float u_width;
uniform float u_height;
in vec2 a_corner;
in float a_particle;
out float v_speed;
out float v_alpha;
out float v_side;

vec4 fetch(float age) {
  float row = mod(u_head - age + ${HISTORY}.0, ${HISTORY}.0);
  return texelFetch(u_trails, ivec2(int(a_particle), int(row + 0.5)), 0);
}

vec3 toWorld(vec2 lngLat) {
  float s = sin(lngLat.y), c = cos(lngLat.y);
  float n = 6378137.0 / sqrt(1.0 - 0.00669437999 * s * s);
  return vec3((n + u_height) * c * cos(lngLat.x), (n + u_height) * c * sin(lngLat.x), (n * 0.99330562001 + u_height) * s);
}

// 上一个时刻到当前时刻之间按时间插值，粒子匀速前进而不是一格一格跳。
vec4 clipAt(float age, float oldest) {
  vec3 newer = toWorld(fetch(min(age, oldest)).xy);
  vec3 older = toWorld(fetch(min(age + 1.0, oldest)).xy);
  return czm_viewProjection * vec4(mix(older, newer, u_fraction), 1.0);
}

void main() {
  vec4 head = fetch(0.0);
  // 重生之前的位置属于上一个粒子，不能连线。
  float oldest = min(head.w, ${HISTORY - 1}.0);
  float along = a_corner.x;
  float age = along * u_length * ${HISTORY - 2}.0;
  vec4 here = clipAt(floor(age), oldest);
  vec4 ahead = clipAt(max(floor(age) - 1.0, 0.0), oldest);
  vec4 behind = clipAt(floor(age) + 1.0, oldest);
  vec2 direction = (ahead.xy / ahead.w - behind.xy / behind.w) * czm_viewport.zw;
  float size = length(direction);
  vec2 normal = size > 1e-4 ? vec2(-direction.y, direction.x) / size : vec2(0.0);
  // 线宽按屏幕像素计算，与镜头高度无关；两侧各留半像素做抗锯齿。
  float halfWidth = 0.5 * u_width * czm_pixelRatio * mix(1.0, 0.45, along) + 0.5;
  here.xy += normal * a_corner.y * halfWidth * 2.0 / czm_viewport.zw * here.w;
  gl_Position = here;
  v_side = a_corner.y * halfWidth;
  v_speed = head.z;
  float born = smoothstep(0.0, 12.0, head.w), dying = 1.0 - smoothstep(${LIFE - 30}.0, ${LIFE}.0, head.w);
  v_alpha = pow(1.0 - along, 1.4) * born * dying;
}`

export const WIND_FRAGMENT = /* glsl */ `
uniform float u_width;
in float v_speed;
in float v_alpha;
in float v_side;

vec3 ramp(float t) {
  vec3 color = mix(vec3(0.33, 0.55, 0.95), vec3(0.36, 0.86, 0.86), smoothstep(0.0, 0.25, t));
  color = mix(color, vec3(0.97, 0.93, 0.55), smoothstep(0.25, 0.5, t));
  color = mix(color, vec3(1.0, 0.58, 0.26), smoothstep(0.5, 0.75, t));
  return mix(color, vec3(0.98, 0.25, 0.30), smoothstep(0.75, 1.0, t));
}

void main() {
  float edge = clamp(0.5 * u_width * czm_pixelRatio + 0.5 - abs(v_side), 0.0, 1.0);
  float alpha = v_alpha * edge * mix(0.55, 1.0, smoothstep(1.0, 10.0, v_speed));
  if (alpha < 0.01) discard;
  out_FragColor = vec4(ramp(clamp(v_speed / 24.0, 0.0, 1.0)), alpha);
}`
