import { Texture, type Material, type Object3D } from 'three'

function disposeMaterial(material: Material): void {
  const uniforms = (material as { uniforms?: Record<string, { value: unknown }> }).uniforms ?? {}
  for (const value of [...Object.values(material), ...Object.values(uniforms).map((item) => item.value)]) {
    if (value instanceof Texture) value.dispose()
  }
  material.dispose()
}

/** Three.js 不会自动回收显存，移出场景后必须逐个 dispose。 */
export function disposeObject(root: Object3D): void {
  root.traverse((object: any) => {
    object.geometry?.dispose()
    for (const material of [object.material].flat()) if (material) disposeMaterial(material)
    object.skeleton?.dispose()
    object.dispose?.()
  })
}
