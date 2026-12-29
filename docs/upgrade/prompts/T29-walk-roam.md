# T29 人物漫游

你在一个 Vue 3 + TypeScript 项目里工作，当前目录就是项目根目录，分支是 `upgrade`，不要动 `main`。只完成下面这一个任务，不要顺手改别的。

## 开始前

1. 完整阅读 `AGENTS.md`，里面的规则必须遵守。
2. 阅读参考功能：`src/three/features/time-tunnel/`。
3. 运行 `git status`，确认没有未提交的改动。有就停下来告诉我。
4. 确认 T28 已经完成。没有完成就停下来告诉我。

## 任务

新建目录：`src/three/features/walk-roam/`。`meta.id` 与目录名相同，菜单和路由会自动出现。

标“已实测”的做法在当前版本里跑通过，直接用。标“未实测”的如果走不通，可以换做法，但要在回复里说明原因。
`legacy/` 里的旧代码只用来了解效果和取数据，不要复制它的写法。

- 块：Three.js。分类：`animation`。旧路由：`/roaming`。未实测。
- 模型与 T28 共用 `public/data/models/Xbot.glb`，没有就复制过去。站立用 `idle`，行走用 `walk`，按名称查找，不要用序号。
- 路线坐标在 `legacy/src/components/views/three/roaming/Roaming.vue` 第 251 至 288 行，每三个数一个点。用 `CatmullRomCurve3(points, false, 'catmullrom', 0)`。
- 位置用 `curve.getPointAt`，按速度乘以每帧时间前进。旧代码每帧重算 30,000 个点，不要照搬。
- 路面箭头不用 `three.path` 库，自己沿曲线生成一条带状网格，写在 `src/lib/ribbon.ts` 并写单元测试。箭头贴图和脚下光环在 `legacy/src/assets/img/roaming/`，复制到 `public/textures/walk-roam/`。
- 参数：视角（自由、跟随）、速度、显示路线（开关）。按钮：开始或暂停、从头开始。

## 完成标准

- 人物朝向前进方向，拐弯平顺。
- 脚步与移动速度大致匹配。
- 暂停时切换到站立动作。

## 检查和交付

1. 先单独检查：`npm run build && node scripts/smoke.mjs walk-roam`。
2. 再运行 `npm run check`，必须退出码为 0。失败就修功能代码，不要改 `scripts/`、`sceneCensus` 或已有的测试来让它通过。
3. 查看截图 `.smoke/walk-roam.png`，确认真的能看到效果。如果你看不了图片，就在回复里写“画面未确认”，由我来看。
4. 提交到当前分支，不要推送：`git add -A && git commit -m "feat(T29): 添加人物漫游"`。
5. 回复我：改了哪些文件，检查结果，每条完成标准是否满足，哪些没有验证，有没有偏离任务要求。

遇到没写清又会影响结果的问题，停下来问我，不要猜。
