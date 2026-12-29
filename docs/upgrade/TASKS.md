# 任务清单

每个任务是一份完整的提示词，放在 `prompts/` 下，可以单独复制给 DeepSeek。T01（换成新工程）已经完成。

## 怎么用

1. 使用能读写文件、能运行命令的编程工具接入 DeepSeek，并在项目根目录打开。只有网页聊天是不够的，它读不到代码，也跑不了检查。
2. 每次新开一个对话，把一个文件的全部内容发过去。或者直接说：“阅读 `docs/upgrade/prompts/T02-building-style.md` 并照着完成。”
3. 做完按 [REVIEW.md](REVIEW.md) 验收，通过后再发下一个。
4. 不通过时，把失败的输出或你看到的问题发回同一个对话。改了两次还不行，就用 `git reset --hard` 回到上一次提交，新开对话重做。

除了标明前置任务的，其他任务可以调换顺序。不要让两个对话同时改同一个目录。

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
| T12 | [公交回放](prompts/T12-bus-replay.md) | `bus-replay` | 无 |
| T13 | [火箭发射](prompts/T13-rocket.md) | `rocket` | 无 |
| T14 | [楼层拆解](prompts/T14-floor-explode.md) | `floor-explode` | 无 |
| T15 | [楼层单体化](prompts/T15-floor-pick.md) | `floor-pick` | 无 |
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
| T33 | [闸坝](prompts/T33-dam-twin.md) | `dam-twin` | 无 |

## 收尾

| 编号 | 任务 | 功能 id | 前置任务 |
|---|---|---|---|
| T34 | [删除旧代码](prompts/T34-cleanup.md) | 无 | 全部 |
