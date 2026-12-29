import { BackSide, BoxGeometry, CylinderGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, PointLight, RepeatWrapping } from 'three'
import type { FeatureSetup } from '@/three/types'

const setup: FeatureSetup = async (ctx, params) => {
  const [storm, metal] = await Promise.all([
    ctx.loadTexture('/textures/time-tunnel/storm.jpg', false),
    ctx.loadTexture('/textures/time-tunnel/metal.png'),
  ])
  storm.wrapS = storm.wrapT = metal.wrapS = metal.wrapT = RepeatWrapping
  storm.repeat.set(1, 2)
  metal.repeat.set(10, 10)

  const material = new MeshBasicMaterial({ transparent: true, alphaMap: storm, side: BackSide })
  const tunnel = new Mesh(new CylinderGeometry(30, 50, 1000, 32, 32, true), material)
  tunnel.rotation.x = -Math.PI / 2
  const platform = new Mesh(new BoxGeometry(30, 2, 30), new MeshStandardMaterial({ map: metal, roughness: 0.6 }))
  platform.position.set(0, -20, 460)
  const light = new PointLight('#ffffff', 3, 0, 0)
  light.position.set(0, 10, 500)
  ctx.scene.add(tunnel, platform, light)
  // 转远了会穿出隧道壁，看到外面的空白。
  ctx.controls.maxDistance = 45

  let hue = 0
  ctx.onFrame((delta) => {
    const step = delta * params.speed
    storm.offset.y = (storm.offset.y + step * 0.6) % 1
    tunnel.rotation.y += step * 0.6
    hue = (hue + step * 0.12) % 1
    if (params.cycle) material.color.setHSL(hue, 0.5, 0.5)
    else material.color.set(params.color)
  })
}

export default setup
