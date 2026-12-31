import { ATLAS, CELL, INSTANCE, SHADE } from './shaderParts'

export const TREE_VERTEX = /* glsl */ `
in vec3 position;
in vec4 normal;
in vec2 st;
in vec4 color;
${INSTANCE}
out vec3 v_local;
out vec4 v_normal;
out vec2 v_st;
out vec4 v_color;
out vec3 v_tint;
flat out vec3 v_sun;
flat out vec2 v_near;
void main() {
  // 模型是 Y 轴朝上，转成 Z 轴朝上。
  vec3 p = turn(vec3(position.x, -position.z, position.y), a_look.x) * a_place.w;
  float lift = p.z;
  p.xy += sway(a_place.xyz, lift);
  p += color.a * 0.05 * u_wind * sin(u_time * 5.0 + p.yzx * 2.1 + a_look.x);
  v_local = a_place.xyz + p;
  // 密林里越靠近地面越暗。
  float height = u_species[int(a_look.y + 0.5)].x * a_place.w;
  v_normal = vec4(turn(vec3(normal.x, -normal.z, normal.y), a_look.x), normal.w * mix(1.0, smoothstep(-0.25, 0.75, lift / height), a_tint.a));
  v_st = st;
  v_color = color;
  v_tint = a_tint.rgb * 2.0;
  v_sun = sunLocal();
  v_near = nearness(a_place.xyz, cameraLocal());
  gl_Position = czm_modelViewProjection * vec4(v_local, 1.0);
}`

export const TREE_FRAGMENT = /* glsl */ `
uniform sampler2D u_leaves;
uniform sampler2D u_bark;
uniform bool u_simple;
in vec3 v_local;
in vec4 v_normal;
in vec2 v_st;
in vec4 v_color;
in vec3 v_tint;
flat in vec3 v_sun;
flat in vec2 v_near;
${ATLAS}
${SHADE}
void main() {
  float d = dither();
  if (u_simple ? d < v_near.x || d >= v_near.y : d >= v_near.x) discard;
  bool leaf = v_color.a > 0.5;
  vec2 dx = dFdx(v_st) * 1024.0, dy = dFdy(v_st) * 1024.0;
  float level = max(0.5 * log2(max(max(dot(dx, dx), dot(dy, dy)), 1e-6)), 0.0);
  vec4 leafTexel = texture(u_leaves, v_st, -1.0);
  vec3 barkTexel = texture(u_bark, v_st).rgb;
  // 缩小后镂空处会变透明，按层级放宽，树冠才不会变稀。
  if (leaf && leafTexel.a * (1.0 + max(level - 1.0, 0.0) * 0.16) < 0.42) discard;
  vec3 color = leaf ? leafTexel.rgb / max(leafTexel.a, 0.01) * v_color.rgb * v_tint : barkTexel * 0.8;
  vec3 toEye = (czm_inverseModelView * vec4(0.0, 0.0, 0.0, 1.0)).xyz - v_local;
  float dist = length(toEye);
  out_FragColor = vec4(shade(color, normalize(v_normal.xyz), v_normal.w, toEye / dist, v_sun, float(leaf), dist), 1.0);
}`

export const IMPOSTOR_VERTEX = /* glsl */ `
in vec2 corner;
${INSTANCE}
${CELL}
out vec2 v_corner;
out vec4 v_tint;
flat out vec3 v_right;
flat out vec3 v_up;
flat out vec3 v_view;
flat out vec4 v_sun;
flat out vec4 v_cell;
void main() {
  vec4 species = u_species[int(a_look.y + 0.5)];
  vec3 eye = cameraLocal();
  vec3 center = a_place.xyz + vec3(0.0, 0.0, species.x * 0.5 * a_place.w);
  float near = nearness(a_place.xyz, eye).y;
  v_view = normalize(eye - center);
  v_right = normalize(vec3(-v_view.y, v_view.x, 0.0) + vec3(1e-5, 0.0, 0.0));
  v_up = cross(v_view, v_right);
  vec3 p = center + (v_right * corner.x + v_up * corner.y) * (near >= 1.0 ? 0.0 : species.y * a_place.w);
  p.xy += sway(a_place.xyz, max(p.z - a_place.z, 0.0));
  v_cell = vec4(cellFor(v_view, a_look.x, a_look.y), near);
  v_corner = corner;
  v_tint = vec4(a_tint.rgb * 2.0, a_tint.a);
  v_sun = vec4(sunLocal(), length(eye - center));
  gl_Position = czm_modelViewProjection * vec4(p, 1.0);
}`

export const IMPOSTOR_FRAGMENT = /* glsl */ `
uniform sampler2D u_impostors;
uniform sampler2D u_normals;
in vec2 v_corner;
in vec4 v_tint;
flat in vec3 v_right;
flat in vec3 v_up;
flat in vec3 v_view;
flat in vec4 v_sun;
flat in vec4 v_cell;
${ATLAS}
${SHADE}
void main() {
  float d = dither();
  if (d < v_cell.w) discard;
  float level = atlasLevel(v_corner);
  float a0 = floor(v_cell.y), blend = smoothstep(0.35, 0.65, v_cell.y - a0);
  float row = min(floor(v_cell.z + 0.5), 2.0);
  vec2 from = atlas(v_corner, v_cell.xyz, a0, row), to = atlas(v_corner, v_cell.xyz, a0 + 1.0, row);
  vec4 texel = mix(textureLod(u_impostors, from, level), textureLod(u_impostors, to, level), blend);
  if (texel.a * (1.0 + level * 0.22) < 0.42) discard;
  vec4 packed_ = mix(textureLod(u_normals, from, level), textureLod(u_normals, to, level), blend);
  packed_.xyz /= max(packed_.a, 0.01);
  vec2 n = packed_.xy * 2.0 - 1.0;
  vec3 normal = normalize(v_right * n.x + v_up * n.y + v_view * sqrt(max(1.0 - dot(n, n), 0.04)));
  float open = packed_.z * mix(1.0, smoothstep(-1.25, 0.5, v_corner.y), v_tint.a);
  out_FragColor = vec4(shade(texel.rgb / texel.a * v_tint.rgb, normal, open, v_view, v_sun.xyz, 1.0, v_sun.w), 1.0);
}`

/** 把正对太阳的树形贴图沿光线投到坡面上，影子就有树的轮廓。 */
export const SHADOW_VERTEX = /* glsl */ `
in vec2 corner;
${INSTANCE}
${CELL}
out vec2 v_corner;
flat out vec3 v_cell;
flat out float v_strength;
void main() {
  vec4 species = u_species[int(a_look.y + 0.5)];
  vec3 eye = cameraLocal(), n = normalize(a_ground.xyz), sun = sunLocal();
  v_strength = 0.50 * smoothstep(0.02, 0.25, dot(sun, n)) * smoothstep(0.0, 0.2, sun.z);
  // 太阳很低时影子会无限长，限制在约五倍树高。
  sun = normalize(vec3(sun.xy, max(sun.z, 0.2)));
  vec3 right = normalize(vec3(-sun.y, sun.x, 0.0) + vec3(1e-5, 0.0, 0.0)), up = cross(sun, right);
  float size = species.y * a_place.w;
  vec3 q = vec3(0.0, 0.0, species.x * 0.5 * a_place.w) + (right * corner.x + up * corner.y) * size;
  q.xy += sway(a_place.xyz, max(q.z, 0.0));
  vec3 p = a_place.xyz + q - sun * (dot(q, n) / max(dot(sun, n), 0.15)) + n * 0.25;
  p = mix(p, eye, 0.003);
  v_corner = corner;
  v_cell = cellFor(sun, a_look.x, a_look.y);
  gl_Position = czm_modelViewProjection * vec4(p, 1.0);
}`

export const SHADOW_FRAGMENT = /* glsl */ `
uniform sampler2D u_impostors;
in vec2 v_corner;
flat in vec3 v_cell;
flat in float v_strength;
${ATLAS}
void main() {
  float level = max(atlasLevel(v_corner), 1.5);
  float alpha = textureLod(u_impostors, atlas(v_corner, v_cell, floor(v_cell.y + 0.5), min(floor(v_cell.z + 0.5), 2.0)), level).a * v_strength;
  if (alpha < 0.01) discard;
  out_FragColor = vec4(0.015, 0.03, 0.035, alpha);
}`
