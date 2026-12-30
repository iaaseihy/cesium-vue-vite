# 任务清单

每个任务是一份完整的提示词，放在 `prompts/` 下，可以单独复制给 DeepSeek。T01（换成新工程）已经完成。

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
| T22 | [自动植被收尾](prompts/T22-forest.md) | 已完成 |
| T20 | [体积云打磨](prompts/T20-clouds.md) | 已完成 |
| T21 | [全球水体打磨](prompts/T21-ocean.md) | 已完成 |
| T35 | [界面重做](prompts/T35-ui.md) | 已完成 |
| T36 | [功能缩略图](prompts/T36-thumbs.md) | 已完成 |
| T17 | [全球风场](prompts/T17-wind.md) | 已完成 |
| T02 | [建筑分层设色](prompts/T02-building-style.md) | 未开始 |
| T03 | [底图风格](prompts/T03-basemap.md) | 未开始 |
| T04 | [热力图](prompts/T04-heatmap.md) | 未开始 |
| T05 | [道路流光](prompts/T05-road-flow.md) | 未开始 |
| T06 | [区域遮罩](prompts/T06-region-mask.md) | 未开始 |
| T07 | [测量](prompts/T07-measure.md) | 未开始 |
| T08 | [淹没分析](prompts/T08-flood.md) | 未开始 |
| T09 | [可视域](prompts/T09-viewshed.md) | 未开始 |
| T10 | [经纬网和 WMS 图层](prompts/T10-graticule.md) | 未开始 |
| T11 | [漫游](prompts/T11-roam.md) | 未开始 |
| T12 | [公交回放](prompts/T12-bus-replay.md) | 未开始 |
| T13 | [火箭发射](prompts/T13-rocket.md) | 未开始 |
| T14 | [楼层拆解](prompts/T14-floor-explode.md) | 未开始 |
| T15 | [楼层单体化](prompts/T15-floor-pick.md) | 未开始 |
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
| T33 | [闸坝](prompts/T33-dam-twin.md) | 未开始 |
| T34 | [删除旧代码](prompts/T34-cleanup.md) | 未开始 |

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
