export const STEP = /* glsl */ `
uniform sampler2D u_state;
uniform vec2 u_source;
uniform float u_rate;
uniform float u_spread;
uniform int u_init;

// 每条边最多流出当前水深的四分之一，相邻格使用同一通量的相反数。
float flux(vec2 a, vec2 b) {
  float head = (a.x + a.y) - (b.x + b.y);
  return clamp(0.2 * head, -0.24 * b.y, 0.24 * a.y);
}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  ivec2 size = textureSize(u_state, 0);
  vec2 cell = texelFetch(u_state, p, 0).rg;
  vec2 d = gl_FragCoord.xy / vec2(size) - u_source;
  float basin = exp(-dot(d,d) * 115.0);
  float volume = cell.y;
  vec2 flow = vec2(0.0);
  const ivec2 dirs[4] = ivec2[](ivec2(1,0), ivec2(-1,0), ivec2(0,1), ivec2(0,-1));
  for (int i = 0; i < 4; ++i) {
    ivec2 q = clamp(p + dirs[i], ivec2(0), size - 1);
    float amount = flux(cell, texelFetch(u_state, q, 0).rg) * u_spread;
    volume -= amount;
    flow += vec2(dirs[i]) * amount;
  }
  volume += u_rate * basin * basin * 0.12;
  if (u_init != 0) volume = u_init == 1 ? basin * 18.0 : 0.0;
  out_FragColor = vec4(cell.x, max(0.0, volume), flow);
}`

export const WATER = /* glsl */ `
uniform sampler2D colorTexture;
uniform sampler2D depthTexture;
uniform sampler2D u_water;
uniform mat4 u_eyeToLocal;
uniform float u_size;
uniform float u_opacity;
uniform float u_time;
in vec2 v_textureCoordinates;
void main() {
  out_FragColor = texture(colorTexture, v_textureCoordinates);
  float depth = czm_unpackDepth(texture(depthTexture, v_textureCoordinates));
  if (depth <= 0.0 || depth >= 1.0) return;
  vec4 eye = czm_windowToEyeCoordinates(gl_FragCoord.xy, depth);
  vec2 uv = (u_eyeToLocal * vec4(eye.xyz / eye.w, 1.0)).xy / u_size + 0.5;
  if (any(lessThan(uv, vec2(0.0))) || any(greaterThanEqual(uv, vec2(1.0)))) return;
  ivec2 size = textureSize(u_water, 0);
  vec2 pixel = uv * vec2(size) - 0.5;
  ivec2 a = clamp(ivec2(floor(pixel)), ivec2(0), size - 1);
  ivec2 b = min(a + 1, size - 1);
  vec2 f = fract(pixel);
  vec3 water = mix(mix(texelFetch(u_water,a,0),texelFetch(u_water,ivec2(b.x,a.y),0),f.x),
      mix(texelFetch(u_water,ivec2(a.x,b.y),0),texelFetch(u_water,b,0),f.x),f.y).gba;
  float h = water.x;
  vec3 color = mix(vec3(0.06,0.89,0.94),vec3(0.015,0.21,0.79),smoothstep(0.0, 6.0, h));
  float speed = length(water.yz);
  float crest = sin(dot(pixel, normalize(water.yz + 1e-6)) * 2.8 - u_time * 5.0);
  color += vec3(0.3) * smoothstep(0.55, 1.0, crest) * smoothstep(0.04, 1.2, speed);
  out_FragColor.rgb = mix(out_FragColor.rgb, color, u_opacity * smoothstep(0.02, 0.35, h));
}`
