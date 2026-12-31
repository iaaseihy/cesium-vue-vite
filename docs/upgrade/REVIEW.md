# 功能验收

## 第二批新增功能

在项目根目录执行 `npm run dev`，将下表路径接在开发站地址后。功能名链接到 1280×720 实拍，另有[截图总览](screenshots/feature-gallery.webp)和[资料出处及复用边界](RESEARCH.md)。画面依赖 Cesium 地形、OSM 建筑或 WMS 时，请等待瓦片加载。缩略图均为 288×160 WebP。

| 功能与实拍 | 路径 | 提交 | 验收操作与边界 |
|---|---|---|---|
| [建筑单体化](screenshots/classification.jpg) | `/#/f/classification` | `e38550f` | 纽约一世贸。瓦片就绪后实测点击第 13 层，读数从第 10 层变为第 13 层。支持悬停、整栋及重画。分段高度为示意，不是实际楼层档案。 |
| [建筑描边](screenshots/edge-stage.jpg) | `/#/f/edge-stage` | `8e295e9` | 选中 Four World Trade Center，显示估高 310 m；点击空处还原街区轮廓。 |
| [水坝开闸](screenshots/dam.jpg) | `/#/f/dam` | `e0be913` | 八扇闸门按表孔、底孔分组，开度控制闸门和粒子流。实测关闸后状态从泄洪中变为已关闭。上下游按简化平衡关系变化。 |
| [第一人称漫游](screenshots/fpp-roaming.jpg) | `/#/f/fpp-roaming` | `1a162b2` | 按 W 前进，拖动转向。实测 0 → 11.8 m → 回到起点 0 m。行走区宽 352 m。 |
| [WMS 地图](screenshots/wms.jpg) | `/#/f/wms` | `04144b6` | 公开 terrestris 服务返回 PNG；实测切换 TOPO-WMS 与 OSM-WMS。支持透明度、卷帘比较，需联网。 |
| [地图标注](screenshots/label.jpg) | `/#/f/label` | `d1c7c74` | 输入中文名称后点图添加，再删除选中项；实测标注数 5 → 6 → 5。可改名、调色和自动避让。退出不保存。 |
| [经纬网格](screenshots/graticule.jpg) | `/#/f/graticule` | `369a75c` | 缩放时按可见角跨度分级，移动鼠标显示坐标；日期变更线与南北纬格式有单测。 |
| [区域遮罩](screenshots/region-mask.jpg) | `/#/f/region-mask` | `c04115a` | 江苏省三段外环镂空，可反转、换色、重画。外框为东经 90°–145°、北纬 10°–55°。 |
| [火箭发射](screenshots/rocket.jpg) | `/#/f/rocket` | `e6cc88b` | 实测将时间依次拖到 17、29、41、0 秒，进入助推器分离、整流罩打开、级间分离和待发射，并可重新点火。不是物理轨道仿真。 |
| [武汉公交](screenshots/city-transit.jpg) | `/#/f/city-transit` | `d0abcd8` | 18 条 2017-08-01 历史轨迹、4,210 个点，白模、线路和车辆可切换或跟随。实测 07:24 有 18 辆在途。`node --experimental-strip-types scripts/prepare-transit.mjs` 可重建数据。 |
| [青城山林间漫游](screenshots/walker.jpg) | `/#/f/walker` | `d68ce3f` | 本机 Chromium Metal 下实测 WebGPU 原创角色行走 5.9 m 并归零；无适配器的 SwiftShader 下 Xbot 行走 4.0 m 并归零。WebGPU 共享相机投影，不共享 Cesium 深度缓冲。 |
| [山谷水流推演](screenshots/fluid.jpg) | `/#/f/fluid` | `078c1d4` | 128×128 真实高程格网，移动水源后高程 837.8 → 871.4 m。清空后水色像素消失，再点选重新出水。与静态淹没分析不同，按相邻格水面高差推演。 |
| [两点通视](screenshots/sightline.jpg) | `/#/f/sightline` | `580001f` | 默认观测高 15 m 时，实测约 691.6 m 处受阻；抬至 150 m 后通视。重选两点后视线长约 1,200.5 m。只计地形，精度受采样间隔限制。 |

第二批完整检查：`npm run check` 退出码 0。类型检查、18 个测试文件共 51 个用例、生产构建、34/34 功能冒烟（含参数极值和退出清理）、圈选、跨块切换与演示登录注册均通过。另用原生 Metal 和软件渲染验证角色路径，未做帧率基准。

## 第一批新增功能

2026-12-31 · `upgrade`。运行 `npm run dev` 后，在开发站地址后加表中路径。截图为 Playwright Chromium 软件渲染实拍（1280×720），每个功能另有 288×160 WebP 列表缩略图。

| 功能与截图 | 打开路径 | 提交 | 复核方法和实测结果 |
|---|---|---|---|
| [3D 热力图](screenshots/heatmap.jpg) | `/#/f/heatmap` | `d4e5a28` | 旧点集转为 `public/data/heatmap.json` 的 521 条 `[经度, 纬度, 权重]`。按米扩散，柱底四角分别采地形高程，高处透明度衰减。实测红黄、蓝绿、紫粉切换，调至零不透明度后热力消失。 |
| [交互测量](screenshots/measure.jpg) | `/#/f/measure` | `645ed86` | 左键取点，折线和多边形右键结束，高差取两点自动结束。实测面积、高差、空间与地表距离、退格、Esc 和清空。面积是局部水平投影，地表距离按约 20 m 加密采样。 |
| [淹没分析](screenshots/flood.jpg) | `/#/f/flood` | `d3ef183` | 以最低采样点为零；实测归零后面积、水量均为 0，上涨、暂停、到 200 m 停止和重新圈选均可用。按高程估算，不模拟水流、堤坝或连通性。 |
| [城市泛光](screenshots/unreal-bloom.jpg) | `/#/f/unreal-bloom` | `45ad1eb` | 亮度提取、双向模糊、叠回原图。中央区域平均 RGB 分量从关闭时约 57.7 增至开启时约 75.1（0–255）；仅看光晕且强度为零时接近黑色。不是拾取描边。 |
| [气象雷达回波](screenshots/radar.jpg) | `/#/f/radar` | `929b18f` | 合成反射率场，非实时或历史观测。128×96×64 体素，三维纹理与光线步进；17→54 dBZ 时仅保留强核心，剖切至 2 km 时上层被截去。见[选型与数据约定](RESEARCH.md)。 |

`npm run check` 退出码为 0：类型检查、12 个测试文件共 42 个用例、构建、21/21 功能冒烟（含参数极值与退出清理）、圈选、跨块切换和演示登录注册均通过。共用渲染器的原 `volume` 已回归。未在独立显卡上测帧率。第一批旧功能移植到第 3 项，后续进度见[任务清单](TASKS.md#本轮移植边界)。

## 历史评审（Opus 5.6）

评审对象是 `6ed510c`，行号也以它为准。原评审结论：2 项不通过，5 项勉强，没有通过的。

依据是读代码、看仓库里的截图，以及用软件渲染重拍的部分机位（云 3 张、风场 1 张、植被 1 张）。没有在真实显卡上测帧率，没有连拍检查闪烁，也没有跑 `npm run check`。“该怎么改”里除注明“已试”的以外，都没有试过。

本轮在 `1de0cf96` 上补齐了表中标为“已修复”的五项，提交号指各项的最后一次修复。证据和建议保留原文。画质档位的 `scale`（`1e590453`）和植被针叶（`bd36aac6`）沿用既有修复，不在本轮复评范围。

下表的 `clouds/`、`forest/`、`ocean/`、`wind/` 指 `src/cesium/features/` 下的目录。

| 项目 | 结论 | 证据（文件:行） | 该怎么改 |
|---|---|---|---|
| 画质档位 | 不通过 | 1. `src/lib/quality.ts:2-3`：云的 `scale` 在低、中档是 0.2、0.25，改动前统一是 0.5。低档还要乘 `pixelRatio` 0.75，实际只有 0.15。默认档的太空云糊成方块，见 `screenshots/polish/quality/after/standard.jpg`，重拍也一样。<br>2. `docs/upgrade/TASKS.md:124`：帧率 59.9、60.0、60.0 都顶在 60 上限，看不出余量，也没有低档数据。<br>3. 功能里只有云、水、植被读取画质，风场和体渲染切档时粒子数、步数不变。 | 1. `scale` 改为低 0.4、中 0.5、高 0.6，`steps` 先不动；帧率不够时先减 `steps`，不要再降 `scale`。<br>2. `scripts/perf.mjs` 改为记录每帧耗时，三档都测，并加一台中端独显。<br>3. 风场粒子数按档取 4000、8000、14000；体渲染步数也按档取值。 |
| 全球水体 | 已修复 `08d9acd9` | 1. 岸线穿帮：`ocean/shader.ts:43` 和 `:106` 直接用粗糙的水面掩膜决定水陆边界和浅水色，泻湖边缘呈大块锯齿，并铺满一片青色，见 `polish/ocean/after/coast.jpg`。<br>2. 大风没有浪花：`ocean/WaveField.ts:101` 和 `ocean/shader.ts:134-135` 的门槛偏高，风速 18 m/s 时画面里只有零星白点，见 `storm.jpg`。<br>3. 220 米高度仍有成排的平行斜纹，见 `middle.jpg`；`ocean/shader.ts:72` 到 `span` 3.4 才完全淡出 83 米那级波。<br>4. 海天交界是一条硬边，`ocean/shader.ts` 没有随距离融入天空的处理。<br>近景反光和细波可以接受。 | 1. 先给掩膜加噪声再取边界：`m = mask + (grain - 0.5) * 0.3`，`water = smoothstep(0.35, 0.75, m)`；`shallow` 的混色权重 0.75 降到 0.35。<br>2. 风速系数 0.011 提到 0.018；`whitecap` 的门槛 0.38、0.56 降到 0.26、0.46，再用 8 和 18 m/s 对比。<br>3. `visibleB` 改为 `smoothstep(0.4, 2.0, span)`；`createWaves` 的方向散布 1.15 提到 1.5。<br>4. 8 至 40 公里之间把 `color` 逐渐混向 `skyColor(0.0, …)`。 |
| 体积云 | 已修复 `9f351b3f` | 1. 边缘破碎：`clouds/density.ts:74` 和 `:94` 在采样覆盖超过 300 米时关掉侵蚀，而 `clouds/march.ts:89` 把步长的四分之一也算进去。中档只有 48 步，斜看时步长容易超过 1200 米，云边变成光滑圆团；6 万米高度重拍时最明显。<br>2. 日落不暖：`clouds/lighting.ts:45` 在太阳高度正弦 0.26 时已是全白，而验收机位 18.2 时约为 0.25，所以 `sunset.jpg` 里的云是灰白色。<br>3. 时间演化：`clouds/density.ts:21` 的漂移是地心坐标里的固定向量。东经 20° 附近它主要指向天顶，云的纹理会上下流动，不是水平飘。<br>4. 仓库里的 `clouds/after/space.jpg` 左下角有规则点阵，重拍没有复现，原因未查明。<br>自阴影（`lighting.ts:8-11`）和云下透光（`:58-65`）成立；变速不跳位从代码看成立。闪烁未验证。 | 1. 先恢复 `scale` 0.5；`march.ts:89` 的 `dt * 0.25` 改为 `dt * 0.12`；`density.ts:74` 的 90、300 放宽到 150、600。放宽后要检查有没有噪点。<br>2. `smoothstep(-0.05, 0.26, …)` 上限改为 0.45。<br>3. 改成绕地轴旋转采样点：角度为 `u_time * 5.0 / R`，与云量图的平移同向同速。<br>4. 在原来的 Mac 上重拍 `space`，能复现再查深度和瓦片。 |
| 自动植被 | 勉强 | 1. T22 标成已完成（`TASKS.md:36`），但提示词 `prompts/T22-forest.md:25-29` 要求的改动都没有做：`scripts/trees/bake.js:13-14` 仍是 `middle: [0, 5]`，`forest/shaders.ts:62` 仍是 3.1、1.05、1.6，该文件 220 行，超过 200 行上限。所列的两个提交都早于这份提示词。<br>2. 真实度：中景针叶树的叶子像枫叶，整体偏亮偏青，见 `polish/tasks/forest/middle.jpg`。<br>3. 切换细节：`forest/shaders.ts:21` 的过渡带只有 12%，中档近处约 5 米宽，配合 `:48` 的固定网点，同一张图上能看到网纹树。<br>4. 树种：`src/lib/landCover.ts:42` 的针叶比例只看海拔、坡度和成片噪声，影像颜色只影响灌木比例和是否种树。<br>5. 远景树冠之间有黑色碎点，见 `start.jpg`。 | 1. 已试：云杉、松改 `[0, 2]`，橡树改 `[1, 3]`，其余不变，`trees.bin` 为 5,196,164 字节，低于 5 MB；三个系数改为 2.15、0.80、1.15，反照率乘 `(1.08, 0.98, 0.78)`。重拍后林地与山体亮度接近，针叶和阔叶能分开。着色器拆成三个文件。<br>2. 过渡带 0.88 改为 0.72，`Forest.ts` 里同一数值一起改；网点换成蓝噪声。<br>3. `natural` 加一项影像明暗：暗绿处针叶加 0.25，亮绿处减 0.15，并补单元测试。<br>4. 远景贴图的遮挡下限抬到 0.35，减少黑点。 |
| 风场 | 已修复 `b34b4fbe` | 1. 密度：`wind/WindTrails.ts:9` 共 8000 个粒子，默认密度 0.7（`wind/meta.ts:13`），即 5600 个。起始高度 1.1 万公里只能看到约三成地球，画面里约 1800 个，陆地上大片空白。<br>2. 可见性：`wind/shaders.ts:56` 的尾迹淡得快，`:74` 又把弱风压到 0.55，陆地上的蓝线几乎看不见。<br>3. 拉近后变稀：`WindTrails.ts:90` 只在寿命到期时才在新范围重生，最长要等 6.5 秒。<br>方向正确：`src/lib/wind.ts:25-26` 东向和北向分量的符号、纬度修正都对。 | 1. `COUNT` 提到 14000，默认密度改为 0.8；同时测 CPU 每步耗时，超过 2 毫秒就按画质分档。<br>2. 尾迹指数 1.4 降到 1.0，弱风下限 0.55 提到 0.8，最低风速的蓝色提亮。<br>3. 粒子离开 `area` 超过 10% 就提前重生，并随机设置初始寿命，避免同时闪现。<br>4. 起始视角只在朝向镜头的半球撒粒子。 |
| 界面 | 已修复 `c161835c`，后续[视觉重做与截图](#界面重做) | 1. 快捷键失效：`src/App.vue:18` 遇到任何输入框都返回，拖过滑块后焦点留在滑块上，按 H 没反应；`src/ui/FeatureList.vue:31` 的 `/` 同理。`App.vue:19` 只认小写 `h`。<br>2. 加载态只有一行“正在加载…”（`src/ui/Inspector.vue:21`），出错（`:22`）没有重试按钮。<br>3. 窄屏列表占 32vh、面板占 36vh（`App.vue:62-63`），不能收起，844 高的屏幕上地球只露出约 120 像素。<br>4. 规格不齐：版权文字 11px（`App.vue:47`），下拉框高 32 而其他控件高 40，并写死 `#22272e`（`src/ui/ParamControl.vue:53`）；`src/styles/base.css:41` 写死 `#ff925f`。<br>字号 20、14、12 三级和 8px 栅格基本成立，搜索空态和缩略图占位可用。 | 1. 只在文本类输入框里忽略快捷键，滑块、开关、单选不忽略；用 `event.key.toLowerCase()`。<br>2. 加载时按参数个数显示占位行；出错时加“重试”按钮，调用 `lab.open(active.id)`。<br>3. 窄屏默认收起列表，只留标题和搜索；面板加收起按钮，展开上限 36vh。<br>4. 版权文字改 `var(--caption)`，下拉框高度改 `var(--control)`，两个写死的颜色收进 `base.css` 变量。 |
| 缩略图 | 已修复 `a7fcb2af` | 1. 16 张都没有水印和空白，`scripts/thumbs.mjs:19` 和 `:72` 有对应处理。<br>2. 已过期：云、水的缩略图拍于 `6deff37`，植被拍于 `80c6cd1`，之后效果都改过。<br>3. 比例不一致：图是 272×168（`scripts/thumbs.mjs:10`），显示是 72×40（`src/ui/FeatureThumb.vue:21`），上下约裁掉一成。<br>4. 构图：扩散、泛光墙、飞线的主体只占画面中间一小块，底图又暗，缩到 72×40 基本认不出。 | 1. 云、水、植被修完后用 `npm run thumbs -- clouds ocean forest` 重拍。<br>2. 输出改为 288×160，与 72×40 同比例。<br>3. 在 `meta.ts` 加可选的 `thumbView`，扩散、泛光墙、飞线把镜头拉近约一半，让主体占画面六成以上。 |

修改顺序：画质档位的 `scale`、水体岸线、植被 T22、云的日落和漂移、风场密度、界面快捷键，最后重拍缩略图。

## 界面重做

改前为 `b11a66c`，改后为 Geo Lab v0.1.0。`src/styles/base.css` 统一定义间距、字号、圆角、阴影和四级表面色与描边。青绿标识当前选择，蓝色用于辅助图形和滑块渐变。未引入组件库。

- 56 px 顶栏显示项目名、版本和全局画质；切换功能或恢复当前功能的参数不改变画质。
- 功能按组折叠。卡片高 56 px，缩略图 72 × 40 px，标题和副标题分别为 14 和 12 px。搜索跨分块，清空搜索后保留原分组折叠状态。
- 参数浮层使用 20 px 背景模糊，标签在左、数值在右，控件高 40 px。窄屏默认收起列表和参数，同一时间只展开一处。390 × 844 的截图中，两者之间留出 560 px 可操作画面。
- 切换功能时，浮层上移淡入 200 ms，地球缓动飞行 400 ms；系统启用“减少动态效果”时跳过动画。浏览器已检查卡片悬停、快捷键、画质切换、搜索空态和图片加载失败后的功能重试。

`npm run check` 已通过：类型检查、33 个单元测试、生产构建、16 个功能冒烟测试、圈选、跨块切换与登录注册。

同一场景的两次截图使用相同机位与标准画质。桌面为 1440 × 900，窄屏为 390 × 844。全球体积云拉远至视高 16,500 km；时光隧道关闭颜色循环。动态纹理和在线瓦片会随拍摄时间变化，软件渲染的帧率不作性能依据。

| 场景 | 改前 | 改后 |
|---|---|---|
| 全球体积云 | ![全球体积云改前](screenshots/ui/clouds-before.jpg) | ![全球体积云改后](screenshots/ui/clouds-after.jpg) |
| 自动植被 | ![自动植被改前](screenshots/ui/forest-before.jpg) | ![自动植被改后](screenshots/ui/forest-after.jpg) |
| 时光隧道 | ![时光隧道改前](screenshots/ui/time-tunnel-before.jpg) | ![时光隧道改后](screenshots/ui/time-tunnel-after.jpg) |
| 窄屏 · 全球体积云 | ![窄屏改前](screenshots/ui/mobile-before.jpg) | ![窄屏改后](screenshots/ui/mobile-after.jpg) |

---

# 验收清单

每完成一个任务，按下面三步验收。任何一步不通过，就退回修改，不要带着问题做下一个。

## 第一步：自动检查

```bash
npm run check
```

必须退出码为 0。它依次做类型检查、单元测试、打包、逐个功能冒烟测试、圈选交互测试和跨块切换测试。冒烟测试对每个功能检查四件事：

- 能加载完成。
- 控制台没有报错。
- 每个参数取到最小值、最大值或每个选项时，都不报错。
- 退出后场景恢复原样。

如果测试失败，修功能代码。不要改 `scripts/smoke.mjs`、`sceneCensus` 或已有的单元测试来让它通过。

## 第二步：规则检查

在项目根目录运行。这里写的是目前的结果，多出来的每一行都要能说明理由。

```bash
# 只能有一行，在 src/cesium/engine/viewer.ts
grep -rnE "new (Cesium\.)?Viewer\(" src

# 只能有一行，在 src/three/stage.ts
grep -rnE "new WebGLRenderer\(|requestAnimationFrame\(" src

# 目前在这些地方：arc-lines、forest、light-wall、ocean、ripple、drawPolygon
# 新增的行必须在同一文件里用 ctx.onDispose 登记清理
grep -rnE "(primitives|groundPrimitives|postProcessStages|entities|dataSources)\.add\(|addImageryProvider\(|addEventListener\(" src/cesium/features src/cesium/tools src/three/features src/pages

# 应当没有输出
grep -rnE "import \* as (Cesium|THREE|Three)" src
grep -rn "from 'cesium" src/three src/pages src/core src/ui
grep -rn "from 'three" src/cesium src/pages src/core src/ui
grep -rnE "eyJ[A-Za-z0-9_-]{20,}|[?&](tk|key|token)=[A-Za-z0-9]" src
grep -rnE "localhost|http://" src
find src -type f | xargs wc -l | awk '$1>200 && $2!="total"'

# 应当没有输出：超过 5 MB 的文件
find public -size +5M
```

`any` 只允许用在 Cesium 没有提供类型的地方。检查改动里新增的 `any`：

```bash
git diff HEAD~1 -- src | grep -E "^\+.*(as any|: any)"
```

## 第三步：看效果

打开 `.smoke/<功能id>.png`，再用 `npm run dev` 实际操作一遍。

- [ ] 进入功能后不点任何按钮就能看到效果，镜头正对主体。
- [ ] 截图里真的有这个效果。冒烟测试只能证明没报错，不能证明画面正确。
- [ ] 每个参数拖动后，画面有相应变化。
- [ ] 圈选：左键加点，右键闭合，Esc 取消。绘制到一半切换功能，没有残留。
- [ ] 连续快速切换几个功能，最后停在哪个就显示哪个。
- [ ] 读数有单位，数量级合理。
- [ ] 界面文字说的是用户能看到什么，没有实现细节。
- [ ] 没有新增颜色、弹窗或额外的面板。
- [ ] 提示词里的“完成标准”逐条满足。

## 性能

自动测试用软件渲染，帧率没有参考意义。性能要在有独立显卡的电脑上，用 1920×1080 窗口查看状态栏的帧率。

- 普通功能的目标是不低于 50 帧/秒。
- `clouds`、`ocean`、`volume`、`forest` 的目标是不低于 30 帧/秒。

达不到时，先降低采样步数、分辨率或数量的默认值，再考虑改算法。
