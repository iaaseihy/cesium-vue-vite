/** 全部在以林地中心为原点的东北天局部坐标系里计算，坐标小，不会抖动。 */
export const INSTANCE = /* glsl */ `
in vec4 a_place;   // 位置、缩放
in vec2 a_look;    // 朝向、树种
in vec4 a_tint;    // 颜色，a 为周围树木的遮挡
in vec4 a_ground;  // 地面法线
uniform float u_time;
uniform float u_wind;
uniform vec2 u_range;      // 完整网格、简化网格的最远距离
uniform vec4 u_species[6]; // 高度、贴图半径、树冠半径

vec3 cameraLocal() { return (czm_inverseModelView * vec4(0.0, 0.0, 0.0, 1.0)).xyz; }
vec3 sunLocal() { return normalize((czm_inverseModelView * vec4(czm_sunDirectionEC, 0.0)).xyz); }
vec3 turn(vec3 v, float yaw) {
  float c = cos(yaw), s = sin(yaw);
  return vec3(c * v.x - s * v.y, s * v.x + c * v.y, v.z);
}
// x 为完整网格、y 为完整加简化网格的占比；三级用同一组值，过渡时不会缺一块。
vec2 nearness(vec3 base, vec3 eye) {
  float d = length(base - eye);
  return 1.0 - smoothstep(u_range * 0.88, u_range, vec2(d));
}
vec2 sway(vec3 base, float lift) {
  float gust = 0.6 + 0.4 * sin(u_time * 0.5 + dot(base.xy, vec2(0.012, 0.019)));
  float phase = dot(base.xy, vec2(0.31, 0.47));
  return vec2(sin(u_time * 1.5 + phase), cos(u_time * 1.2 + phase * 1.3) * 0.6) * gust * u_wind * lift * lift * 0.0035;
}`

/** 从某个方向看树时该取哪几格贴图。v_cell 为树种起始格、方位、仰角行。 */
export const CELL = /* glsl */ `
vec3 cellFor(vec3 view, float yaw, float species) {
  vec3 own = turn(view, -yaw);
  float elevation = degrees(asin(clamp(view.z, -1.0, 1.0)));
  float row = elevation < 32.0 ? (elevation - 4.0) / 28.0 : 1.0 + (elevation - 32.0) / 34.0;
  return vec3(floor(species + 0.5) * 24.0, atan(own.x, -own.y) / czm_twoPi * 8.0, clamp(row, 0.0, 2.0));
}`

export const ATLAS = /* glsl */ `
vec2 atlas(vec2 corner, vec3 cell, float azimuth, float row) {
  float index = cell.x + row * 8.0 + mod(azimuth, 8.0);
  vec2 inner = clamp(vec2(corner.x, -corner.y) * 0.5 + 0.5, 0.012, 0.988);
  return (vec2(mod(index, 16.0), floor(index / 16.0)) + inner) / vec2(16.0, 9.0);
}
float atlasLevel(vec2 corner) {
  vec2 dx = dFdx(corner) * 128.0, dy = dFdy(corner) * 128.0;
  return clamp(0.5 * log2(max(max(dot(dx, dx), dot(dy, dy)), 1e-6)), 0.0, 5.0);
}
float dither() { return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); }`

export const SHADE = /* glsl */ `
vec3 shade(vec3 color, vec3 normal, float open, vec3 view, vec3 sun, float leaf, float dist) {
  vec3 albedo = pow(color, vec3(2.2)) * vec3(1.08, 0.98, 0.78);
  albedo = mix(albedo, vec3(dot(albedo, vec3(0.2126, 0.7152, 0.0722))), 0.30);
  float day = smoothstep(-0.10, 0.25, sun.z);
  vec3 sunColor = mix(vec3(1.0, 0.46, 0.20), vec3(1.0, 0.94, 0.82), smoothstep(0.0, 0.40, sun.z)) * day;
  float facing = dot(normal, sun);
  float wrap = clamp((facing + 0.25) / 1.25, 0.0, 1.0);
  // 树冠内部照不到直射光，只剩天光。
  float direct = wrap * wrap * smoothstep(0.08, 0.62, open);
  float through = leaf * (0.18 * clamp(-facing, 0.0, 1.0) + 0.85 * pow(clamp(dot(-view, sun), 0.0, 1.0), 5.0)) * smoothstep(0.10, 0.5, open);
  vec3 sky = mix(vec3(0.17, 0.18, 0.10), vec3(0.42, 0.55, 0.70), normal.z * 0.5 + 0.5) * mix(0.03, 1.0, day);
  vec3 lit = albedo * (sunColor * direct * 2.15 + sky * open * 0.80) + albedo * vec3(1.35, 1.25, 0.42) * sunColor * through * 1.15;
  lit = mix(lit, vec3(0.36, 0.48, 0.62) * mix(0.03, 1.0, day), 1.0 - exp(-dist / 60000.0));
  return pow(lit / (1.0 + lit * 0.22), vec3(1.0 / 2.2));
}`
