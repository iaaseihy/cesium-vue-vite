import {
  BoundingSphere, Cartesian3, ComponentDatatype, Geometry, GeometryAttribute, GeometryAttributes, GeometryPipeline,
  Material, PrimitiveType, type Cartographic,
} from 'cesium'

export const palettes: Record<string, number> = { fire: 0, ocean: 1, orchid: 2 }

export function columnMaterial(palette: string, opacity: number) {
  return new Material({ translucent: true, fabric: {
    uniforms: { u_palette: palettes[palette], u_opacity: opacity },
    source: /* glsl */ `
    czm_material czm_getMaterial(czm_materialInput inputData) {
      czm_material m = czm_getDefaultMaterial(inputData);
      float d = sqrt(inputData.st.s);
      float z = inputData.st.t;
      vec3 low = vec3(0.86, 0.04, 0.13), mid = vec3(1., 0.38, 0.03), high = vec3(1., 0.98, 0.38);
      if (u_palette > 1.5) {
        low = vec3(0.31, 0.07, 0.85); mid = vec3(0.94, 0.16, 0.79); high = vec3(1., 0.76, 0.91);
      } else if (u_palette > 0.5) {
        low = vec3(0.03, 0.25, 0.92); mid = vec3(0., 0.80, 0.92); high = vec3(0.53, 1., 0.47);
      }
      vec3 color = mix(mix(low, mid, smoothstep(0.1, 0.6, d)), high, smoothstep(0.55, 1., d));
      m.diffuse = color * (0.7 + 0.3 * smoothstep(0.94, 1., z));
      m.alpha = u_opacity * smoothstep(0.13, 0.52, d) * exp(-0.65 * z);
      return m;
    }`,
  } })
}

export function columns(corners: Cartographic[], width: number, values: Float32Array) {
  const xyz: number[] = [], st: number[] = [], triangles: number[] = []
  values.forEach((value, i) => {
    if (value < 0.006) return
    const k = i + Math.floor(i / width), start = xyz.length / 3
    // 四角分别用地形高程，底部略嵌入地面以覆盖不同瓦片精度间的缝隙。
    for (const z of [0, 1]) {
      for (const j of [k, k + 1, k + width + 2, k + width + 1]) {
        const { longitude, latitude, height } = corners[j]
        const p = Cartesian3.fromRadians(longitude, latitude, height + (z ? 4600 * value : -25))
        xyz.push(p.x, p.y, p.z)
        st.push(value, z)
      }
    }
    for (let side = 0; side < 4; side++) {
      const a = start + side, b = start + (side + 1) % 4
      triangles.push(a, b, b + 4, a, b + 4, a + 4)
    }
    const t = start + 4
    triangles.push(t, t + 1, t + 2, t, t + 2, t + 3)
  })
  if (!xyz.length) return
  const attributes = new GeometryAttributes()
  attributes.position = new GeometryAttribute({ componentDatatype: ComponentDatatype.DOUBLE, componentsPerAttribute: 3, values: new Float64Array(xyz) })
  attributes.st = new GeometryAttribute({ componentDatatype: ComponentDatatype.FLOAT, componentsPerAttribute: 2, values: new Float32Array(st) })
  return GeometryPipeline.computeNormal(new Geometry({
    attributes, indices: new Uint32Array(triangles), primitiveType: PrimitiveType.TRIANGLES,
    boundingSphere: BoundingSphere.fromVertices(xyz),
  }))
}
