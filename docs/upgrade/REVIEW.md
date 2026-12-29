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
