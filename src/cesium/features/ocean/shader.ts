import { TILES, TURNS } from './WaveField'

const float = (value: number) => value.toFixed(6)
/** 贴图朝向到东北方向的旋转矩阵。 */
const turn = (angle: number) => `mat2(${float(Math.cos(angle))}, ${float(Math.sin(angle))}, ${float(-Math.sin(angle))}, ${float(Math.cos(angle))})`

export const WATER = /* glsl */ `
uniform sampler2D swell;
uniform sampler2D chop;
uniform sampler2D ripple;
uniform vec4 cameraTileA;
uniform vec4 cameraTileB;
uniform vec3 east;
uniform vec3 north;
uniform vec2 scroll;
uniform float tide;
uniform float windSpeed;
uniform float foamAmount;
uniform float opacity;
uniform vec4 deepColor;
uniform vec4 scatterColor;

const mat2 TURN_A = ${turn(TURNS[0])};
const mat2 TURN_B = ${turn(TURNS[1])};
const mat2 TURN_C = ${turn(TURNS[2])};
// 整数矩阵既旋转又缩小，贴图仍能无缝平铺，镜头移动时波纹不会跳。
const mat2 FINER = mat2(3.0, 1.0, -1.0, 3.0);
const mat2 FINEST = mat2(5.0, -4.0, 4.0, 5.0);
const float FINER_SIZE = 3.1623;
const float FINEST_SIZE = 6.4031;

vec3 skyColor(float elevation, float sunElevation, float towardSun) {
  float day = smoothstep(-0.12, 0.25, sunElevation);
  float low = 1.0 - smoothstep(0.0, 0.35, sunElevation);
  vec3 zenith = vec3(0.13, 0.29, 0.58);
  vec3 horizon = mix(vec3(0.62, 0.76, 0.88), vec3(0.95, 0.66, 0.42), low * (0.35 + 0.65 * towardSun));
  return mix(horizon, zenith, pow(clamp(elevation, 0.0, 1.0), 0.42)) * mix(0.02, 1.0, day);
}

czm_material czm_getMaterial(czm_materialInput materialInput) {
  czm_material material = czm_getDefaultMaterial(materialInput);
  float mask = materialInput.waterMask;
  vec3 toEye = czm_inverseViewRotation * materialInput.positionToEyeEC;
  vec2 offset = -vec2(dot(toEye, east), dot(toEye, north));
  float dist = length(toEye);

  vec2 world = cameraTileB.zw + offset;
  float footprint = max(length(dFdx(offset)), length(dFdy(offset)));
  // 宽波的两层采样互相错开，同时用作风浪坐标的缓慢扭曲，打散远景平铺周期。
  vec2 broadA = texture(swell, world / 2711.0).xy;
  vec2 broadB = texture(swell, world.yx / 9170.0 + 0.4).yx;
  vec2 broad = broadA + broadB;
  vec2 warp = (broadA + broadB * 1.6) * smoothstep(70.0, 800.0, dist);
  vec4 a = texture(swell, (cameraTileA.xy + (offset + warp * 95.0) * TURN_A) / ${TILES[0].toFixed(1)});
  vec4 b = texture(chop, (cameraTileA.zw + (offset - warp * 19.0) * TURN_B) / ${TILES[1].toFixed(1)});
  vec2 uvC = (cameraTileB.xy + offset * TURN_C) / ${TILES[2].toFixed(1)};
  vec2 fineDx = FINEST * dFdx(uvC), fineDy = FINEST * dFdy(uvC);
  vec4 c = texture(ripple, uvC);
  vec4 e = texture(ripple, FINER * uvC - FINER * scroll * 0.42);
  float gust = texture(chop, world / 5200.0 + broadB * 0.28).x + texture(swell, world / 26000.0).x;
  gust += texture(chop, world.yx / 1730.0 + broadA * 0.19 + 0.3).y * 0.7;
  gust = clamp(1.0 + gust * 4.0, 0.40, 1.8);
  if (mask <= 0.20) { material.alpha = 0.0; return material; }

  // 斜视时一个像素沿视线覆盖数米，先淡出解析不了的波段，再把能量转入粗糙度。
  float near = 1.0 - smoothstep(0.035, 0.21, max(footprint, dist / 850.0));
  vec2 fineUV = FINEST * uvC - FINEST * scroll * 0.29 + vec2(-scroll.y, scroll.x) * 0.3 + 0.21;
  vec2 fine = near > 0.0 ? TURN_C * (textureGrad(ripple, fineUV, fineDx, fineDy).xy * FINEST) / FINEST_SIZE * near : vec2(0.0);
  float span = max(footprint, dist / 1100.0);
  float visibleA = 1.0 - smoothstep(3.5, 19.0, span);
  float visibleB = 1.0 - smoothstep(0.4, 2.0, span);
  float visibleC = 1.0 - smoothstep(0.12, 0.75, span);
  vec2 slopeA = TURN_A * a.xy * visibleA;
  vec2 slopeB = TURN_B * b.xy * visibleB;
  vec2 slopeC = TURN_C * c.xy * visibleC;
  vec2 slopeE = TURN_C * (e.xy * FINER) / FINER_SIZE * (1.0 - smoothstep(0.05, 0.29, span)) * 0.7;

  vec3 view = toEye / dist;
  vec3 up = normalize((czm_viewerPositionWC - toEye) * vec3(1.0, 1.0, 1.0067395));
  vec2 slope = slopeA + slopeB + (slopeC + slopeE + fine * 0.6) * gust + broad * 0.45 * smoothstep(400.0, 4000.0, dist);
  // 贴图缩小后被平均掉的坡度不能丢，转成粗糙度，远处因此仍有正确的反光带，也不会出现摩尔纹。
  float far = smoothstep(1.5, 8.0, span);
  float variance = max(a.z - dot(slopeA, slopeA), 0.0) + max(b.z - dot(slopeB, slopeB), 0.0) + (max(c.z - dot(slopeC, slopeC), 0.0) + max(e.z * 0.5 - dot(slopeE, slopeE), 0.0)) * gust;
  float energy = (0.003 + 0.00512 * windSpeed) / 3.0;
  variance = mix(variance, energy * (1.65 + gust * 1.5), far);
  // 远处的光带边缘由阵风打散。
  variance = max(variance * mix(1.0, 0.75 + 0.55 * gust, smoothstep(500.0, 6000.0, dist)), 0.0012);
  vec3 normal = normalize(up - east * slope.x - north * slope.y);
  float facing = max(dot(normal, view), 0.0);
  normal = normalize(normal + view * max(0.04 - dot(normal, view), 0.0));

  float sigma = sqrt(variance);
  float fresnel = 0.02 + 0.98 * pow(1.0 - facing, 5.0 * exp(-2.69 * sigma)) / (1.0 + 22.7 * pow(sigma, 1.5));
  vec3 sun = czm_sunDirectionWC;
  float sunElevation = dot(up, sun);
  float day = smoothstep(-0.08, 0.22, sunElevation);

  vec3 mirrored = reflect(-view, normal);
  float elevation = abs(dot(mirrored, up)) + sigma * 0.35;
  vec3 flatSun = normalize(sun - up * sunElevation + 1e-4);
  vec3 sky = skyColor(elevation, sunElevation, pow(max(dot(normalize(mirrored - up * dot(mirrored, up) + 1e-4), flatSun), 0.0), 3.0));

  // 逆光看波峰时，光从薄薄的浪尖透过来。
  float crest = clamp(length(slopeA + slopeB) * 2.2 + length(slopeC) * 0.5, 0.0, 1.0);
  float ripples = sqrt((0.003 + 0.00512 * windSpeed) / 6.0);
  float grain = clamp(0.5 + (c.y + e.x * 0.9 + fine.y * 0.8) * visibleC / (ripples * 4.0), 0.0, 1.0);
  // 细波淡出后用大尺度阵风扰动岸线，避免远处重新露出掩膜的台阶。
  float coastGrain = mix(clamp(gust - 0.5, 0.0, 1.0), grain, visibleC);
  float m = mask + (coastGrain - 0.5) * 0.06 * (1.0 - smoothstep(0.85, 1.0, mask));
  float water = smoothstep(0.35, 0.75, m);
  float shallow = 1.0 - smoothstep(0.35, 0.92, m);
  float through = pow(max(dot(-view, sun), 0.0), 3.0) * crest;
  vec3 body = deepColor.rgb * (0.45 + 0.55 * max(sunElevation, 0.0)) + scatterColor.rgb * (0.10 + 0.22 * crest * max(sunElevation, 0.0) + 0.55 * through);

  // 迎着视线的浪面看得进水里，颜色偏绿；背面偏深蓝。
  body *= 0.78 + 0.55 * clamp(facing, 0.0, 1.0) * crest + 0.22 * (gust - 1.0);
  body = mix(body, scatterColor.rgb * (0.35 + 0.75 * max(sunElevation, 0.0)), shallow * 0.35);

  vec3 halfway = normalize(view + sun);
  float cosHalf = max(dot(normal, halfway), 0.05);
  float tanSquared = (1.0 - cosHalf * cosHalf) / (cosHalf * cosHalf);
  float facets = exp(-tanSquared / (variance * 2.0)) / (czm_twoPi * variance * pow(cosHalf, 4.0));
  float glintFresnel = 0.02 + 0.98 * pow(1.0 - max(dot(view, halfway), 0.0), 5.0);
  float glint = glintFresnel * facets / (4.0 * max(facing, 0.12)) * smoothstep(-0.02, 0.06, sunElevation);
  vec3 sunColor = mix(vec3(1.0, 0.55, 0.26), vec3(1.0, 0.93, 0.80), smoothstep(0.0, 0.62, sunElevation));

  // 三个颜色分开压缩：光带边缘是金色，只有最亮的碎光接近白色。
  vec3 spark = 1.0 - exp(-sunColor * sqrt(sunColor) * pow(glint, 0.74) * mix(0.80, 1.5, smoothstep(800.0, 6000.0, dist)));
  vec3 color = mix(body * day, sky, clamp(fresnel, 0.0, 1.0)) + spark;
  // 泡沫的网眼：两层细波叠出的脊线，近看是一丝一丝的，不是一块白斑。
  float web = 1.0 - smoothstep(0.0, ripples * 0.8, abs(c.x + e.y * 0.9 + fine.x * 0.8));
  // 远处细波被平均掉，网眼会糊成一整片，这时改用平均覆盖率。
  float blurred = clamp((c.z - dot(c.xy, c.xy)) / (ripples * ripples * 1.4), 0.0, 1.0);
  web = mix(0.28, web, visibleC * (1.0 - blurred));
  // 用细波噪声当门槛，浪花边缘是碎的，不是一团失焦的白斑。
  // 细波小到分不清时取平均值，否则贴图缩小后的残余会被门槛放大成织纹。
  float clump = smoothstep(0.35, 0.75, grain);
  float breaking = clamp(b.w * (0.75 + 0.5 * a.w) + a.w * 0.12, 0.0, 1.0);
  vec2 threshold = mix(vec2(0.45, 0.71), vec2(0.26, 0.46), smoothstep(8.0, 18.0, windSpeed));
  float whitecap = smoothstep(threshold.x, threshold.y, breaking - (grain - 0.5) * 0.50) * mix(0.55, 1.0, clump);
  float residue = smoothstep(grain * 0.5 + 0.12, grain * 0.5 + 0.55, breaking) * web * 0.5;
  // 破浪背面留下一道随细波游动的泡沫带，远处只保留平均覆盖率。
  float trail = smoothstep(0.07, 0.36, b.w + a.w * 0.18) * (1.0 - smoothstep(0.42, 0.72, b.w));
  float ribbon = trail * (0.15 + web * 0.55) * (0.4 + 0.6 * clump);
  float foam = max(whitecap, max(residue, ribbon));
  // 大风时泡沫顺风拉成淡色条纹。
  foam = max(foam, smoothstep(9.0, 20.0, windSpeed) * smoothstep(0.0, 0.7, gust - 1.0 + c.x) * web * 0.32);
  foam = mix(foam, smoothstep(5.0, 20.0, windSpeed) * 0.075 * gust, 1.0 - visibleB);
  foam *= foamAmount * mix(1.0, 0.55, smoothstep(2000.0, 20000.0, dist));
  // 拍岸的白浪：贴着岸线的一窄条，随浪起伏进退。
  float surge = (slopeA.x + slopeB.x + slopeB.y) * 1.3 + (gust - 1.0) * 0.12;
  float front = m + surge * 0.30 + 0.075 * tide;
  float surf = smoothstep(0.35, 0.48, front) * (1.0 - smoothstep(0.54, 0.76, front));
  surf += (1.0 - smoothstep(0.02, 0.15, abs(front - 0.68))) * web * 0.40;
  // 岸浪只留在岸线附近，近海不出现孤立的泡沫团。
  surf *= smoothstep(0.20, 0.30, mask) * (1.0 - smoothstep(0.80, 0.90, mask));
  foam = clamp(max(foam, surf * mix(0.45, 1.0, clump) * min(foamAmount, 1.0) * 0.6), 0.0, 1.0);
  color = mix(color, vec3(0.86, 0.90, 0.92) * mix(0.05, 0.95, day), foam);

  // 贴近海平线的海面融进天边的亮带，不留硬边。高空看时海平线很远，不需要。
  float grazing = exp(-max(dot(up, view), 0.0) * 32.0);
  float haze = smoothstep(8000.0, 40000.0, dist) * (1.0 - smoothstep(0.08, 0.35, dot(up, view)));
  float horizon = max(grazing * smoothstep(250.0, 2500.0, dist), haze) * (1.0 - smoothstep(8.0e4, 4.0e5, dist));
  color = mix(color, 1.12 * skyColor(0.0, sunElevation, pow(max(dot(normalize(-view + up * dot(view, up)), flatSun), 0.0), 3.0)), horizon);

  // 地球光照会在材质之后再乘一次，这里先除掉，否则反光发灰。
  float lambert = max(dot(materialInput.normalEC, czm_lightDirectionEC), 0.0);
#ifdef ENABLE_VERTEX_LIGHTING
  color /= clamp(lambert * 0.9 + 0.3, 0.0, 1.0);
#elif defined(ENABLE_DAYNIGHT_SHADING)
  color /= clamp(lambert * 5.0 + 0.3, 0.0, 1.0);
#endif
  material.diffuse = color;
  material.alpha = water * mix(opacity * mix(1.0, 0.62, shallow) * mix(1.0, 0.8, smoothstep(2.0e5, 3.0e6, dist)), 1.0, clamp(fresnel + glint + foam, 0.0, 1.0));
  return material;
}`
