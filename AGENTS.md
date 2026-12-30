# 编码规则

一个 Vue 3 的三维功能集，分三块。每个功能是一个目录，三块共用同一套菜单、参数面板和生命周期。

| 块 | 目录 | 画布 | 范例 |
|---|---|---|---|
| Cesium | `src/cesium/features/<id>/` | 全应用共用一个 `Viewer` | `ripple` |
| Three.js | `src/three/features/<id>/` | 全应用共用一个 `WebGLRenderer`，每个功能有独立的场景和相机 | `time-tunnel` |
| 通用能力 | `src/pages/<id>/` | 无，普通 Vue 页面 | `account` |

`src/core/` 是三块共用的内核，`src/lib/` 是纯计算，`src/ui/` 是界面。画布首次用到时才创建，所以 Three.js 功能不能引用 `cesium`，反过来也一样。

## 命令

```bash
npm run dev         # 开发
npm run typecheck   # 类型检查
npm run test        # 单元测试
npm run build && node scripts/smoke.mjs <功能id>   # 只测一个功能
npm run thumbs -- <功能id>   # 重拍列表缩略图，要先开着 npm run dev
npm run check       # 完整检查，提交前必须通过
```

新功能做完后要拍缩略图，没有时列表里显示占位色块。

首次运行冒烟测试前执行 `npx playwright install chromium`。冒烟测试用软件渲染，很慢，这是正常的。不要为了加快速度而缩短等待时间。

## 新增一个功能

在对应的块里新建 `<id>/meta.ts` 和 `<id>/index.ts`；通用能力是 `meta.ts` 和 `index.vue`。`meta.id` 必须等于目录名，三块之间也不能重名。路由和菜单会自动出现，不需要改其他文件。可用的分类见 `src/core/registry.ts`。

```ts
// index.ts
import type { FeatureSetup } from '@/cesium/types' // Three.js 功能用 '@/three/types'

const setup: FeatureSetup = async (ctx, params) => {
  // 1. 创建默认效果，用户进来就能看到
  // 2. 返回参数和按钮的处理方法
  return {
    onParam(key, value) {},
    actions: { async draw() {} },
  }
}

export default setup
```

动手前先读一个相近的功能：

| 要做的事 | 参考 |
|---|---|
| 加载 GeoJSON、点击查询 | `cluster` |
| 流动、扩散等动态材质 | `ripple`、`light-wall`、`arc-lines`，共用 `src/cesium/lib/animatedMaterial.ts` |
| 圈选后采样地形并计算 | `terrain-cut` |
| 处理三维模型（3D Tiles） | `clip`、`flatten` |
| 全屏后处理 | `clouds` |
| 大量实例、按距离分级 | `forest` |
| 地形着色 | `terrain-analysis` |
| 叠加影像 | `compare` |
| 大量粒子、按像素定宽的线 | `wind` |
| Three.js 场景、贴图、逐帧动画 | `time-tunnel` |
| 表单、普通页面 | `account` |

## 必须遵守

1. 不要 `new Viewer` 或 `new WebGLRenderer`。前者只在 `src/cesium/engine/viewer.ts`，后者只在 `src/three/stage.ts`。
2. Cesium 场景里的东西通过 `ctx` 创建：`addEntity`、`addDataSource`、`addPrimitive`、`addTileset`、`addPostProcess`、`addImagery`。
3. 修改 `scene`、`globe`、`clock`、`camera` 等对象上已有的属性，用 `ctx.set(对象, '属性名', 新值)`，退出时会还原。
4. 监听事件用 `ctx.listen` 和 `ctx.onInput`。定时器、`window` 监听等其他资源，用 `ctx.onDispose` 登记清理。
5. 需要反复重建的图元可以直接 `scene.primitives.add`，但必须用 `ctx.onDispose` 登记移除。写法照 `light-wall`。
6. 每个 `await` 都写成 `await ctx.guard(...)`。`ctx.addTileset` 和 `ctx.addDataSource` 内部已经包过，不用再包。
7. 参数从 `params` 读取。`onParam` 被调用时，`params` 已经是新值。
8. 按名称从 `cesium`、`three` 导入，不写 `import * as`。Three.js 的附加模块从 `three/addons/` 导入，带 `.js` 后缀。
9. 纯计算放 `src/lib/` 并写单元测试，不要写在功能目录里。
10. 单个文件不超过 200 行，超过就拆分。
11. 密钥只放 `.env.local`，不写进代码，也不提交。
12. 数据和模型放 `public/data/`，贴图放 `public/textures/<id>/`，单个文件不超过 5 MB。不要引用 `localhost` 或 `http://` 地址。
13. 颜色、圆角、间距用 `src/styles/base.css` 里的变量，不新增强调色。
14. 不新增依赖，任务里写明的除外。

### Three.js 功能另外遵守

- 物体加到 `ctx.scene`，退出时几何体、材质、贴图会自动释放。没有加进场景的（离屏渲染目标、临时几何体），用 `ctx.onDispose` 释放。
- 逐帧更新用 `ctx.onFrame((delta, elapsed) => {})`，单位是秒。不要写 `requestAnimationFrame`，也不要按帧数累加，否则不同电脑速度不同。
- 贴图用 `ctx.loadTexture(地址, 是否颜色贴图)`，模型用 `ctx.loadModel(地址)`，点击用 `ctx.onClick`。
- 相机和控制器用 `ctx.camera`、`ctx.controls`，初始镜头写在 `meta.ts` 的 `view`。
- 修改 `ctx.renderer` 上的属性用 `ctx.set`。

## 容易出错的地方

- Cesium 着色器用 WebGL2 语法：`texture()`，不是 `texture2D()`。输出到 `out_FragColor`。
- 后处理里由深度还原位置，用 `czm_windowToEyeCoordinates(gl_FragCoord.xy, depth)`。
- `GroundPrimitive` 和 `GroundPolylinePrimitive` 使用前要 `await ctx.guard(GroundPrimitive.initializeTerrainHeights())`。
- 地形高程是椭球高，不是海拔。
- `Model.fromGltfAsync` 只接受 `url`。内存中的模型先转成 Blob 地址，加载完用 `URL.revokeObjectURL` 释放。
- 一个 `ClippingPolygonCollection` 只能给一个对象用。
- 聚合图标要自己设置 `cluster.billboard.id`，否则点击拾取不到。
- `cesium-wind-layer` 0.10.1 不要用：线宽和线长直接加在裁剪坐标上，没有乘 `w`，镜头越高越细。按源码推算，1.2 万公里高度时线宽不到 1 像素、线长约 5 像素，所以几乎看不到。粒子线照 `wind` 按屏幕像素画。
- 用 `Texture` 逐行更新数据时，浮点贴图要用 `Sampler.NEAREST`，着色器里用 `texelFetch` 读取。
- 浪花、云这类平铺噪声，几层贴图的朝向要错开，远处看不清的那层要淡出并计入粗糙度，否则会出现规则纹。
- Viewer 和 Cesium 对象不能放进 `ref` 或 `reactive`，要用 `shallowRef` 或普通变量。
- `Texture3D`、`DrawCommand` 等没有官方类型，声明集中在 `src/cesium/engine/cesium-internals.d.ts`。
- Three.js 0.188 与旧代码的 0.138 差别很大：`PlaneBufferGeometry` 改为 `PlaneGeometry`，`outputEncoding` 改为 `outputColorSpace`，`TextGeometry` 的 `height` 改为 `depth`，灯光强度的单位也变了，旧数值会偏暗。

## 界面文字

用简短的中文说明用户能看到什么，不写实现方式。单位写在 `unit` 里。报错写清原因和下一步，例如“该范围需要 80,000 棵树，超过上限 60,000，请增大株距或缩小范围”。
