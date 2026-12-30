/** 云的明暗：太阳直射、厚云透下来的散射光、天空光和地面反光。 */
export const LIGHTING = /* glsl */ `
// 朝太阳只走几公里，远小于一根云柱的宽度，云柱高度沿用起点的值。
float opticalDepthToSun(vec3 p, vec3 sun, float cover, float column, float footprint) {
  float total = 0.0, travelled = 0.0;
  float stepSize = u_thickness * 0.022;
  for (int i = 0; i < 6; i++) {
    vec3 q = p + sun * (travelled + stepSize * 0.5);
    float size = max(footprint, stepSize * 0.5);
    total += densityAt(q, cover, column, size, i < 2) * stepSize;
    travelled += stepSize;
    stepSize *= 1.75;
  }
  return total * EXTINCTION;
}

// 远处一步跨过整层云，算不出自遮挡，用朝太阳方向的云量差补出明暗起伏。
float relief(vec3 p, vec3 sun, float cover, float footprint) {
  vec3 up = normalize(p);
  vec3 along = sun - up * dot(sun, up);
  vec3 dir = normalize(along + 1e-4);
  float reach = max(footprint * 1.4, 9000.0);
  float slope = (cover - coverAt(p + dir * reach, footprint)) * 1.7 + (cover - coverAt(p + dir * reach * 3.0, footprint * 2.0)) * 0.8;
  return 1.0 + clamp(slope, -0.62, 0.30) * smoothstep(0.05, 0.5, length(along));
}

float henyey(float c, float g) { return (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * c, 1.5); }

// 多次散射近似：每一阶衰减更慢、方向性更弱，厚云内部因此不会发黑。
float scatter(float tau, float c) {
  float sum = 0.0, energy = 1.0, attenuation = 1.0, g = 1.0;
  for (int i = 0; i < 4; i++) {
    float phase = mix(henyey(c, -0.25 * g), henyey(c, 0.78 * g), 0.55);
    sum += energy * min(phase, 5.0) * exp(-tau * attenuation);
    energy *= 0.52;
    attenuation *= 0.28;
    g *= 0.45;
  }
  return sum;
}

vec3 sunColorAt(float elevation, float footprint) {
  vec3 low = mix(vec3(1.25, 0.56, 0.24), vec3(0.85, 0.60, 0.44), smoothstep(300.0, 6000.0, footprint));
  return mix(low, vec3(1.0, 0.97, 0.93), smoothstep(-0.05, 0.26, elevation)) * smoothstep(-0.10, 0.12, elevation);
}

vec3 radianceAt(vec3 p, vec3 sun, float cosSun, float cover, float column, float footprint) {
  float elevation = dot(normalize(p), sun);
  float day = smoothstep(-0.10, 0.12, elevation);
  float top = topOf(cover, column);
  float y = clamp(heightFraction(p) / top, 0.0, 1.0);
  vec3 sunColor = sunColorAt(elevation, footprint);
  // 头顶的云越厚，透下来的光越少：矮云的底发亮，高云的底发暗。
  float above = (1.0 - y) * top * u_thickness * EXTINCTION * u_density * mix(0.35, 1.0, smoothstep(0.3, 0.75, column * 0.6 + cover * 0.4));
  float through = 1.0 / (1.0 + 0.085 * above);
  vec3 sky = vec3(0.40, 0.53, 0.74) * mix(0.03, 1.0, day) * through * 0.62;
  vec3 diffuse = sunColor * max(elevation, 0.0) * through * 0.34;
  vec3 bounce = vec3(0.17, 0.155, 0.125) * day * (1.0 - y) * (1.0 - y) * (1.0 - 0.55 * cover);
  vec3 direct = sunColor * scatter(opticalDepthToSun(p, sun, cover, column, footprint), cosSun) * 0.86;
  float shade = footprint > 300.0 ? mix(1.0, relief(p, sun, cover, footprint), smoothstep(300.0, 3000.0, footprint)) : 1.0;
  // 太空里看，薄云发灰、厚云才亮白。
  shade *= mix(1.0, mix(0.50, 1.04, smoothstep(0.25, 1.0, cover)), smoothstep(2000.0, 9000.0, footprint));
  return (direct + diffuse + sky) * shade + bounce;
}`
