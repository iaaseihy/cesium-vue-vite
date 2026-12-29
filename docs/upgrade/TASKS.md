# 任务卡

## 怎么用

- 按编号顺序做，一次只做一个任务，做完提交一次。
- 开始前先读根目录的 `AGENTS.md`（T01 完成后才有，之前看 `docs/upgrade/reference/AGENTS.md`）。
- 每个任务做完都按 [REVIEW.md](REVIEW.md) 验收，全部通过再做下一个。
- 任务卡写了数据路径和类名时，直接用，不要换成别的库。
- 旧代码只用来了解效果和取数据，不要复制它的写法。
- 遇到任务卡没写清、又会影响结果的问题，停下来问，不要猜。

## T01 换成新工程

在项目根目录依次运行：

```bash
git add docs && git commit -m "docs: 添加重构方案"
git tag legacy
git switch -c upgrade
mkdir legacy
git mv src public index.html vite.config.js package.json README.md legacy/
git rm -q .eslintrc.js .npmrc pnpm-workspace.yaml .env.development .env.production
cp -r docs/upgrade/reference/. .
echo 22 > .nvmrc
cp .env.example .env.local
```

然后：

1. 在 `.env.local` 填入 Cesium ion token。没有 token 就停下来向项目所有者要，不要使用旧代码里的 token。
2. 运行 `npm ci`，再运行 `npx playwright install chromium`。
3. 运行 `npm run check`。
4. 新写一份根目录 `README.md`，只写项目是什么、怎么启动、怎么检查、怎么新增功能，不超过 40 行。

完成标准：

- `npm run check` 退出码为 0，13 个功能全部通过。
- `git status` 里没有 `.env.local`、`node_modules`、`.smoke`。
- 旧代码都在 `legacy/`，新工程没有引用它。

---

# 第一组：迁移旧功能

每张卡的 `id` 就是目录名和 `meta.id`。标“已实测”的做法在 Cesium 1.148.1 里跑通过；标“未实测”的只核对过类名，遇到问题可以换做法，但要在提交说明里写明。

## T02 建筑分层设色 `building-style`

- 分类：`tiles`。旧路由：`/unrealBloom`、`/dynamicWall`、`/edgeStage`。已实测。
- 用 `ctx.addTileset(createOsmBuildingsAsync())`，镜头照 `clip`。
- 用 `Cesium3DTileStyle` 按高度分三档上色，高度写成 `Number(${feature['cesium#estimatedHeight']})`。
- 泛光用 `scene.postProcessStages.bloom`，它是内置的，只能用 `ctx.set` 改 `enabled` 和 `uniforms`，不要新建或移除。
- 点击建筑，用 `getProperty` 读取名称和高度，通过 `ctx.report` 显示。没有的属性不显示。
- 参数：配色方案（选择）、泛光（开关）、泛光强度。

完成标准：三档颜色分明；开关泛光画面有变化；点击不同建筑读数不同。

## T03 底图风格 `basemap`

- 分类：`data`。旧路由：`/darkMap`。未实测。
- 修改 `viewer.imageryLayers.get(0)` 的 `brightness`、`contrast`、`hue`、`saturation`、`gamma`，全部用 `ctx.set`。
- 参数：风格（原始、暗色、蓝色、灰度）、亮度、对比度。切换风格时用该风格的预设值。

完成标准：四种风格一眼能区分；暗色下道路和海岸线仍能看清；退出后底图恢复。

## T04 热力图 `heatmap`

- 分类：`data`。旧路由：`/heatmap2d`、`/heatmap2d2`、`/heatmap3d`、`/threeHeatmap`。立体部分已实测。
- 数据：`legacy/public/static/geojson/heatMap.json` 复制为 `public/data/heatmap.json`。521 个点，权重是 `properties.num`，范围约为经度 117.93 至 118.20，纬度 36.71 至 36.92。
- 在 `src/lib/heatField.ts` 把点累加成规则网格并归一化，写单元测试：单点时最大值在该点，结果都在 0 到 1 之间。
- 平面模式：网格画进 canvas，用 `SingleTileImageryProvider.fromUrl` 加 `ctx.addImagery`。
- 立体模式：用网格生成 `Geometry`，经 `GeometryPipeline.computeNormal`，外观用 `MaterialAppearance`，材质用 `Material.fromType('Image', { image: canvas })`。canvas 第一行是北边，网格第一行是南边，注意翻转。
- 参数：显示方式（平面、立体）、影响半径、高度、不透明度。

完成标准：两种方式的热点位置一致；低值区域逐渐透明，看不出矩形边界。

## T05 道路流光 `road-flow`

- 分类：`effects`。旧路由：`/cesiumRoad`、`/trackMatte` 的动态水流线。已实测。
- 数据：`legacy/public/static/geojson/qingdaoRoad.geojson` 复制到 `public/data/`。共 2,364 条线，等级在 `properties.fclass`。
- 先调用 `GroundPrimitive.initializeTerrainHeights()`，再用 `GroundPolylinePrimitive` 加 `PolylineMaterialAppearance`，材质用 `lib/animatedMaterial.ts` 的 `FLOW`。
- 跳过少于两个点的线。高速和主干道画宽一些，按宽度分成两三个图元。
- 参数：颜色、速度、显示等级（全部、仅主干道）。

完成标准：道路贴合地形；流光连续移动；切换等级时没有残留。

## T06 区域遮罩 `region-mask`

- 分类：`effects`。旧路由：`/trackMatte`。已实测。
- 数据：`legacy/public/static/geojson/jiangsu.json` 复制到 `public/data/`。它是由 3 个多边形组成的 `MultiPolygon`。
- 用一个覆盖经度 90 至 145、纬度 10 至 55 的大多边形，把三个外环作为 `PolygonHierarchy` 的洞，`arcType` 用 `ArcType.RHUMB`。
- 沿外环画一圈边界线。
- 参数：遮罩颜色、不透明度、显示边界（开关）。

完成标准：江苏省内清晰，省外变暗；边界没有错位。

## T07 测量 `measure`

- 分类：`analysis`。旧路由：`/measure`。未实测。
- 把 `drawPolygon.ts` 里加点、撤销、清理的部分提成公共函数，再写 `drawPath.ts`。改完要保证原有圈选测试通过。
- 距离：同时给出空间直线距离和沿地表的距离，沿地表距离用 `sampleTerrainMostDetailed` 加密采样。
- 面积：给出水平投影面积，用 `formatArea` 显示。
- 高差：两点的高度差和水平距离。
- 计算放 `src/lib/measure.ts`，写单元测试：赤道上经度相差 1 度约为 111.32 km。
- 按钮：测距离、测面积、测高差、清空。

完成标准：三种测量都有读数和标注；重复测量不会叠加旧结果；Esc 可以取消。

## T08 淹没分析 `flood`

- 分类：`analysis`。旧路由：`/subMerged`。未实测。
- 默认范围照 `terrain-cut`，也可以圈选。用 `buildGrid` 和 `sampleTerrainMostDetailed` 取得地面高程。
- 水面用一个多边形实体，`height` 等于当前水位，由地形自然遮挡出水岸线。
- 水量用 `computeEarthwork` 的 `fill`，淹没面积是低于水位的网格面积之和。
- 参数：水位（相对最低点）、上涨速度。按钮：开始上涨、圈选范围。
- 在功能说明里写明：只按高程判断，不考虑水流和堤坝。

完成标准：水位升高时，淹没面积和水量只增不减；水位为 0 时两者都是 0。

## T09 可视域 `viewshed`

- 分类：`analysis`。旧路由：`/cesiumContainer`。未实测。
- 不要照搬旧代码的阴影贴图做法，它依赖引擎内部接口。改为按地形计算。
- 从观察点向各方向等距取点，采样地形后逐条射线比较仰角：某点仰角大于前面所有点的最大仰角，就是可见。计算时扣除地球曲率。
- 计算放 `src/lib/viewshed.ts`，写单元测试：平地全部可见；中间有一堵墙时，墙后低处不可见。
- 结果画进 canvas，用贴地图元显示，可见为绿色，不可见为红色。
- 参数：观察高度、半径、水平张角、朝向。按钮：选择观察点。
- 在功能说明里写明：只考虑地形，不考虑建筑。

完成标准：山脊背面显示为不可见；提高观察高度后，可见范围变大或不变。

## T10 经纬网和 WMS 图层 `graticule`、`wms`

- 分类：`data`。旧路由：`/markGrid`、`/wmsLayer`。WMS 服务已确认能访问，两个功能本身未实测。
- `graticule`：按视高选择间隔（30、10、5、1、0.5 度），画经纬线和度数标注。选择间隔的函数放 `src/lib/` 并写单元测试。视高变化不改变间隔时，不要重建。
- `wms`：用 `WebMapServiceImageryProvider`，地址 `https://ows.terrestris.de/osm/service`，图层 `TOPO-WMS`，版权写 `© OpenStreetMap contributors`。参数：不透明度。

完成标准：放大缩小时经纬网疏密合适，标注不重叠；WMS 图层与底图位置对齐。

## T11 漫游 `roam`

- 分类：`motion`。旧路由：`/fppRoaming`、`/roaming2`。未实测。
- 模型用 `legacy/public/static/gltf/CesiumMilkTruck.glb`，路线用 `legacy/public/static/geojson/waterRoad.geojson` 的第一条线，都复制到 `public/data/`。
- 不要用旧的 `Cesium_Air.glb`，它是 glTF 1.0，新版 Cesium 不再完整支持。
- 路线用 `SampledPositionProperty` 和 `VelocityOrientationProperty`，贴地行驶。
- 视角：自由、跟随、第一人称。跟随用 `ctx.set(viewer, 'trackedEntity', 实体)`；第一人称每帧设置相机，并用 `ctx.set` 关闭 `scene.screenSpaceCameraController.enableInputs`。
- 参数：视角、速度。按钮：播放或暂停、从头开始。

完成标准：三种视角都能切换；车头朝向前进方向；退出后鼠标可以正常操作地球。

## T12 公交回放 `bus-replay`

- 分类：`motion`。旧路由：`/busRoutes`。未实测。
- 数据：`legacy/src/components/views/cesium/multiRoutesPlay/bus.json`。18 辆车共 4,210 个点，时间为 2017-08-01 06:22 至 08:58（北京时间），坐标是百度坐标系。
- 写一个一次性脚本，转成 WGS84，只保留时间、经度、纬度，存为 `public/data/bus.json`。
- 坐标转换参考同目录的 `coorTransform.js`，改写到 `src/lib/coords.ts`。单元测试：WGS84 转 GCJ02 再转回来，误差小于 5 米。
- 时钟的 `startTime`、`stopTime`、`currentTime`、`clockRange`、`multiplier`、`shouldAnimate` 都用 `ctx.set`，并按这个顺序设置。
- 参数：倍速、显示轨迹（开关）。读数：当前时间、运行中的车辆数。点击车辆后跟随。

完成标准：车辆在道路上，没有整体偏移；倍速变化立即生效；退出后时钟恢复。

## T13 火箭发射 `rocket`

- 分类：`motion`。旧路由：`/rocket`。分级动作已实测。
- 模型：`legacy/public/static/glb/launchvehicle.glb`，复制到 `public/data/`。发射点为经度 104.200403、纬度 30.396231。
- 用 `Model.fromGltfAsync` 加载，等 `readyEvent` 之后再用 `setArticulationStage` 和 `applyArticulations`。
- 模型默认是横躺的，要通过 `Transforms.headingPitchRollToFixedFrame` 的俯仰角竖起来。
- 动作名和取值范围：`SRBs Separate` 0 至 10，`SRBs Drop` 0 至 -100，`BoosterFlames Size` 0 至 1，`Fairing Open` 0 至 45，`Fairing Separate` 0 至 -10，`InterstageAdapter MoveZ` 0 至 -150。完整顺序见旧文件 `rocketLaunch/rocket.vue` 第 275 行起。
- 整个过程写成“时间到各动作数值”的纯函数，放 `src/lib/` 并写单元测试，这样才能暂停和拖动进度。
- 参数：进度、播放速度。按钮：发射或暂停、重新开始。

完成标准：依次看到点火、助推器分离、整流罩打开、级间分离；向回拖动进度时，画面能正确倒退。

## T14 楼层拆解 `floor-explode`

- 分类：`tiles`。旧路由：`/modelSeprate`。未实测。
- 模型：`legacy/public/floor.glb` 六层加 `legacy/public/top.glb` 一个顶，层高 3 米，位置为经度 115.914559、纬度 28.665193，底部高度取地形采样值。
- 参数：展开距离、只看某层（全部、一层至六层、顶层）。展开时平滑过渡。

完成标准：展开和合并没有跳动；单独显示某层时，其他层隐藏。

## T15 楼层单体化 `floor-pick`

- 分类：`tiles`。旧路由：`/monomerSingle`、`/monomerWhole`、`/classification`。未实测。
- 旧页面用的倾斜摄影地址已失效（404），改用 `createOsmBuildingsAsync()`。
- 用户圈出一栋楼的轮廓，按楼层数生成多个 `ClassificationPrimitive`，`classificationType` 用 `ClassificationType.CESIUM_3D_TILE`，每层一个 `id`。默认先给一栋楼生成好。
- 鼠标移上去高亮该层，点击显示楼层号。
- 参数：楼层数、层高、底部高度。

完成标准：高亮只覆盖一层，不影响旁边的楼和地面。

## T16 天气 `weather`

- 分类：`environment`。旧路由：`/cloud` 的下雪、积雪和雾。未实测。
- 雨、雪、雾各写一段后处理着色器，写法照 `clouds`。雾根据深度计算，远处更浓。
- 参数：天气（雨、雪、雾）、强度、风向。
- 只做屏幕上的降水，不做建筑积雪。

完成标准：三种天气明显不同；强度为最小值时几乎看不到；转动镜头时雨雪不会贴在屏幕上不动。

## T17 全球风场 `wind`

- 分类：`data`。旧路由：`/windy2D`、`/windy3D`。代码草稿在 `docs/upgrade/drafts/wind`。
- 复制草稿到 `src/features/wind`，数据用 `legacy/src/components/views/cesium/canvasWindy2D/2017121300.json`，复制为 `public/data/wind/gfs.json`。
- 安装依赖：`npm i --save-exact cesium-wind-layer@0.10.1`。
- 已知问题：软件渲染下几乎看不到粒子，原因没有查清。**必须在有显卡的电脑上打开确认。**
- 如果显卡上也看不到，依次检查 `lineWidth`、`particleHeight`、`speedFactor`。仍然不行就停下来报告，不要合并。

完成标准：在有显卡的电脑上能看到流动的粒子，并附上截图。

---

# 第二组：新增功能

## T18 日照阴影 `sunlight`

- 分类：`analysis`。已实测。
- 用 `createOsmBuildingsAsync()`，镜头照 `clip`。
- 用 `ctx.set` 设置 `viewer.shadows`、`scene.globe.enableLighting`、`viewer.shadowMap.maximumDistance`（4000）和 `viewer.shadowMap.softShadows`。
- 参数：月份、时刻。界面显示当地时间，换算成 UTC 后用 `ctx.set` 设置时钟。
- 按钮：播放一天。

完成标准：上午影子朝西，下午影子朝东；冬天的影子比夏天长。

## T19 矢量瓦片 `vector-tiles`

- 分类：`data`。已实测。
- 用 `MVTDataProvider.fromUrl`，地址 `https://demotiles.maplibre.org/tiles/{z}/{x}/{y}.pbf`，`minZoom` 0，`maxZoom` 5。它是 MapLibre 的演示服务，只用于演示。
- 用 `ctx.addPrimitive` 加入场景。颜色通过 `provider.tileset.style` 设置，图层通过 `provider.featureLayers.getByName` 显示或隐藏。
- 图层随瓦片加载才出现，要监听 `featureLayers.layerAdded`，对新图层应用当前的开关状态。
- 已知问题：填充半透明时，瓦片重叠处会有一条亮带。先把国家面设为不透明；如果仍有亮带，在提交说明里写明。
- 参数：颜色、显示国家、显示经纬线。

完成标准：改颜色立即生效；关闭的图层在继续缩放后不会重新出现。

---

# 第三组：提升现有功能

这一组看重画面，每个任务都要在有显卡的电脑上对比修改前后的截图和帧率。

## T20 体积云 `clouds`

- 从云下往上看偏灰：增加多次散射的近似，让云底有明暗层次。
- 云块轮廓不明显：加大低频噪声的对比，边缘再用高频噪声侵蚀。
- 帧率不足时，先降低后处理的 `textureScale`，再减少采样步数。

完成标准：太空、云上、云中、云下四个高度各截一张图，云下能看出单独的云块；帧率不低于修改前。

## T21 全球水体 `ocean`

- 波纹重复：叠加三组尺度和方向都不同的法线，远处逐渐减弱小波纹。
- 岸边：根据水面到地面的深度差，做浅水颜色和泡沫。
- 不做真实的海面起伏，除非项目所有者要求。

完成标准：视高 200 米和 5,000 米时都看不出规则的重复；岸边没有硬边。

## T22 自动植被 `forest`

- 增加一种阔叶树，按海拔混合两种树。
- 用相邻采样点计算坡度，超过设定值不种树。计算放 `src/lib/` 并写单元测试。
- 增加参数：最大坡度、阔叶比例。
- 保留现有的 60,000 棵上限和报错。

完成标准：陡坡上没有树；同一个随机种子每次结果相同。

## T23 模型压平 `flatten`

- 支持多个区域，可以逐个删除。先读 `flattenTileset.ts`，了解现在如何把多边形传给着色器。
- 用真实的倾斜摄影数据测试。**数据需要项目所有者提供**，没有数据时只做多区域部分，并在提交说明里写明没测过倾斜摄影。

完成标准：至少三个区域同时生效；删除其中一个不影响其他区域。

## T24 体渲染 `volume`

- 支持加载外部数据：一个 JSON 描述尺寸、范围和数值区间，加一个 `Uint8` 二进制文件。
- 增加图例，显示颜色对应的数值。
- 用脚本生成一份小的示例数据，确认轴向正确：在东北上角放一个高值点，画面上也要出现在东北上角。

完成标准：示例数据的位置和方向正确；数据加载失败时，面板说明原因。

---

# 收尾

## T25 删除旧代码

开始前请项目所有者确认 [README.md](README.md) 里的 D1 至 D3，以及 [ROUTES.md](ROUTES.md) 里标为“不迁移”的页面都可以删除。没有确认就不要执行。

```bash
git rm -r -q legacy docs/upgrade/reference docs/upgrade/drafts
npm run check
```

旧代码仍然可以从 `legacy` 标签里找回。删除文件不会缩小 git 历史，如果要缩小仓库体积，需要改写历史，由项目所有者决定。

完成标准：`npm run check` 退出码为 0；`grep -rn "legacy" src scripts` 没有输出。
