import { DENSITY } from './density'
import { LIGHTING } from './lighting'

/** 半分辨率光线步进。rgb 为预乘后的云光，a 为场景颜色要乘的系数（云的透过率乘以地面云影）。 */
export const MARCH = /* glsl */ `
uniform sampler2D colorTexture;
uniform sampler2D depthTexture;
uniform vec3 u_invRadiiCirrus;
uniform vec3 u_shellC;
uniform float u_steps;
uniform float u_pixelAngle;
uniform float u_cameraHeight;
uniform float u_distant;
in vec2 v_textureCoordinates;
${DENSITY}
${LIGHTING}

float bayer4(vec2 pixel) {
  ivec2 p = ivec2(pixel) & 3;
  int a = p.x ^ p.y;
  int v = ((a & 1) << 3) | ((p.y & 1) << 2) | ((a & 2)) | ((p.y & 2) >> 1);
  return (float(v) + 0.5) / 16.0;
}

float groundShadow(vec3 ground, vec3 sun, float distance_, float jitter) {
  float elevation = dot(normalize(ground), sun);
  float c = dot(ground * u_invRadiiBase, ground * u_invRadiiBase) - 1.0;
  vec2 lit;
  if (elevation <= 0.02 || c >= 0.0 || !hitShell(ground, sun, u_invRadiiBase, c, lit)) return 1.0;
  float slant = u_thickness / max(elevation, 0.2);
  float footprint = max(distance_ * u_pixelAngle, 150.0);
  float tau = 0.0;
  for (int i = 0; i < 4; i++) {
    vec3 q = ground + sun * (lit.y + slant * (float(i) + 0.25 + jitter * 0.5) * 0.25);
    tau += densityAt(q, coverAt(q, footprint), columnAt(q, footprint), footprint, false) * slant * 0.25;
  }
  return mix(1.0, 0.42 + 0.58 * exp(-tau * EXTINCTION * 0.6), smoothstep(0.02, 0.2, elevation));
}

// 主云层上方的一层薄卷云，拉成丝状。看不清丝缕的高度就淡出，太空里只看真实云图。
vec4 cirrus(vec3 ro, vec3 rd, float sceneT, vec3 sun, float cosSun) {
  vec2 hit;
  if (!hitShell(ro, rd, u_invRadiiCirrus, u_shellC.z, hit)) return vec4(0.0, 0.0, 0.0, 1.0);
  float t = hit.x > 0.0 ? hit.x : hit.y;
  if (t <= 0.0 || t > sceneT) return vec4(0.0, 0.0, 0.0, 1.0);
  vec3 p = ro + rd * t;
  float slant = max(abs(dot(normalize(p), rd)), 0.03);
  float footprint = t * u_pixelAngle / slant;
  float visible = (1.0 - smoothstep(1500.0, 9000.0, footprint)) * smoothstep(0.03, 0.12, slant);
  if (visible <= 0.0) return vec4(0.0, 0.0, 0.0, 1.0);
  vec3 q = drifted(p);
  vec3 streak = vec3(dot(q, vec3(0.62, 0.71, 0.33)) / 260000.0, dot(q, vec3(-0.75, 0.66, 0.0)) / 47000.0, dot(q, vec3(-0.22, -0.25, 0.94)) / 47000.0);
  float bend = textureLod(u_noise, q / 310000.0, lod(footprint, 310000.0)).r;
  float fibre = textureLod(u_noise, streak + bend * 0.22, lod(footprint, 47000.0)).r;
  float fine = textureLod(u_noise, streak * vec3(2.0, 4.3, 4.3) + bend * 0.5, lod(footprint, 11000.0)).r;
  float amount = smoothstep(0.42, 0.95, fibre * 0.62 + fine * 0.2 + bend * 0.28) * smoothstep(0.0, 0.4, u_coverage) * visible;
  float alpha = 1.0 - exp(-amount * 0.75 / max(slant, 0.25));
  float elevation = dot(normalize(p), sun);
  float forward = 0.75 + 0.35 * min(henyey(cosSun, 0.6), 2.5);
  vec3 color = min(sunColorAt(elevation, footprint) * forward * 0.8 + vec3(0.10, 0.13, 0.18) * smoothstep(-0.1, 0.12, elevation), 1.0);
  return vec4(color * alpha, 1.0 - alpha);
}

vec4 cloudLayer(vec3 ro, vec3 rd, float sceneT, vec3 sun, float cosSun, float jitter) {
  const vec4 CLEAR = vec4(0.0, 0.0, 0.0, 1.0);
  vec2 top;
  if (!hitShell(ro, rd, u_invRadiiTop, u_shellC.y, top) || top.y <= 0.0) return CLEAR;
  float tStart = max(top.x, 0.0);
  float tEnd = top.y;
  vec2 base;
  if (hitShell(ro, rd, u_invRadiiBase, u_shellC.x, base)) {
    if (u_shellC.x < 0.0) tStart = max(tStart, base.y);
    else if (base.x > 0.0) tEnd = min(tEnd, base.x);
  }
  tEnd = min(min(tEnd, sceneT), tStart + 320000.0);
  if (tEnd <= tStart) return CLEAR;

  float span = tEnd - tStart;
  // 掠射时路径很长，把采样集中在近处。
  float power = mix(1.0, 2.2, smoothstep(15000.0, 120000.0, span) * step(tStart, 60000.0));
  float transmittance = 1.0, distanceSum = 0.0, weightSum = 0.0;
  vec3 light = vec3(0.0);
  for (int i = 0; i < 160; i++) {
    if (float(i) >= u_steps || transmittance < 0.015) break;
    float a = pow(float(i) / u_steps, power), b = pow(float(i + 1) / u_steps, power);
    float dt = (b - a) * span;
    float t = tStart + mix(a, b, jitter) * span;
    vec3 p = ro + rd * t;
    // 步长只按 12% 计入：再多，斜看时云边的细节会被整个关掉。
    float footprint = max(t * u_pixelAngle, dt * 0.12);
    float cover = coverAt(p, footprint);
    if (cover <= 0.01) continue;
    float column = columnAt(p, footprint);
    float d = densityAt(p, cover, column, footprint, true);
    if (d <= 0.001) continue;
    float stepT = exp(-d * dt * EXTINCTION);
    float weight = transmittance * (1.0 - stepT);
    light += radianceAt(p, sun, cosSun, cover, column, footprint) * weight;
    distanceSum += t * weight;
    weightSum += weight;
    transmittance *= stepT;
  }
  if (weightSum <= 0.0) return CLEAR;

  // 只压缩高光，保留云的白色和暗部层次。
  vec3 color = light / weightSum;
  color = color * (1.0 + color / 6.25) / (1.0 + color * 0.72);
  light = min(color * 1.12, 1.0) * weightSum;
  float inside = exp(-max(u_cameraHeight, 0.0) / 9000.0);
  float away = distanceSum / weightSum;
  // 贴近地平线的云只剩几个采样点，用空气透视盖住抖动。
  float haze = max((1.0 - exp(-away / 130000.0)) * inside, smoothstep(90000.0, 380000.0, away) * 0.8 * (1.0 - smoothstep(20000.0, 90000.0, u_cameraHeight)));
  float dayHere = smoothstep(-0.10, 0.2, dot(normalize(ro), sun));
  return vec4(mix(light, vec3(0.66, 0.78, 0.90) * dayHere * weightSum, haze), transmittance);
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
  float cosSun = dot(rd, sun);
  float jitter = mix(bayer4(gl_FragCoord.xy), 0.5, u_distant);

  float shadow = isScene ? groundShadow(ro + rd * sceneT, sun, sceneT, jitter) : 1.0;
  vec4 low = cloudLayer(ro, rd, sceneT, sun, cosSun, jitter);
  vec4 high = cirrus(ro, rd, sceneT, sun, cosSun);
  vec3 light = u_shellC.z > 0.0 ? high.rgb + low.rgb * high.a : low.rgb + high.rgb * low.a;
  out_FragColor = vec4(light, low.a * high.a * shadow);
}`
