/** 全部在以林地中心为原点的东北天局部坐标系里计算，坐标小，不会抖动。 */
const INSTANCE = /* glsl */ `
in vec4 a_place;   // 位置、缩放
in vec2 a_look;    // 朝向、树种
in vec4 a_tint;
in vec4 a_ground;  // 地面法线
uniform float u_time;
uniform float u_wind;
uniform float u_near;

vec3 cameraLocal() { return (czm_inverseModelView * vec4(0.0, 0.0, 0.0, 1.0)).xyz; }
vec3 sunLocal() { return normalize((czm_inverseModelView * vec4(czm_sunDirectionEC, 0.0)).xyz); }
vec3 turn(vec3 v, float yaw) {
  float c = cos(yaw), s = sin(yaw);
  return vec3(c * v.x - s * v.y, s * v.x + c * v.y, v.z);
}
// 1 表示完全用实体树，0 表示完全用贴图；两边用同一个值，过渡时不会缺一块。
float nearness(vec3 base, vec3 eye) { return 1.0 - smoothstep(u_near * 0.78, u_near, length(base - eye)); }
vec2 sway(vec3 base, float lift) {
  float gust = 0.6 + 0.4 * sin(u_time * 0.5 + dot(base.xy, vec2(0.012, 0.019)));
  float phase = dot(base.xy, vec2(0.31, 0.47));
  return vec2(sin(u_time * 1.5 + phase), cos(u_time * 1.2 + phase * 1.3) * 0.6) * gust * u_wind * lift * lift * 0.0035;
}`

const SHADE = /* glsl */ `
float dither() { return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); }

vec3 shade(vec3 color, vec3 normal, vec3 view, vec3 sun, float leaf, float dist) {
  vec3 albedo = pow(color, vec3(2.2));
  albedo = mix(albedo, vec3(dot(albedo, vec3(0.2126, 0.7152, 0.0722))), 0.2);
  float day = smoothstep(-0.10, 0.30, sun.z);
  vec3 sunColor = mix(vec3(1.0, 0.50, 0.24), vec3(1.0, 0.95, 0.85), smoothstep(0.0, 0.38, sun.z)) * day;
  float wrap = clamp((dot(normal, sun) + 0.22) / 1.22, 0.0, 1.0);
  // 逆光时阳光透过叶片，边缘发亮。
  float through = leaf * pow(clamp(dot(-view, sun), 0.0, 1.0), 4.0) * 0.9;
  vec3 sky = mix(vec3(0.24, 0.25, 0.16), vec3(0.56, 0.64, 0.66), normal.z * 0.5 + 0.5) * mix(0.03, 1.0, day);
  vec3 lit = albedo * (sunColor * wrap * wrap * 2.3 + sky * 0.62) + albedo * vec3(1.15, 1.2, 0.5) * sunColor * through;
  lit = mix(lit, vec3(0.42, 0.55, 0.70) * mix(0.03, 1.0, day), 1.0 - exp(-dist / 120000.0));
  return pow(lit / (1.0 + lit * 0.25), vec3(1.0 / 2.2));
}`

export const TREE_VERTEX = /* glsl */ `
in vec3 position;
in vec4 normal;
in vec2 st;
in vec4 color;
${INSTANCE}
out vec3 v_local;
out vec3 v_normal;
out vec2 v_st;
out vec4 v_color;
out vec3 v_tint;
flat out vec4 v_sun;
void main() {
  // 模型是 Y 轴朝上，转成 Z 轴朝上。
  vec3 p = turn(vec3(position.x, -position.z, position.y), a_look.x) * a_place.w;
  p.xy += sway(a_place.xyz, p.z);
  p += color.a * 0.05 * u_wind * sin(u_time * 5.0 + p.yzx * 2.1 + a_look.x);
  v_local = a_place.xyz + p;
  v_normal = turn(vec3(normal.x, -normal.z, normal.y), a_look.x);
  v_st = st;
  v_color = color;
  v_tint = a_tint.rgb * 2.0;
  v_sun = vec4(sunLocal(), nearness(a_place.xyz, cameraLocal()));
  gl_Position = czm_modelViewProjection * vec4(v_local, 1.0);
}`

export const TREE_FRAGMENT = /* glsl */ `
uniform sampler2D u_leaves;
uniform sampler2D u_bark;
in vec3 v_local;
in vec3 v_normal;
in vec2 v_st;
in vec4 v_color;
in vec3 v_tint;
flat in vec4 v_sun;
${SHADE}
void main() {
  if (dither() >= v_sun.w) discard;
  bool leaf = v_color.a > 0.5;
  vec4 texel = leaf ? texture(u_leaves, v_st) : vec4(texture(u_bark, v_st).rgb, 1.0);
  float level = leaf ? max(textureQueryLodSafe(v_st * 1024.0), 0.0) : 0.0;
  if (texel.a * (1.0 + level * 0.25) < 0.45) discard;
  vec3 toEye = (czm_inverseModelView * vec4(0.0, 0.0, 0.0, 1.0)).xyz - v_local;
  float dist = length(toEye);
  vec3 color = texel.rgb * v_color.rgb * (leaf ? v_tint : vec3(1.0));
  out_FragColor = vec4(shade(color, normalize(v_normal), toEye / dist, v_sun.xyz, float(leaf), dist), 1.0);
}`.replace('void main() {', `float textureQueryLodSafe(vec2 texels) {
  vec2 dx = dFdx(texels), dy = dFdy(texels);
  return 0.5 * log2(max(max(dot(dx, dx), dot(dy, dy)), 1e-6));
}
void main() {`)

export const IMPOSTOR_VERTEX = /* glsl */ `
in vec2 corner;
${INSTANCE}
uniform vec4 u_species[4];  // 高度、贴图半径、树冠半径
out vec3 v_local;
out vec2 v_corner;
out vec3 v_tint;
flat out vec3 v_right;
flat out vec3 v_up;
flat out vec3 v_view;
flat out vec4 v_sun;
flat out vec4 v_cell;  // 树种、方位、仰角行
void main() {
  vec4 species = u_species[int(a_look.y + 0.5)];
  vec3 eye = cameraLocal();
  vec3 center = a_place.xyz + vec3(0.0, 0.0, species.x * 0.5 * a_place.w);
  vec3 view = normalize(eye - center);
  float near = nearness(a_place.xyz, eye);
  vec3 right = normalize(vec3(-view.y, view.x, 0.0) + vec3(1e-5, 0.0, 0.0));
  vec3 up = cross(view, right);
  float size = near >= 1.0 ? 0.0 : species.y * a_place.w;
  v_local = center + (right * corner.x + up * corner.y) * size;
  v_local.xy += sway(a_place.xyz, max(v_local.z - a_place.z, 0.0));
  vec3 own = turn(view, -a_look.x);
  float azimuth = atan(own.x, -own.y) / czm_twoPi * 4.0;
  v_cell = vec4(a_look.y, azimuth, clamp((degrees(asin(clamp(view.z, -1.0, 1.0))) - 4.0) / 34.0, 0.0, 2.0), near);
  v_corner = corner;
  v_tint = a_tint.rgb * 2.0;
  v_right = right; v_up = up; v_view = view;
  v_sun = vec4(sunLocal(), length(eye - center));
  gl_Position = czm_modelViewProjection * vec4(v_local, 1.0);
}`

export const IMPOSTOR_FRAGMENT = /* glsl */ `
uniform sampler2D u_impostors;
in vec3 v_local;
in vec2 v_corner;
in vec3 v_tint;
flat in vec3 v_right;
flat in vec3 v_up;
flat in vec3 v_view;
flat in vec4 v_sun;
flat in vec4 v_cell;
${SHADE}
vec4 cell(float azimuth, float row, float level) {
  vec2 inner = clamp(vec2(v_corner.x, -v_corner.y) * 0.5 + 0.5, 0.015, 0.985);
  vec2 at = vec2(floor(v_cell.x + 0.5) * 4.0 + mod(azimuth, 4.0), row);
  vec4 texel = textureLod(u_impostors, (at + inner) / vec2(16.0, 3.0), level);
  return vec4(texel.rgb * texel.a, texel.a);
}
void main() {
  if (1.0 - dither() > 1.0 - v_cell.w) discard;
  vec2 dx = dFdx(v_corner) * 128.0, dy = dFdy(v_corner) * 128.0;
  float level = clamp(0.5 * log2(max(max(dot(dx, dx), dot(dy, dy)), 1e-6)), 0.0, 4.0);
  float a0 = floor(v_cell.y), r0 = min(floor(v_cell.z), 1.0);
  // 收窄混合区间，减少两个角度叠在一起的重影。
  float fa = smoothstep(0.3, 0.7, v_cell.y - a0), fr = smoothstep(0.3, 0.7, v_cell.z - r0);
  vec4 texel = mix(mix(cell(a0, r0, level), cell(a0 + 1.0, r0, level), fa), mix(cell(a0, r0 + 1.0, level), cell(a0 + 1.0, r0 + 1.0, level), fa), fr);
  // 缩小后镂空处会变透明，按层级补偿，远处的树才不会变瘦。
  if (texel.a * (1.0 + level * 0.12) < 0.42) discard;
  vec3 color = texel.rgb / texel.a;
  // 缩小后枝叶间的明暗被平均掉，拉开对比补回来。
  color *= mix(0.55, 1.2, smoothstep(0.12, 0.42, dot(color, vec3(0.3, 0.6, 0.1)))) * v_tint;
  vec2 q = v_corner * 1.25;
  vec3 normal = normalize(v_right * q.x + v_up * q.y + v_view * sqrt(max(1.0 - dot(q, q), 0.05)) + vec3(0.0, 0.0, 0.35));
  out_FragColor = vec4(shade(color, normal, v_view, v_sun.xyz, 1.0, v_sun.w), 1.0);
}`

/** 树下的软阴影，贴着坡面，朝背光方向拉长。 */
export const SHADOW_VERTEX = /* glsl */ `
in vec2 corner;
${INSTANCE}
uniform vec4 u_species[4];
out vec2 v_corner;
flat out float v_strength;
void main() {
  vec4 species = u_species[int(a_look.y + 0.5)];
  vec3 eye = cameraLocal(), sun = sunLocal(), n = normalize(a_ground.xyz);
  vec3 away = normalize(vec3(-sun.xy, 0.0) + vec3(1e-5, 0.0, 0.0));
  away = normalize(away - n * dot(away, n));
  vec3 side = cross(n, away);
  float radius = species.z * a_place.w;
  float reach = min(species.x * 0.45 * a_place.w * length(sun.xy) / max(sun.z, 0.25), radius * 2.6);
  vec3 p = a_place.xyz + away * (reach * 0.55 + corner.y * (radius + reach * 0.5)) * 1.15 + side * corner.x * radius * 1.2 + n * 0.4;
  p = mix(p, eye, 0.003);
  v_corner = corner;
  v_strength = mix(0.10, 0.30, smoothstep(0.0, 0.3, sun.z));
  gl_Position = czm_modelViewProjection * vec4(p, 1.0);
}`

export const SHADOW_FRAGMENT = /* glsl */ `
in vec2 v_corner;
flat in float v_strength;
void main() {
  float alpha = v_strength * (1.0 - smoothstep(0.25, 1.0, length(v_corner)));
  if (alpha < 0.01) discard;
  out_FragColor = vec4(0.02, 0.035, 0.03, alpha);
}`
