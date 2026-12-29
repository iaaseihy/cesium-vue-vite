import { Color, Material } from 'cesium'
import type { FeatureContext } from '@/cesium/engine/FeatureContext'

/** 沿线流动的光带。st.s 为沿线方向 0 至 1。 */
export const FLOW = /* glsl */ `
czm_material czm_getMaterial(czm_materialInput materialInput) {
  czm_material material = czm_getDefaultMaterial(materialInput);
  float head = fract(materialInput.st.s - u_time);
  float glow = pow(head, 6.0);
  material.emission = u_color.rgb * (0.7 + glow * 0.9);
  material.alpha = u_color.a * (0.4 + glow * 0.6);
  return material;
}`

/** 自下而上淡出、带上升光带的墙。st.t 为高度方向 0 至 1。 */
export const WALL = /* glsl */ `
czm_material czm_getMaterial(czm_materialInput materialInput) {
  czm_material material = czm_getDefaultMaterial(materialInput);
  float t = materialInput.st.t;
  float band = smoothstep(0.82, 1.0, fract(t * 2.0 - u_time));
  material.emission = u_color.rgb * (0.7 + band * 0.6);
  material.alpha = u_color.a * clamp(pow(1.0 - t, 1.6) + band * 0.45 * (1.0 - t), 0.0, 1.0);
  return material;
}`

/** 由中心向外扩散的多重圆环。 */
export const RIPPLE = /* glsl */ `
czm_material czm_getMaterial(czm_materialInput materialInput) {
  czm_material material = czm_getDefaultMaterial(materialInput);
  float r = length(materialInput.st - 0.5) * 2.0;
  float wave = pow(fract(r * 3.0 - u_time), 5.0);
  material.emission = u_color.rgb;
  material.alpha = r > 1.0 ? 0.0 : u_color.a * wave * (1.0 - r);
  return material;
}`

/** 旋转的雷达扇面。 */
export const RADAR = /* glsl */ `
czm_material czm_getMaterial(czm_materialInput materialInput) {
  czm_material material = czm_getDefaultMaterial(materialInput);
  vec2 p = (materialInput.st - 0.5) * 2.0;
  float r = length(p);
  float sweep = pow(fract(atan(p.y, p.x) / czm_twoPi + u_time), 4.0);
  float ring = smoothstep(0.03, 0.0, abs(fract(r * 4.0) - 0.98) * 0.25) * 0.5 + smoothstep(0.02, 0.0, abs(r - 0.985));
  material.emission = u_color.rgb;
  material.alpha = r > 1.0 ? 0.0 : u_color.a * clamp(sweep * 0.8 + ring, 0.0, 1.0);
  return material;
}`

/** 创建带 u_time、u_color 的材质并每帧推进时间。speed 每帧读取，因此可直接传入读参数对象的函数。 */
export function createAnimatedMaterial(ctx: FeatureContext, source: string, color: string, speed: () => number) {
  const material = new Material({
    translucent: true,
    fabric: { uniforms: { u_time: 0, u_color: Color.fromCssColorString(color) }, source },
  })
  const uniforms = material.uniforms as { u_time: number; u_color: Color }
  let previous = performance.now()
  ctx.listen(ctx.scene.preRender, () => {
    const now = performance.now()
    uniforms.u_time = (uniforms.u_time + ((now - previous) / 1000) * speed()) % 1000
    previous = now
  })
  return { material, setColor: (value: string) => { uniforms.u_color = Color.fromCssColorString(value) } }
}
