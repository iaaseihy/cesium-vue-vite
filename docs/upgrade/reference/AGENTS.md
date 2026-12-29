# 编码规则

一个 Vue 3 + Cesium 的三维地球功能集。全应用共用一个 Viewer，每个功能是 `src/features/` 下的一个目录。

## 命令

```bash
npm run dev         # 开发
npm run typecheck   # 类型检查
npm run test        # 单元测试
npm run build && node scripts/smoke.mjs <功能id>   # 只测一个功能
npm run check       # 完整检查，提交前必须通过
```

首次运行冒烟测试前执行 `npx playwright install chromium`。冒烟测试用软件渲染，很慢，这是正常的。不要为了加快速度而缩短等待时间。

## 新增一个功能

新建 `src/features/<id>/meta.ts` 和 `src/features/<id>/index.ts`。`meta.id` 必须等于目录名。路由和菜单会自动出现，不需要改其他文件。

```ts
// index.ts
import type { FeatureSetup } from '@/engine/types'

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
| 流动、扩散等动态材质 | `ripple`、`light-wall`、`arc-lines`，共用 `lib/animatedMaterial.ts` |
| 圈选后采样地形并计算 | `terrain-cut` |
| 处理三维模型（3D Tiles） | `clip`、`flatten` |
| 全屏后处理 | `clouds` |
| 地形着色 | `terrain-analysis` |
| 叠加影像 | `compare` |

## 必须遵守

1. 不要 `new Viewer`。只有 `src/engine/viewer.ts` 可以创建。
2. 场景里的东西通过 `ctx` 创建：`addEntity`、`addDataSource`、`addPrimitive`、`addTileset`、`addPostProcess`、`addImagery`。
3. 修改 `scene`、`globe`、`clock`、`camera` 等对象上已有的属性，用 `ctx.set(对象, '属性名', 新值)`，退出时会还原。
4. 监听事件用 `ctx.listen` 和 `ctx.onInput`。定时器、`window` 监听等其他资源，用 `ctx.onDispose` 登记清理。
5. 需要反复重建的图元可以直接 `scene.primitives.add`，但必须用 `ctx.onDispose` 登记移除。写法照 `light-wall`。
6. 每个 `await` 都写成 `await ctx.guard(...)`。`ctx.addTileset` 和 `ctx.addDataSource` 内部已经包过，不用再包。
7. 参数从 `params` 读取。`onParam` 被调用时，`params` 已经是新值。
8. 按名称从 `cesium` 导入，不写 `import * as Cesium`。
9. 纯计算放 `src/lib/` 并写单元测试，不要写在功能目录里。
10. 单个文件不超过 200 行，超过就拆分。
11. 密钥只放 `.env.local`，不写进代码，也不提交。
12. 数据放 `public/data/`，单个文件不超过 5 MB。不要引用 `localhost` 或 `http://` 地址。
13. 颜色、圆角、间距用 `src/styles/base.css` 里的变量，不新增强调色。
14. 不新增依赖，任务里写明的除外。

## 容易出错的地方

- 着色器用 WebGL2 语法：`texture()`，不是 `texture2D()`。输出到 `out_FragColor`。
- 后处理里由深度还原位置，用 `czm_windowToEyeCoordinates(gl_FragCoord.xy, depth)`。
- `GroundPrimitive` 和 `GroundPolylinePrimitive` 使用前要 `await ctx.guard(GroundPrimitive.initializeTerrainHeights())`。
- 地形高程是椭球高，不是海拔。
- `Model.fromGltfAsync` 只接受 `url`。内存中的模型先转成 Blob 地址，写法照 `forest`。
- 一个 `ClippingPolygonCollection` 只能给一个对象用。
- 聚合图标要自己设置 `cluster.billboard.id`，否则点击拾取不到。
- Viewer 和 Cesium 对象不能放进 `ref` 或 `reactive`，要用 `shallowRef` 或普通变量。
- `Texture3D`、`DrawCommand` 等没有官方类型，声明集中在 `src/engine/cesium-internals.d.ts`。

## 界面文字

用简短的中文说明用户能看到什么，不写实现方式。单位写在 `unit` 里。报错写清原因和下一步，例如“该范围需要 80,000 棵树，超过上限 60,000，请增大株距或缩小范围”。
