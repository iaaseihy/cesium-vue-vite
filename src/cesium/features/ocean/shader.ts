import { TILES } from './WaveField'

export const WATER = /* glsl */ `
uniform sampler2D swell;
uniform sampler2D chop;
uniform sampler2D ripple;
uniform vec4 cameraTileA;
uniform vec4 cameraTileB;
uniform vec3 east;
uniform vec3 north;
uniform float windSpeed;
uniform float foamAmount;
uniform float opacity;
uniform vec4 deepColor;
uniform vec4 scatterColor;

vec3 skyColor(float elevation, float sunElevation, float towardSun) {
  float day = smoothstep(-0.12, 0.25, sunElevation);
  float low = 1.0 - smoothstep(0.0, 0.35, sunElevation);
  vec3 zenith = vec3(0.13, 0.29, 0.58);
  vec3 horizon = mix(vec3(0.62, 0.76, 0.88), vec3(0.95, 0.66, 0.42), low * (0.35 + 0.65 * towardSun));
  return mix(horizon, zenith, pow(clamp(elevation, 0.0, 1.0), 0.42)) * mix(0.02, 1.0, day);
}

czm_material czm_getMaterial(czm_materialInput materialInput) {
  czm_material material = czm_getDefaultMaterial(materialInput);
  float water = smoothstep(0.35, 0.65, materialInput.waterMask);
  vec3 toEye = czm_inverseViewRotation * materialInput.positionToEyeEC;
  vec2 offset = -vec2(dot(toEye, east), dot(toEye, north));
  float dist = length(toEye);

  vec4 a = texture(swell, (cameraTileA.xy + offset) / ${TILES[0].toFixed(1)});
  vec4 b = texture(chop, (cameraTileA.zw + offset) / ${TILES[1].toFixed(1)});
  vec4 c = texture(ripple, (cameraTileB.xy + offset) / ${TILES[2].toFixed(1)});
  // 细波再缩小一次，贴近海面时才不发糊。
  vec4 e = texture(ripple, (cameraTileB.xy + offset).yx * vec2(1.0, -1.0) / 3.1);
  // 只在贴近海面时可见的毛细波，两层错开方向流动。
  float near = 1.0 - smoothstep(25.0, 140.0, dist);
  vec2 fine = near > 0.0 ? texture(ripple, (cameraTileB.xy + offset) / 1.7 + 0.21).xy + texture(ripple, (cameraTileB.xy + offset).yx / 0.9).yx * 0.7 : vec2(0.0);
  // 同一张贴图放大几十倍当作阵风，让远处海面有明暗斑块，而不是一片均匀的颜色。
  float gust = texture(chop, (cameraTileB.zw + offset) / 5200.0).x + texture(swell, (cameraTileB.zw + offset) / 26000.0).x;
  gust = clamp(1.0 + gust * 4.0, 0.45, 1.7);
  if (water <= 0.0) { material.alpha = 0.0; return material; }

  vec3 view = toEye / dist;
  vec3 up = normalize((czm_viewerPositionWC - toEye) * vec3(1.0, 1.0, 1.0067395));
  vec2 slope = a.xy + b.xy + (c.xy + vec2(-e.y, e.x) * 0.6 + fine * near * 0.55) * gust;
  // 贴图缩小后被平均掉的坡度不能丢，转成粗糙度，远处因此仍有正确的反光带，也不会出现摩尔纹。
  float variance = max(a.z - dot(a.xy, a.xy), 0.0) + max(b.z - dot(b.xy, b.xy), 0.0) + (max(c.z - dot(c.xy, c.xy), 0.0) + max(e.z - dot(e.xy, e.xy), 0.0) * 0.36) * gust;
  variance = max(variance, 0.0012);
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
  float crest = clamp(length(slope) * 1.6, 0.0, 1.0);
  float through = pow(max(dot(-view, sun), 0.0), 3.0) * crest;
  vec3 body = deepColor.rgb * (0.45 + 0.55 * max(sunElevation, 0.0)) + scatterColor.rgb * (0.10 + 0.22 * crest * max(sunElevation, 0.0) + 0.55 * through);

  vec3 halfway = normalize(view + sun);
  float cosHalf = max(dot(normal, halfway), 0.05);
  float tanSquared = (1.0 - cosHalf * cosHalf) / (cosHalf * cosHalf);
  float facets = exp(-tanSquared / (variance * 2.0)) / (czm_twoPi * variance * pow(cosHalf, 4.0));
  float glintFresnel = 0.02 + 0.98 * pow(1.0 - max(dot(view, halfway), 0.0), 5.0);
  float glint = glintFresnel * facets / (4.0 * max(facing, 0.12)) * smoothstep(-0.02, 0.06, sunElevation);
  vec3 sunColor = mix(vec3(1.0, 0.55, 0.26), vec3(1.0, 0.95, 0.86), smoothstep(0.0, 0.35, sunElevation));

  vec3 color = mix(body * day, sky, clamp(fresnel, 0.0, 1.0)) + sunColor * (1.0 - exp(-glint * 2.4));
  // 浪花要在大浪和风浪同时挤压的地方才出现，否则像均匀撒盐。
  float lace = smoothstep(-0.10, 0.16, c.x + e.y * 0.8 + b.y * 0.5);
  float foam = clamp((a.w * 0.8 + b.w * 0.6) * mix(0.18, 1.0, lace) * foamAmount, 0.0, 1.0);
  // 浪花破碎后留下顺风的淡色条纹。
  foam = max(foam, smoothstep(9.0, 20.0, windSpeed) * smoothstep(0.02, 0.22, gust - 1.0 + c.x * 0.4) * lace * 0.22 * foamAmount);
  foam *= mix(1.0, 0.6, smoothstep(2000.0, 20000.0, dist));
  color = mix(color, vec3(0.86, 0.90, 0.92) * mix(0.05, 0.95, day), foam);

  // 地球光照会在材质之后再乘一次，这里先除掉，否则反光发灰。
  float lambert = max(dot(materialInput.normalEC, czm_lightDirectionEC), 0.0);
#ifdef ENABLE_VERTEX_LIGHTING
  color /= clamp(lambert * 0.9 + 0.3, 0.0, 1.0);
#elif defined(ENABLE_DAYNIGHT_SHADING)
  color /= clamp(lambert * 5.0 + 0.3, 0.0, 1.0);
#endif
  material.diffuse = color;
  material.alpha = water * mix(opacity * mix(1.0, 0.8, smoothstep(2.0e5, 3.0e6, dist)), 1.0, clamp(fresnel + glint + foam, 0.0, 1.0));
  return material;
}`
