# T25 老头环

你在一个 Vue 3 + TypeScript 项目里工作，当前目录就是项目根目录，分支是 `upgrade`，不要动 `main`。只完成下面这一个任务，不要顺手改别的。

## 开始前

1. 完整阅读 `AGENTS.md`，里面的规则必须遵守。
2. 阅读参考功能：`src/three/features/time-tunnel/`。
3. 运行 `git status`，确认没有未提交的改动。有就停下来告诉我。

## 任务

新建目录：`src/three/features/elden-ring/`。`meta.id` 与目录名相同，菜单和路由会自动出现。

标“已实测”的做法在当前版本里跑通过，直接用。标“未实测”的如果走不通，可以换做法，但要在回复里说明原因。
`legacy/` 里的旧代码只用来了解效果和取数据，不要复制它的写法。

- 块：Three.js。分类：`shader`。旧路由：`/eldenRing`。未实测。
- 贴图：`legacy/src/assets/img/eldenRing/ring.png` 复制到 `public/textures/elden-ring/`。
- 不要搬旧的 `Fire.js`，它有 1,058 行，用的是已被删除的接口。用一个平面加一段 `ShaderMaterial`：以贴图亮度作为火源，用两层向上滚动的噪声扰动取样坐标，颜色从白过渡到橙再到黑。
- 环缓慢上下浮动。进入时镜头从远处推近，用 `ctx.onFrame` 实现，不要引入补间动画库。
- 参数：火焰强度、火焰速度、颜色、浮动（开关）。

## 完成标准

- 能认出圆环的形状。
- 火焰向上飘动，没有明显的循环跳变。
- 强度为最小值时只剩圆环。

## 检查和交付

1. 先单独检查：`npm run build && node scripts/smoke.mjs elden-ring`。
2. 再运行 `npm run check`，必须退出码为 0。失败就修功能代码，不要改 `scripts/`、`sceneCensus` 或已有的测试来让它通过。
3. 查看截图 `.smoke/elden-ring.png`，确认真的能看到效果。如果你看不了图片，就在回复里写“画面未确认”，由我来看。
4. 提交到当前分支，不要推送：`git add -A && git commit -m "feat(T25): 添加老头环"`。
5. 回复我：改了哪些文件，检查结果，每条完成标准是否满足，哪些没有验证，有没有偏离任务要求。

遇到没写清又会影响结果的问题，停下来问我，不要猜。
