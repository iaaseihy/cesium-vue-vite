/** 近处按 4 像素宽的方框滤波，正好抵消 4×4 抖动；远处没有抖动，只做双线性放大以保持清晰。深度相差大的样本不参与，避免云从山脊边缘渗出。 */
export const COMPOSITE = /* glsl */ `
uniform sampler2D colorTexture;
uniform sampler2D depthTexture;
uniform sampler2D u_clouds;
uniform float u_distant;
in vec2 v_textureCoordinates;

// 比这更远的地面和天空视为同一深度，滤波能跨过地平线，不会留下一道碎线。
const float FARTHEST = 8.0e4;

float viewDistance(vec2 uv) {
  float depth = czm_unpackDepth(texture(depthTexture, uv));
  if (depth <= 0.0 || depth >= 1.0) return FARTHEST;
  vec4 eye = czm_windowToEyeCoordinates(uv * czm_viewport.zw, depth);
  return min(-eye.z / eye.w, FARTHEST);
}

void main() {
  vec4 scene = texture(colorTexture, v_textureCoordinates);
  vec2 size = vec2(textureSize(u_clouds, 0));
  vec2 pixel = v_textureCoordinates * size - 0.5;
  if (u_distant >= 1.0) {
    vec2 uv = (floor(pixel) + 0.5) / size;
    vec2 f = fract(pixel);
    vec2 stepUV = 1.0 / size;
    vec4 a = mix(texture(u_clouds, uv), texture(u_clouds, uv + vec2(stepUV.x, 0.0)), f.x);
    vec4 b = mix(texture(u_clouds, uv + vec2(0.0, stepUV.y)), texture(u_clouds, uv + stepUV), f.x);
    vec4 cloud = mix(a, b, f.y);
    out_FragColor = vec4(scene.rgb * cloud.a + cloud.rgb, scene.a);
    return;
  }
  vec2 corner = floor(pixel + 0.5) - 2.0;
  float here = viewDistance(v_textureCoordinates);
  vec4 sum = vec4(0.0);
  float total = 0.0;
  for (int y = 0; y < 5; y++) for (int x = 0; x < 5; x++) {
    vec2 at = corner + vec2(float(x), float(y));
    vec2 uv = (at + 0.5) / size;
    vec2 w = clamp(mix(2.5, 1.0, u_distant) - abs(at - pixel), 0.0, 1.0);
    float weight = w.x * w.y / (1.0 + 40.0 * abs(viewDistance(uv) - here) / here);
    sum += texture(u_clouds, uv) * weight;
    total += weight;
  }
  sum /= max(total, 1e-5);
  out_FragColor = vec4(scene.rgb * sum.a + sum.rgb, scene.a);
}`
