# 任务清单

从 T02 起，每个任务的完整提示词都在 `prompts/` 下，可以单独复制给 DeepSeek。进度以[执行顺序](#执行顺序)为准。

## 怎么用

使用能读写文件、能运行命令的编程工具接入 DeepSeek，在项目根目录打开。每个任务新开一个对话，发送下面这段话，每次都一样：

```text
你在项目根目录工作，分支是 upgrade，不要动 main。请完成下一个任务，只做一个。

1. 阅读 AGENTS.md 和 docs/upgrade/TASKS.md。
2. 运行 git status。有未提交的改动就停下来告诉我。
3. 在 TASKS.md 的“执行顺序”表里找第一个状态是“未开始”的任务，把它改成“进行中”。只看这张表，不看提交记录。如果已经有“进行中”的任务，先停下来问我。
4. 告诉我你要做哪个任务，然后完整阅读它的提示词文件，严格照着做，包括里面的检查和提交步骤。
5. 做完后把它的状态改成“已完成”，和代码一起提交。提示词里写的“打勾”就是指这一步。然后停下，不要接着做下一个，不要推送。告诉我改了什么、检查结果、哪些没有验证，以及我应该打开哪个页面、看什么。

T34 会删除旧代码。轮到它时先停下来问我，我同意了再做。
```

做完后按 [REVIEW.md](REVIEW.md) 验收。

- 通过：自己运行 `git push`，再新开对话做下一个。
- 不通过：把看到的问题发回同一个对话，让它修改。
- 想指定任务：把第 3 步换成“做 T25”。标明前置任务的要先做前置任务，其他可以调换顺序。

不要让两个对话同时改同一个目录。

## 执行顺序

按从上到下的顺序做。状态只有三种：已完成、进行中、未开始，只在这张表里维护。

| 编号 | 任务 | 状态 |
|---|---|---|
| T01 | 换成新工程 · `7a6345e` | 已完成 |
| T22 | [自动植被收尾](prompts/T22-forest.md) · [验收](#自然环境验收) | 已完成 |
| T20 | [体积云打磨](prompts/T20-clouds.md) · [验收](#自然环境验收) | 已完成 |
| T21 | [全球水体打磨](prompts/T21-ocean.md) · [验收](#自然环境验收) | 已完成 |
| T35 | [界面重做](prompts/T35-ui.md) · [布局与画质](#界面与画质) | 已完成 |
| T36 | [功能缩略图](prompts/T36-thumbs.md) · [加载态](#界面与画质) | 已完成 |
| T17 | [全球风场](prompts/T17-wind.md) · `a203ca7` | 已完成 |
| T02 | [建筑分层设色](prompts/T02-building-style.md) | 未开始 |
| T03 | [底图风格](prompts/T03-basemap.md) | 未开始 |
| T04 | [3D 热力图](prompts/T04-heatmap.md) · `d4e5a28` · 本轮改为贴地热力柱，不做平面贴图 | 已完成 |
| T05 | [道路流光](prompts/T05-road-flow.md) | 未开始 |
| T06 | [区域遮罩](prompts/T06-region-mask.md) · `c04115a` | 已完成 |
| T07 | [测量](prompts/T07-measure.md) · `645ed86` | 已完成 |
| T08 | [淹没分析](prompts/T08-flood.md) · `d3ef183` | 已完成 |
| T37 | [城市泛光](REVIEW.md#第一批新增功能) · `unreal-bloom` · `45ad1eb` | 已完成 |
| T38 | [气象雷达回波](RESEARCH.md) · `radar` · `929b18f` | 已完成 |
| T39 | 楼栋轮廓与拾取描边 · `edge-stage` · `8e295e9` | 已完成 |
| T40 | 贴地第一人称漫游 · `fpp-roaming` · `1a162b2` | 已完成 |
| T41 | 标注编辑与避让 · `label` · `d1c7c74` | 已完成 |
| T42 | [WebGPU 林间漫游](RESEARCH.md) · `walker` · `d68ce3f` | 已完成 |
| T43 | [山谷水流推演](RESEARCH.md) · `fluid` · `078c1d4` | 已完成 |
| T44 | 两点地形通视 · `sightline` · `580001f` | 已完成 |
| T09 | [扇形可视域](prompts/T09-viewshed.md) | 未开始 |
| T10 | [经纬网和 WMS 图层](prompts/T10-graticule.md) · `369a75c`、`04144b6` | 已完成 |
| T11 | [车辆沿路线漫游](prompts/T11-roam.md) · 不同于 T40 的自由行走 | 未开始 |
| T12 | [公交回放](prompts/T12-bus-replay.md) · 武汉白模城市版 `d0abcd8` | 已完成 |
| T13 | [火箭发射](prompts/T13-rocket.md) · `e6cc88b` | 已完成 |
| T14 | [楼层拆解](prompts/T14-floor-explode.md) | 未开始 |
| T15 | [楼层单体化](prompts/T15-floor-pick.md) · `e38550f` | 已完成 |
| T16 | [天气](prompts/T16-weather.md) | 未开始 |
| T18 | [日照阴影](prompts/T18-sunlight.md) | 未开始 |
| T19 | [矢量瓦片](prompts/T19-vector-tiles.md) | 未开始 |
| T23 | [模型压平](prompts/T23-flatten.md) | 未开始 |
| T24 | [体渲染](prompts/T24-volume.md) | 未开始 |
| T25 | [老头环](prompts/T25-elden-ring.md) | 未开始 |
| T26 | [火焰围栏](prompts/T26-fire-fence.md) | 未开始 |
| T27 | [动画组](prompts/T27-animation-group.md) | 未开始 |
| T28 | [模型动作](prompts/T28-model-action.md) | 未开始 |
| T29 | [人物漫游](prompts/T29-walk-roam.md) | 未开始 |
| T30 | [立体热力曲面](prompts/T30-heat-surface.md) | 未开始 |
| T31 | [数据大屏](prompts/T31-dashboard.md) | 未开始 |
| T32 | [扫码](prompts/T32-qrcode.md) | 未开始 |
| T33 | [闸坝](prompts/T33-dam-twin.md) · `e0be913` · 本轮为本地模型开闸演示，不含外部 DEM 接口 | 已完成 |
| T34 | [删除旧代码](prompts/T34-cleanup.md) | 未开始 |

## 本轮移植边界

[第二批 13 项实拍和操作验证](REVIEW.md#第二批新增功能) · [第一批 5 项](REVIEW.md#第一批新增功能) · [外部项目选型](RESEARCH.md)

- 第二批按清单完成 9 项旧功能、城市交通、贴地角色，以及额外的 GPU 地形水流与两点通视。`classification` 是按设定高度分类，不是 T14 的拆楼动画；`sightline` 不是 T09 的扇形可视域；`fpp-roaming` 不是 T11 的车辆跟拍。
- 公交使用武汉 2017 年历史数据，不是实时车辆服务。水坝和山谷水流仅作演示，未接入实测水文数据。角色使用原创徒步者或仓库的 Xbot，未复刻微信整套河谷、村落和骑乘场景。
- 第一批 T04 按新要求实现 3D 柱体，不包含旧提示词的平面模式；T37 不替代 T02 的全部设色任务。T38 为合成数据，未接入在线观测。
- `dynamicCircle`、`modelClip`、`texture3D`、`trailLineFlyPath` 已有相近入口 `ripple`、`clip`、`volume`、`arc-lines`，不计入新增。

## 第一组：迁移旧功能

| 编号 | 任务 | 功能 id | 前置任务 |
|---|---|---|---|
| T02 | [建筑分层设色](prompts/T02-building-style.md) | `building-style` | 无 |
| T03 | [底图风格](prompts/T03-basemap.md) | `basemap` | 无 |
| T04 | [热力图](prompts/T04-heatmap.md) | `heatmap` | 无 |
| T05 | [道路流光](prompts/T05-road-flow.md) | `road-flow` | 无 |
| T06 | [区域遮罩](prompts/T06-region-mask.md) | `region-mask` | 无 |
| T07 | [测量](prompts/T07-measure.md) | `measure` | 无 |
| T08 | [淹没分析](prompts/T08-flood.md) | `flood` | 无 |
| T09 | [可视域](prompts/T09-viewshed.md) | `viewshed` | 无 |
| T10 | [经纬网和 WMS 图层](prompts/T10-graticule.md) | `graticule`、`wms` | 无 |
| T11 | [漫游](prompts/T11-roam.md) | `roam` | 无 |
| T12 | [公交回放](prompts/T12-bus-replay.md) | `city-transit` | 无 |
| T13 | [火箭发射](prompts/T13-rocket.md) | `rocket` | 无 |
| T14 | [楼层拆解](prompts/T14-floor-explode.md) | `floor-explode` | 无 |
| T15 | [楼层单体化](prompts/T15-floor-pick.md) | `classification` | 无 |
| T16 | [天气](prompts/T16-weather.md) | `weather` | 无 |
| T17 | [全球风场](prompts/T17-wind.md) | `wind` | 无 |

## 第二组：新增功能

| 编号 | 任务 | 功能 id | 前置任务 |
|---|---|---|---|
| T18 | [日照阴影](prompts/T18-sunlight.md) | `sunlight` | 无 |
| T19 | [矢量瓦片](prompts/T19-vector-tiles.md) | `vector-tiles` | 无 |

## 第三组：提升现有功能

| 编号 | 任务 | 功能 id | 前置任务 |
|---|---|---|---|
| T20 | [体积云](prompts/T20-clouds.md) | `clouds` | 无 |
| T21 | [全球水体](prompts/T21-ocean.md) | `ocean` | 无 |
| T22 | [自动植被](prompts/T22-forest.md) | `forest` | 无 |
| T23 | [模型压平](prompts/T23-flatten.md) | `flatten` | 无 |
| T24 | [体渲染](prompts/T24-volume.md) | `volume` | 无 |

### 自然环境验收

状态列记录实现进度。以下是人工看图和操作时的验收标准，不以冒烟通过代替观感判断。

- **T20 体积云**（`6558620`）：[五个机位·前](screenshots/polish/clouds/before) / [后](screenshots/polish/clouds/after)。从太空、云顶到云中、云下，云量应连续；云顶有高低差，云边有大小两级卷曲，无均匀颗粒。云下可辨自阴影、透光和独立云块。日落时检查明暗层次；调风速时云缓慢演化且不跳位。
- **T21 全球水体**（`25be84b`）：[七个机位·前](screenshots/polish/ocean/before) / [后](screenshots/polish/ocean/after)。28 米近景检查细波滚动，反光带保留波纹、减少纯白。220 米和 5,000 米检查无重复条纹；岸线泡沫有进退、无硬边，大风时浪峰有碎泡。将时间流速设为 0 再恢复，波面应连续。
- **T22 自动植被**（`2427df3`、`d5cd1e4`）：[起始](screenshots/polish/tasks/forest/start.jpg)林地与周边山体亮度接近，[中景](screenshots/polish/tasks/forest/middle.jpg)能分辨针叶和阔叶，[近景](screenshots/polish/tasks/forest/near.jpg)能看清枝叶。拉远时三级细节平滑切换。默认混交林三类数量均应大于零；本次松和云杉 4,987、阔叶 13,336、灌木 3,492，共 21,815 棵。

复拍：先运行 `npm run dev`，再执行 `node scripts/shot.mjs clouds docs/upgrade/shots/clouds.json`。水体和植被把两处 `clouds` 分别替换成 `ocean`、`forest`。原图输出到 `.smoke/`。

### 界面与画质

- **T35/T36**（`268e997`、`6deff37`、`c17a429`）：[桌面前后对比](screenshots/polish/ui) · [移动端前后对比](screenshots/polish/ui-mobile)。标题、正文、辅助文字分别为 20、14、12 px，按 8 px 栅格对齐。缩略图加载和失败时保留 72×40 占位。390×844 下列表和面板可独立滚动，状态栏不盖住版权。
- **三档画质**（`ea58c2d`）：[调整前](screenshots/polish/quality/before/standard.jpg) · [低](screenshots/polish/quality/after/low.jpg) / [中](screenshots/polish/quality/after/standard.jpg) / [高](screenshots/polish/quality/after/high.jpg)。切档不重置镜头，Cesium、Three.js 切换保留选择。中档按原生 1920×1080 验收，不能用低档降分辨率代替。
- **性能复测**：脚本完成，基线未测。Apple M5 旧数据已作废。运行 `npm run build`，用硬件加速的前台 Chrome 执行 `node scripts/perf.mjs medium clouds ocean forest wind`，将 `medium` 分别换成 `low`、`high` 测其余两档。默认 1920×1080，RTX 4070 另设 `PERF_SIZE=2560x1440` 复测三档。起始视角等瓦片加载后各采样 15 秒，帧率单位为 fps，P95 单位为毫秒。RTX 4070 在 1920×1080 中档的目标为 60 fps（帧间隔 P95 ≤ 16.7 毫秒），2560×1440 只记录。

| 显卡（含显存） | 尺寸 | 功能 | 档位 | 帧率 | 帧间隔 P95 | CPU P95 | GPU P95 |
|---|---|---|---|---|---|---|---|
| NVIDIA GeForce RTX 4070，12 GB | 1920×1080 | `clouds` | 低 | 待实测 | 待实测 | 待实测 | 待实测 |
| NVIDIA GeForce RTX 4070，12 GB | 1920×1080 | `ocean` | 低 | 待实测 | 待实测 | 待实测 | 待实测 |
| NVIDIA GeForce RTX 4070，12 GB | 1920×1080 | `forest` | 低 | 待实测 | 待实测 | 待实测 | 待实测 |
| NVIDIA GeForce RTX 4070，12 GB | 1920×1080 | `wind` | 低 | 待实测 | 待实测 | 待实测 | 待实测 |
| NVIDIA GeForce RTX 4070，12 GB | 1920×1080 | `clouds` | 中 | 待实测 | 待实测 | 待实测 | 待实测 |
| NVIDIA GeForce RTX 4070，12 GB | 1920×1080 | `ocean` | 中 | 待实测 | 待实测 | 待实测 | 待实测 |
| NVIDIA GeForce RTX 4070，12 GB | 1920×1080 | `forest` | 中 | 待实测 | 待实测 | 待实测 | 待实测 |
| NVIDIA GeForce RTX 4070，12 GB | 1920×1080 | `wind` | 中 | 待实测 | 待实测 | 待实测 | 待实测 |
| NVIDIA GeForce RTX 4070，12 GB | 1920×1080 | `clouds` | 高 | 待实测 | 待实测 | 待实测 | 待实测 |
| NVIDIA GeForce RTX 4070，12 GB | 1920×1080 | `ocean` | 高 | 待实测 | 待实测 | 待实测 | 待实测 |
| NVIDIA GeForce RTX 4070，12 GB | 1920×1080 | `forest` | 高 | 待实测 | 待实测 | 待实测 | 待实测 |
| NVIDIA GeForce RTX 4070，12 GB | 1920×1080 | `wind` | 高 | 待实测 | 待实测 | 待实测 | 待实测 |
| NVIDIA GeForce RTX 4070，12 GB | 2560×1440 | `clouds` | 低 | 待实测 | 待实测 | 待实测 | 待实测 |
| NVIDIA GeForce RTX 4070，12 GB | 2560×1440 | `ocean` | 低 | 待实测 | 待实测 | 待实测 | 待实测 |
| NVIDIA GeForce RTX 4070，12 GB | 2560×1440 | `forest` | 低 | 待实测 | 待实测 | 待实测 | 待实测 |
| NVIDIA GeForce RTX 4070，12 GB | 2560×1440 | `wind` | 低 | 待实测 | 待实测 | 待实测 | 待实测 |
| NVIDIA GeForce RTX 4070，12 GB | 2560×1440 | `clouds` | 中 | 待实测 | 待实测 | 待实测 | 待实测 |
| NVIDIA GeForce RTX 4070，12 GB | 2560×1440 | `ocean` | 中 | 待实测 | 待实测 | 待实测 | 待实测 |
| NVIDIA GeForce RTX 4070，12 GB | 2560×1440 | `forest` | 中 | 待实测 | 待实测 | 待实测 | 待实测 |
| NVIDIA GeForce RTX 4070，12 GB | 2560×1440 | `wind` | 中 | 待实测 | 待实测 | 待实测 | 待实测 |
| NVIDIA GeForce RTX 4070，12 GB | 2560×1440 | `clouds` | 高 | 待实测 | 待实测 | 待实测 | 待实测 |
| NVIDIA GeForce RTX 4070，12 GB | 2560×1440 | `ocean` | 高 | 待实测 | 待实测 | 待实测 | 待实测 |
| NVIDIA GeForce RTX 4070，12 GB | 2560×1440 | `forest` | 高 | 待实测 | 待实测 | 待实测 | 待实测 |
| NVIDIA GeForce RTX 4070，12 GB | 2560×1440 | `wind` | 高 | 待实测 | 待实测 | 待实测 | 待实测 |
| NVIDIA GeForce RTX 2080 Ti，11 GB | 1920×1080 | `clouds` | 低 | 待实测 | 待实测 | 待实测 | 待实测 |
| NVIDIA GeForce RTX 2080 Ti，11 GB | 1920×1080 | `ocean` | 低 | 待实测 | 待实测 | 待实测 | 待实测 |
| NVIDIA GeForce RTX 2080 Ti，11 GB | 1920×1080 | `forest` | 低 | 待实测 | 待实测 | 待实测 | 待实测 |
| NVIDIA GeForce RTX 2080 Ti，11 GB | 1920×1080 | `wind` | 低 | 待实测 | 待实测 | 待实测 | 待实测 |
| NVIDIA GeForce RTX 2080 Ti，11 GB | 1920×1080 | `clouds` | 中 | 待实测 | 待实测 | 待实测 | 待实测 |
| NVIDIA GeForce RTX 2080 Ti，11 GB | 1920×1080 | `ocean` | 中 | 待实测 | 待实测 | 待实测 | 待实测 |
| NVIDIA GeForce RTX 2080 Ti，11 GB | 1920×1080 | `forest` | 中 | 待实测 | 待实测 | 待实测 | 待实测 |
| NVIDIA GeForce RTX 2080 Ti，11 GB | 1920×1080 | `wind` | 中 | 待实测 | 待实测 | 待实测 | 待实测 |
| NVIDIA GeForce RTX 2080 Ti，11 GB | 1920×1080 | `clouds` | 高 | 待实测 | 待实测 | 待实测 | 待实测 |
| NVIDIA GeForce RTX 2080 Ti，11 GB | 1920×1080 | `ocean` | 高 | 待实测 | 待实测 | 待实测 | 待实测 |
| NVIDIA GeForce RTX 2080 Ti，11 GB | 1920×1080 | `forest` | 高 | 待实测 | 待实测 | 待实测 | 待实测 |
| NVIDIA GeForce RTX 2080 Ti，11 GB | 1920×1080 | `wind` | 高 | 待实测 | 待实测 | 待实测 | 待实测 |

实测环境（用 `nvidia-smi --query-gpu=name,memory.total,driver_version --format=csv` 核对型号、显存和驱动）：

- RTX 4070：系统、显卡驱动、Chrome 版本、日期、提交号均待实测时填写。
- RTX 2080 Ti：系统、显卡驱动、Chrome 版本、日期、提交号均待实测时填写。

## 第四组：Three.js

| 编号 | 任务 | 功能 id | 前置任务 |
|---|---|---|---|
| T25 | [老头环](prompts/T25-elden-ring.md) | `elden-ring` | 无 |
| T26 | [火焰围栏](prompts/T26-fire-fence.md) | `fire-fence` | 无 |
| T27 | [动画组](prompts/T27-animation-group.md) | `animation-group` | 无 |
| T28 | [模型动作](prompts/T28-model-action.md) | `model-action` | 无 |
| T29 | [人物漫游](prompts/T29-walk-roam.md) | `walk-roam` | T28 |
| T30 | [立体热力曲面](prompts/T30-heat-surface.md) | `heat-surface` | T04 |

## 第五组：通用能力

| 编号 | 任务 | 功能 id | 前置任务 |
|---|---|---|---|
| T31 | [数据大屏](prompts/T31-dashboard.md) | `dashboard` | 无 |
| T32 | [扫码](prompts/T32-qrcode.md) | `qrcode` | 无 |

## 第六组：数字孪生

| 编号 | 任务 | 功能 id | 前置任务 |
|---|---|---|---|
| T33 | [闸坝](prompts/T33-dam-twin.md) | `dam` | 无 |

## 收尾

| 编号 | 任务 | 功能 id | 前置任务 |
|---|---|---|---|
| T34 | [删除旧代码](prompts/T34-cleanup.md) | 无 | 全部 |
