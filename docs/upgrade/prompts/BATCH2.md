# 第二批修复：7 项

只做下面 7 项，不重构，不顺手改别的，只在 `upgrade` 分支上工作，不动 `main`。

依据是 `PUSH-100X.md` 执行清单第 1 至 4 条、`VERIFY-BATCH1.md` 的后续待办和 `DECISIONS.md`。**不按编号顺序做**，顺序见文末。行号按提交 `11b4da8`，做完前一项后可能偏移，以引用的原代码为准。原代码对不上就停下来报告，不要猜。

## 不许做的事

- 不重新烘焙树木，不动 `scripts/trees/` 和 `trees.bin`。
- 不跑完整的 `npm run check`，只跑每项写明的命令。
- 不删除、不隐藏任何已有功能。
- 不采购，也不接入需要付费的数据、模型或服务。
- 不改 `scripts/smoke.mjs`，不改 `tests/` 里已有的文件。
- 不动 `src/` 以外的构建配置（`vite.config.ts`、`tsconfig*.json`、`package.json`、锁文件），不新增依赖。
- `scripts/` 里只许改 `perf.mjs`、`shot.mjs`、`thumbs.mjs`。
- 验收不通过时，不许放宽标准、延长超时或屏蔽报错，也不许写“已完成”。

## 开始前

1. 读完 `AGENTS.md` 和 `docs/upgrade/DECISIONS.md`。运行 `git checkout upgrade && git pull --ff-only && git status -s`，有未提交的改动就停下来报告。
2. 没有 `node_modules` 时运行 `npm ci`，没有浏览器时运行 `npx playwright install chromium`。
3. 另开一个终端运行 `npm run dev`，保持 `http://localhost:5173/` 可用。
4. 运行 `mkdir -p .smoke docs/upgrade/screenshots/batch2`。`.smoke/` 不进版本库。

看不了图片就写“画面未确认”，不能写通过。本文的数值和代码片段只做过推算和语法检查，没有在画面上试过，以验收结果为准。

## 1. 建立真实耗时基线

**改哪里：** `scripts/perf.mjs` 第 15 至 50 行，结果写进 `docs/upgrade/TASKS.md` 第 141 行“性能复测”。

**为什么：** 现在第 32 至 43 行记的是帧间隔，被 60 Hz 刷新率锁住，看不出一帧真正用了多少毫秒。目标显卡是 RTX 4070（主测）和 RTX 2080 Ti（下限），见 `DECISIONS.md` 决定三。

**怎么改：**

1. 在 `await __lab.open(id, 0)` **之前**取 `const stage = await __lab.getStage('cesium')`，并注册 `scene.preUpdate` 和 `scene.postRender` 监听。顺序不能反：风场和水体在自己的 `preUpdate` 里计算，晚注册就漏算这部分 CPU。用变量 `sampling` 控制是否记录，加载期间为 `false`。
2. 取扩展，取不到就抛错：

```js
const timer = gl.getExtension('EXT_disjoint_timer_query_webgl2')
if (!timer) throw new Error(`显卡计时扩展不可用，无法测 GPU 耗时：${gpu}。请换用支持 EXT_disjoint_timer_query_webgl2 的浏览器或显卡`)
```

3. 每帧计时。查询结果要隔几帧才能取到，不许原地死等：

```js
const cpu = [], gpuTimes = [], pending = []
let sampling = false, began = 0, query
const collect = () => {
  if (gl.getParameter(timer.GPU_DISJOINT_EXT)) { pending.splice(0).forEach(q => gl.deleteQuery(q)); return }
  while (pending.length && gl.getQueryParameter(pending[0], gl.QUERY_RESULT_AVAILABLE)) {
    const done = pending.shift()
    gpuTimes.push(gl.getQueryParameter(done, gl.QUERY_RESULT) / 1e6)
    gl.deleteQuery(done)
  }
}
scene.preUpdate.addEventListener(() => {
  collect()
  if (!sampling) return
  query = gl.createQuery()
  gl.beginQuery(timer.TIME_ELAPSED_EXT, query)
  began = performance.now()
})
scene.postRender.addEventListener(() => {
  if (!query) return
  cpu.push(performance.now() - began)
  gl.endQuery(timer.TIME_ELAPSED_EXT)
  pending.push(query)
  query = undefined
})
```

4. 瓦片加载完后设 `sampling = true`，采样 15 秒再设为 `false`，等 1 秒后再调一次 `collect()`。三组监听在返回或抛错前都要移除，否则会带进下一个功能。
5. 有效 GPU 样本少于 `cpu.length * 0.5`，或全部为 0，就抛错“GPU 计时结果无效”。**不许把缺失值写成 0 或 null。**
6. 输出字段：`id`、`quality`、`gpu`（显卡型号）、`buffer`、`fps`、`gapP95`（原来的 `p95` 改名）、`cpuP95`、`gpuP95`、`samples`。毫秒保留两位小数。原有的软件渲染检查和 `fps < 55` 退出码逻辑保留。
7. 画面尺寸从环境变量 `PERF_SIZE` 读取，默认 `1920x1080`，用于第 9 行的窗口和第 14 行的视口。第 48 行中档的缓冲区检查改为与这个尺寸比较。

**改 `TASKS.md` 第 141 行：** 删掉 Apple M5 的三个帧率，写明“Apple M5 旧数据已作废”，后面加这张表。每张卡每个尺寸 12 行（4 个功能 × 3 档）：

| 显卡（含显存） | 尺寸 | 功能 | 档位 | 帧率 | 帧间隔 P95 | CPU P95 | GPU P95 |
|---|---|---|---|---|---|---|---|
| NVIDIA GeForce RTX 4070，12 GB | 1920×1080 | `clouds` | 低 | 待实测 | 待实测 | 待实测 | 待实测 |
| NVIDIA GeForce RTX 2080 Ti，11 GB | 1920×1080 | `clouds` | 低 | 待实测 | 待实测 | 待实测 | 待实测 |

表下写明系统、显卡驱动、浏览器版本、日期和提交号。浏览器读不到显存，用 `nvidia-smi --query-gpu=name,memory.total,driver_version --format=csv` 查，型号要与脚本输出的一致。

**验收：** 在两张目标显卡的机器上各运行一次，需要装有 Chrome。Windows 用 Git Bash：

```bash
npm run build
for q in low medium high; do node scripts/perf.mjs $q clouds ocean forest wind; done
for q in low medium high; do PERF_SIZE=2560x1440 node scripts/perf.mjs $q clouds ocean forest wind; done   # 只在 RTX 4070 上跑
```

- 每轮输出 12 行，每行都有显卡型号，`cpuP95` 和 `gpuP95` 都大于 0。数字照抄进表，不取整、不挑最好的一次。
- RTX 4070 在 1920×1080 中档的目标是 60 帧，即帧间隔 P95 不超过 16.7 毫秒。没达到就照实记录并标出，这一项只负责测量，不许为了达标改画质。
- 2560×1440 只记录，不设合格线。
- 验证报错：临时把扩展名改成 `EXT_none` 再跑一次，应打印“显卡计时扩展不可用”，退出码 1。测完改回。

**失败判定：** 没有报错却出现 0 或空值，或扩展不可用时退出码为 0。最多改 2 次，仍不行就 `git checkout scripts/perf.mjs` 并报告。帧率低于 55 时退出码也是 1，那是测量结果，不算脚本失败。

**手边没有目标显卡时：** 脚本照常提交，表里对应行保留“待实测”，本项状态写“脚本完成，基线未测”，继续第 2 项。没有硬件加速时脚本会先报“未启用硬件加速”，这是对的，不许去掉这项检查。**不许估数字，也不许用别的显卡代替。**

提交说明：`feat(性能基线): 记录 CPU 和 GPU 的真实耗时`

## 2. 拍图超时必须失败

**为什么：** `shot.mjs` 第 30 至 36 行等 60 秒后不管有没有加载完都照拍。上次验收的 `start` 因此地面全黑。`thumbs.mjs` 第 65 行也只提示一句就继续。

**改 `scripts/shot.mjs`：**

1. 顶部加 `const TIMEOUT = 60000`，传进 `page.evaluate`，替换第 31 行的 60000。数值不变。
2. `settle` 的循环结束后，如果连续稳定时间不足 3 秒，就 `throw new Error('地形或影像 60 秒内没有加载完')`。
3. 第 17、18 行除了打印，还要把内容存进 `problems` 数组。**包括 `Failed to load resource`**，断网主要靠它发现。
4. 第 21 行之后：状态不是 `ready` 就抛错，带上 `__lab.message.value`。`viewer.terrainProvider.availability` 为空也抛错“全球地形没有加载”。
5. 每个机位开拍前用 `rmSync(路径, { force: true })` 删掉旧图，免得把旧图当新图。等待结束后 `problems` 不为空就抛错，不截图。
6. 主体包进 `try … finally { await browser.close() }`。错误不要吞掉，让进程以退出码 1 结束。`chromium.launch(…)`、`const page = await browser.newPage(…)` 和等待 `window.__lab` 的三条语句各自保持单行，后面的验收要用 `sed` 在它们后面插入代码。

**改 `scripts/thumbs.mjs`：**

1. 顶部加 `const TIMEOUT = 150000`，替换第 55 行的 150000。
2. 监听 `console` 的 `error` 和 `pageerror`，存进 `problems`，每个功能开始前清空。
3. 第 65 行改为：没加载完就打印失败原因，`failed++`，`continue`，不写文件。截图前 `problems` 不为空也这样处理。其余功能继续拍，最后退出码为 1（第 93 行已有）。
4. 第 59 行的等待条件加上建筑瓦片，否则 `edge-stage` 会再次拍不到楼：

```js
const { primitives } = scene // 在 evaluate 里取自 __lab.stage.value?.viewer?.scene，可能不存在
const building = () => primitives && Array.from({ length: primitives.length }, (_, i) => primitives.get(i))
  .some(item => item.show !== false && item.tilesLoaded === false)
```

`globe.tilesLoaded` 为 `false` 或 `building()` 为 `true` 时都重置 `since`。Three.js 和页面功能没有 `viewer`，要能照常通过。

**验收：** 用副本模拟断网和超时，本机页面仍可访问：

```bash
echo '[{"name":"start"}]' > .smoke/start.json
for f in shot thumbs; do
  sed "/const page = await/a await page.route(url => url.hostname !== 'localhost', route => route.abort())" scripts/$f.mjs > .smoke/$f-offline.mjs
  sed 's/^const TIMEOUT = .*/const TIMEOUT = 1/' scripts/$f.mjs > .smoke/$f-timeout.mjs
done
for s in offline timeout; do
  node .smoke/shot-$s.mjs ripple .smoke/start.json; echo "shot $s 退出码 $?"
  node .smoke/thumbs-$s.mjs ripple; echo "thumbs $s 退出码 $?"
done
git status -s src
node scripts/shot.mjs ripple .smoke/start.json; echo "正常 退出码 $?"
```

- 前四个退出码都是 1，并打印出原因；`.smoke/ripple-start.png` 没有生成，`src/` 下没有改动。
- 正常运行退出码为 0，图里地面完整，没有黑块。

**失败判定：** 断网或超时有一次返回 0，或失败后仍写出图片。最多改 3 次，仍不行就还原两个文件并报告，**第 3 至 7 项全部停下**，因为它们的验收靠这两个脚本。正常运行失败时先查网络，允许重跑 2 次，不许过滤报错来换取通过。

提交说明：`fix(截图脚本): 超时和报错时退出，不再产出废图`

## 3. 重做缩略图机位

**这一项最后做。** 第 4 至 7 项都会改变画面，先拍就得重拍。

**为什么：** 32 个 Cesium 功能里只有 3 个有专用机位，多数图朝正北、主体偏小。只改镜头和太阳时间，不增加渲染开销。

**改 `scripts/thumbs.mjs`：** `walker`、`fpp-roaming` 每帧重设镜头，`rocket` 默认跟随火箭，第 30 行的 `flyHome` 会被它们盖掉。改为在每次渲染前重新摆好镜头：

1. 第 25 行 `await __lab.open(id, 0)` 之前加：

```js
    window.__unpin?.()
    delete window.__unpin
```

2. 第 30 行整行换成：

```js
    if (id === 'forest') __lab.setParam('hour', 15) // 下午光从镜头背后来，树冠才亮
    if (feature.thumbView) {
      const { camera, scene } = __lab.stage.value.viewer
      const radians = (degrees) => (degrees * Math.PI) / 180
      const { lng, lat, height, heading, pitch } = feature.thumbView
      const pin = () => camera.setView({
        destination: scene.globe.ellipsoid.cartographicToCartesian({ longitude: radians(lng), latitude: radians(lat), height }),
        orientation: { heading: radians(heading), pitch: radians(pitch), roll: 0 },
      })
      window.__unpin = scene.preRender.addEventListener(pin)
      pin()
    }
```

**改各功能的 `meta.ts`：** 在 `view` 下一行加 `thumbView`，值照抄下表。`view` 不动，唯一例外是第 6 项的 `graticule`。已有 `thumbView` 的 `ripple`、`light-wall` 换成新值，`arc-lines` 保持不变。

表中数值按投影公式、公开高程数据算出，没有拍过图。“估算占比”是主体外框占画面的面积。

| 功能 | `thumbView` | 估算占比 |
|---|---|---|
| `city-transit` | `{ lng: 114.37547, lat: 30.48034, height: 1996, heading: 30, pitch: -38 }` | 77% |
| `classification` | `{ lng: -74.01889, lat: 40.71032, height: 655, heading: 60, pitch: -40 }` | 高度 94% |
| `clip` | `{ lng: -74.02222, lat: 40.70525, height: 723, heading: 60, pitch: -40 }` | 70% |
| `flatten` | `{ lng: -74.00278, lat: 40.70525, height: 723, heading: 300, pitch: -40 }` | 70% |
| `edge-stage` | `{ lng: -74.02032, lat: 40.69924, height: 572, heading: 30, pitch: -24 }` | 75% |
| `unreal-bloom` | `{ lng: -74.00468, lat: 40.69924, height: 572, heading: 330, pitch: -24 }` | 75% |
| `cluster` | `{ lng: 120.36, lat: 35.86325, height: 38419, heading: 0, pitch: -50 }` | 85% |
| `region-mask` | `{ lng: 119.17, lat: 28.84388, height: 465356, heading: 0, pitch: -50 }` | 81% |
| `heatmap` | `{ lng: 117.96753, lat: 36.61058, height: 22012, heading: 20, pitch: -48 }` | 76% |
| `label` | `{ lng: 120.13993, lat: 30.21672, height: 2301, heading: 10, pitch: -42 }` | 75% |
| `measure` | `{ lng: 103.6055, lat: 30.99809, height: 1890, heading: 0, pitch: -60 }` | 64% |
| `sightline` | `{ lng: 103.59864, lat: 30.98956, height: 2053, heading: 320, pitch: -32 }` | 67% |
| `flood` | `{ lng: 103.60175, lat: 30.98789, height: 1917, heading: 320, pitch: -30 }` | 78% |
| `fluid` | `{ lng: 103.56152, lat: 30.98101, height: 2705, heading: 40, pitch: -36 }` | 83% |
| `terrain-cut` | `{ lng: 103.61293, lat: 30.99792, height: 1214, heading: 320, pitch: -34 }` | 82% |
| `terrain-analysis` | `{ lng: 103.63084, lat: 30.97963, height: 2548, heading: 320, pitch: -34 }` | 铺满 |
| `light-wall` | `{ lng: 103.61937, lat: 30.99135, height: 1506, heading: 320, pitch: -24 }` | 80% |
| `ripple` | `{ lng: 103.62399, lat: 30.98668, height: 2216, heading: 320, pitch: -36 }` | 86% |
| `forest` | `{ lng: 103.5917, lat: 30.99039, height: 1848, heading: 40, pitch: -34 }` | 79% |
| `radar` | `{ lng: 103.91236, lat: 30.22451, height: 41173, heading: 20, pitch: -36 }` | 83% |
| `volume` | `{ lng: 103.5757, lat: 30.90464, height: 5515, heading: 25, pitch: -20 }` | 73% |
| `dam` | `{ lng: 109.00635, lat: 30.93547, height: 371, heading: 275, pitch: -13 }` | 未估算 |
| `ocean` | `{ lng: 122.9, lat: 24.2, height: 28, heading: 78, pitch: -12 }` | 海面约 83% |
| `clouds` | `{ lng: 122, lat: 12, height: 6000000, heading: 340, pitch: -72 }` | 铺满，上沿留弧形天际 |
| `wind` | `{ lng: 138, lat: 8, height: 4500000, heading: 335, pitch: -68 }` | 铺满，上沿留弧形天际 |
| `graticule` | `{ lng: 108, lat: 15, height: 3500000, heading: 15, pitch: -65 }` | 铺满，间隔 5° |
| `compare` | `{ lng: 116.391, lat: 39.905, height: 6000, heading: 0, pitch: -90 }` | 铺满，平面图保持俯视 |
| `wms` | `{ lng: 8.2, lat: 45.98, height: 120000, heading: 0, pitch: -60 }` | 铺满 |
| `walker` | `{ lng: 103.605988, lat: 31.004961, height: 地面 + 1.9, heading: 15, pitch: -11 }` | 人物高度 61% |
| `fpp-roaming` | `{ lng: 103.60532, lat: 31.0051, height: 地面 + 92, heading: 50, pitch: -50 }` | 62% |
| `rocket` | `{ lng: 104.199896, lat: 30.394763, height: 地面 + 174.4, heading: 18, pitch: -11 }` | 箭体高度 62% |

最后三个离地太近，高度要先量。把下面的脚本存为 `.smoke/ground.mjs`（不提交）并运行，把打印的“地面”代入，保留一位小数：

```js
import { chromium } from 'playwright'

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: 1080, height: 600 } })
page.setDefaultTimeout(300000)
await page.goto('http://localhost:5173/')
await page.waitForFunction(() => window.__lab)
for (const [id, lng, lat] of [['walker', 103.606, 31.005], ['fpp-roaming', 103.606, 31.005], ['rocket', 104.200403, 30.396231]]) {
  const ground = await page.evaluate(async ({ id, lng, lat }) => {
    await __lab.open(id, 0)
    if (__lab.status.value !== 'ready') throw new Error(`${id}：${__lab.message.value}`)
    const { globe } = __lab.stage.value.viewer.scene
    const end = performance.now() + 150000
    let since = performance.now()
    while (performance.now() - since < 6000) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      if (!globe.tilesLoaded) since = performance.now()
      if (performance.now() > end) throw new Error(`${id}：地形没有加载完`)
    }
    return globe.getHeight({ longitude: lng * Math.PI / 180, latitude: lat * Math.PI / 180, height: 0 })
  }, { id, lng, lat })
  console.log(id, '地面', ground.toFixed(1))
}
await browser.close()
```

**验收：** 先运行 `mkdir -p .smoke/thumbs-before && for f in src/*/features/*/thumb.webp src/pages/*/thumb.webp; do cp "$f" ".smoke/thumbs-before/$(basename "$(dirname "$f")").webp"; done` 留底，再运行 `npm run thumbs`。

- 退出码为 0，34 张全部重新生成，每张不超过 25 KB。
- `grep -L thumbView src/cesium/features/*/meta.ts` 没有输出。
- 逐张打开 `thumb.webp`：主体外框占画面 60% 以上；竖直的主体（`classification`、`walker`、`rocket`）看高度，至少占 60%。
- 主体没有被山或建筑挡住，没有裁掉关键部分，画面里没有黑块。
- `edge-stage` 能看到描边的楼，`walker` 能看到完整人物，`city-transit` 能看到白模和至少 3 条线路，`clip` 能看到挖开的坑。
- 每张写一行结论：功能、主体占比、通过或不通过。不许只写“全部通过”。

因网络报错失败的功能，用 `npm run thumbs -- <id>` 单独重拍，最多 3 次。

**失败判定：** 任何一张不满足上面的条件。每个功能最多调 2 次机位，只许改 `thumbView`：主体偏小就把镜头沿视线拉近 20%，被挡住就把俯仰再压低 8°，并平移经纬度让主体回到中心。两次后仍不通过，这个功能的 `meta.ts` 和 `thumb.webp` 都还原，写进报告；其他功能照常提交。**不许为了达标改功能参数、模型大小或 `view`。**

新旧图的盲选由项目所有者安排，不要自己填胜率。

提交说明：`feat(缩略图): 每个功能使用专用机位并重拍`

## 4. 全球水体：泻湖边缘有梳齿状波纹

**改哪里：** `src/cesium/features/ocean/shader.ts` 第 109 行，`(coastGrain - 0.5) * 0.12` 改为 `(coastGrain - 0.5) * 0.06`，该行其余部分不变。

**为什么：** 细波噪声会推动岸线，幅度 0.12 时，泻湖边缘出现一圈间距接近的白色短纹。幅度减半，岸线的起伏也减半。

**验收：**

```bash
node -e "const fs=require('fs');fs.writeFileSync('.smoke/coast.json',JSON.stringify(JSON.parse(fs.readFileSync('docs/upgrade/shots/ocean.json')).filter(s=>s.name==='coast')))"
node scripts/shot.mjs ocean .smoke/coast.json
```

把 `.smoke/ocean-coast.png` 与 `docs/upgrade/screenshots/batch1/5-ocean-coast.png` 放大对比，泻湖在画面中部，约 x 520 至 940、y 300 至 440：

- 泻湖边缘的梳齿状短纹明显减少，不再连成一圈。
- 泻湖仍是一整片连续水面，海岸的贴岸白浪仍在，没有新的离岸泡沫团。
- 岸线没有台阶状锯齿。0.06 更容易露出掩膜台阶，这一条要重点看。

**不通过时只许再试一步：** 短纹仍连成一圈，就保留 0.06，再把第 152 行的 `surge * 0.52` 改为 `surge * 0.30`，重拍一次。这一步是推测：短纹也可能来自随波起伏的岸浪，没有验证过。

**失败判定：** 出现台阶状锯齿，或试完第二步仍有一条不满足。运行 `git checkout src/cesium/features/ocean/shader.ts`，附截图报告，不提交，继续下一项。

提交说明：`fix(水体岸线): 减轻泻湖边缘的梳齿状波纹`

## 5. 林间漫游：走到后段没有树

**改哪里：** `src/cesium/features/walker/index.ts` 的两处循环，只改 `j` 的范围，循环体不动：

- 第 19 行：`let j = -8; j <= 10; j++` 改为 `let j = -18; j <= 18; j++`。
- 第 28 行：同样改为 `let j = -18; j <= 18; j++`。

**为什么：** 步道从起点前后各伸出 170 米，树只种到前方约 105 米、后方约 83 米。只改第 28 行的补种循环，后段就只有贴着步道的两排树，看不出林子，所以两处都要改。改后前后都种到约 185 米，树从 380 棵增加到 740 棵。

**不许超过 18。** 步行区的高程网格只到 192 米，再往外的地面高度不可靠，树会悬空或埋进土里。

**验收：** 把下面的脚本存为 `.smoke/far.mjs`（不提交），运行 `node .smoke/far.mjs`。软件渲染下人物走得慢，不要缩短超时：

```js
import { chromium } from 'playwright'

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
page.setDefaultTimeout(1800000)
await page.goto('http://localhost:5173/')
await page.waitForFunction(() => window.__lab)
await page.evaluate(() => __lab.open('walker', 0))
await page.waitForFunction(() => document.body.innerText.includes('步行距离'))
await page.evaluate(() => __lab.setParam('speed', 5))
for (const north of [60, 110, 150, 165]) {
  await page.evaluate(() => __lab.setParam('auto', true))
  await page.waitForFunction((north) => Number(document.body.innerText.match(/北 (-?\d+) m/)?.[1]) >= north, north)
  await page.evaluate(async () => {
    __lab.setParam('auto', false)
    const { globe } = __lab.stage.value.viewer.scene
    const end = performance.now() + 120000
    let since = performance.now()
    while (performance.now() - since < 5000) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      if (!globe.tilesLoaded) since = performance.now()
      if (performance.now() > end) throw new Error('地形没有加载完')
    }
  })
  await page.screenshot({ path: `.smoke/walker-north-${north}.png` })
  console.log(north, await page.evaluate(() => document.body.innerText.match(/东 .* m/)[0]))
}
await browser.close()
```

- 60、110、150 米三张图里，步道两侧都有树，能看到树冠，前方还有树。
- 165 米那张至少能看到 2 棵树。这里接近步道终点，前方变稀是正常的。
- 人物完整，没有被树叶挡住；树干底部贴着地面，没有悬空。
- 再运行 `node scripts/shot.mjs walker docs/upgrade/shots/walker.json`，`start` 与 `batch1/4-walker-start.png` 相比，人、树、步道都还在。

**失败判定：** 110 或 150 米任意一张没有树，或树悬空、挡住人物。先确认两处循环都改了，再重拍 1 次；仍不通过就还原 `index.ts` 中本项的改动并报告。不许缩短步道，也不许改高程网格（`fpp-roaming` 共用）。

提交说明：`fix(林间漫游): 树林覆盖整条步道`

## 6. 经纬网格：默认画面只有 3 条清晰纬线

**改哪里：** `src/cesium/features/graticule/meta.ts` 第 6 行，`index.ts` 不动：

```ts
  view: { lng: 112, lat: 25.5, height: 6200000, heading: 0, pitch: -90 },
```

**为什么：** 只抬高视高不够。按投影推算，中心留在北纬 33° 时，从 5,300 公里抬到 6,300 公里，完整的纬线始终是 20°、30°、40° 三条；再高，间隔就跳到 15°，线反而更少。调低密度也会让间隔变大。所以要同时把中心南移。

1280×720 画面里没被界面挡住的区域约为 x 312 至 968、y 56 至 664。改后推算：

| 线 | 位置 |
|---|---|
| 40°N、30°N、20°N、10°N | y 约 69 至 84、250 至 271、441 至 469、619 至 653 |
| 100°E、110°E、120°E、130°E | 从上到下贯穿 |

**验收：** `node scripts/shot.mjs graticule docs/upgrade/shots/graticule.json`

- `start`：面板“角度间隔”为 10°。在左侧列表和右侧面板之间，10°N、20°N、30°N、40°N 四条纬线和 100°E 至 130°E 四条经线都完整可见。
- 中国仍在画面里，标注没有浮在地球轮廓外。
- `near`：“角度间隔”仍为 1°，网格铺满。
- `npx vitest run tests/graticule.test.ts tests/graticuleSpan.test.ts` 全部通过。

**不通过时只许再试一组：** 10°N 被底部状态栏压住，就把 `lat` 改为 25，重拍一次。

**失败判定：** 间隔不是 10°，或经线、纬线任意一种少于 4 条完整可见。试完备选仍不通过就还原 `meta.ts` 并报告。不许改 `src/lib/graticule.ts`、`density` 默认值或界面布局。

提交说明：`fix(经纬网格): 默认画面显示四条纬线`

## 7. 林间漫游：所有设备默认使用 Xbot

**为什么：** 支持 WebGPU 的新设备看到的是 18 个椭球拼的小人（约 4,032 面），旧设备反而看到 49,112 面、有骨骼动作的 Xbot。依据 `docs/upgrade/DECISIONS.md` 决定一。

**怎么判断走哪条路：** 不再检查浏览器是否支持 WebGPU，只看 `Xbot.glb` 是否加载成功。

| 情况 | 显示 | 面板“角色渲染” |
|---|---|---|
| `Xbot.glb` 加载成功 | Xbot | Xbot |
| 加载失败，浏览器支持 WebGPU | 椭球小人 | 简化人物 |
| 加载失败，也不支持 WebGPU | 报错，提示重试 | 无 |

**改 `src/cesium/features/walker/index.ts`：**

1. 第 45 至 48 行整段换成：

```ts
  let xbot: Model | undefined
  try {
    xbot = ctx.addPrimitive(await ctx.guard(
      Model.fromGltfAsync({ url: '/data/models/Xbot.glb', modelMatrix: local }), m => m.destroy()))
  } catch (error) {
    if (ctx.disposed) throw error
  }
  // 椭球小人只在模型文件加载失败时兜底。
  const hiker = xbot ? undefined : await ctx.guard(createHiker(ctx).catch(() => undefined))
  if (!xbot && !hiker) throw new Error('人物模型没有加载成功，请检查网络后重试')
```

`if (ctx.disposed) throw error` 不能省：用户中途切走时，这里抛出的是取消信号，不是加载失败。

2. `walk.onStep` 里，从 `const model = …`（第 59 行）到 `if (fallback.ready && …)` 代码块结束（第 71 行）换成：

```ts
    if (!xbot) {
      const model = Transforms.headingPitchRollToFixedFrame(position, forward)
      params.renderer = hiker!(model, moving ? Math.sin(phase) : 0) ? '简化人物' : '已中断，请重新打开功能'
      return
    }
    params.renderer = 'Xbot'
    forward.heading -= Math.PI / 2
    xbot.modelMatrix = Transforms.headingPitchRollToFixedFrame(position, forward)
    const name = moving ? (params.speed > 3 ? 'run' : 'walk') : 'idle'
    if (xbot.ready && previous !== name) {
      xbot.activeAnimations.removeAll()
      xbot.activeAnimations.add({ name, loop: ModelAnimationLoop.REPEAT })
      previous = name
    }
```

**改 `src/cesium/features/walker/meta.ts` 第 5 行：** 删掉“设备不支持 WebGPU 时自动使用本地角色模型。”，其余文字不变。

`hiker.ts` 和 `Xbot.glb` 都不改。

**验收：**

```bash
sed "/const page = await/a await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'gpu', { get: () => undefined }))" scripts/shot.mjs > .smoke/shot-nogpu.mjs
sed -e "s/args: \[/args: ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', /" \
    -e "/await page.waitForFunction(() => window.__lab/a console.log('WebGPU 适配器', await page.evaluate(async () => Boolean(await navigator.gpu?.requestAdapter())))" scripts/shot.mjs > .smoke/shot-gpu.mjs
for m in nogpu gpu; do
  node .smoke/shot-$m.mjs walker docs/upgrade/shots/walker.json; echo "$m 退出码 $?"
  mkdir -p .smoke/$m && mv .smoke/walker-{start,walk,run}.png .smoke/$m/
done
```

再把下面的脚本存为 `.smoke/hero.mjs`（不提交），运行 `node .smoke/hero.mjs`。它先量两张 `start` 里的人物高度，再模拟模型加载失败：

```js
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader'] })
const blank = await browser.newPage()
const heights = []
for (const mode of ['nogpu', 'gpu']) {
  heights.push(await blank.evaluate(async (source) => {
    const image = new Image()
    image.src = source
    await image.decode()
    const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height })
    const context = canvas.getContext('2d')
    context.drawImage(image, 0, 0)
    const rows = []
    for (let y = 0; y < image.height; y++) {
      const { data } = context.getImageData(540, y, 200, 1)
      let red = 0
      for (let i = 0; i < data.length; i += 4) if (data[i] > 60 && data[i] > 1.35 * data[i + 1] && data[i] > 1.25 * data[i + 2]) red++
      if (red >= 4) rows.push(y)
    }
    return rows.at(-1) - rows[0] + 1
  }, `data:image/png;base64,${readFileSync(`.smoke/${mode}/walker-start.png`).toString('base64')}`))
}
console.log('人物高度', heights, '相差', `${(Math.abs(heights[0] - heights[1]) / heights[0] * 100).toFixed(1)}%`)

for (const gpu of [true, false]) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.setDefaultTimeout(300000)
  if (!gpu) await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'gpu', { get: () => undefined }))
  await page.route('**/Xbot.glb', (route) => route.abort())
  await page.goto('http://localhost:5173/')
  await page.waitForFunction(() => window.__lab)
  await page.evaluate(() => __lab.open('walker', 0))
  await page.waitForTimeout(8000)
  console.log('模型加载失败', { gpu }, await page.evaluate(() => `${__lab.status.value} ${__lab.message.value} ${document.body.innerText.match(/角色渲染\s*(.*)/)?.[1] ?? ''}`))
  await page.screenshot({ path: `.smoke/walker-broken-${gpu ? 'gpu' : 'nogpu'}.png` })
  await page.close()
}
await browser.close()
```

- `gpu` 一组打印“WebGPU 适配器 true”，两组退出码都是 0。
- 两组的 `start` 都是同一个 Xbot，人物高度相差小于 5%。`batch1/4-walker-start.png` 用同样方法量得 308 像素，可作参照。
- 两组的 `start`、`walk`、`run` 分别是站立、迈步、跑动，四肢连贯，没有躺倒、拉伸或散架，画面里没有第二个人物。
- 模型加载失败：`gpu: true` 时状态为 `ready`，显示“简化人物”；`gpu: false` 时状态为 `error`，提示“人物模型没有加载成功，请检查网络后重试”。
- 漫游时切到其他功能再切回来，不报错，人物正常。

**“WebGPU 适配器”为 `false` 时：** 这台机器没有测到 WebGPU。换有显卡的 Chrome 重跑；换不了就写“有 WebGPU 的情况未验证”，代码照常提交，不许写通过。

**失败判定：** 高度相差达到 5%，动作不对，出现两个人物，或加载失败时没有兜底和提示。最多改 2 次，仍不通过就还原 `walker/index.ts` 和 `meta.ts` 并报告。不许用缩放模型来凑高度。

提交说明：`feat(林间漫游): 所有设备默认使用 Xbot`

## 执行顺序和提交

按 **1 → 2 → 7 → 5 → 4 → 6 → 3** 的顺序做，一项一个提交。

- 第 1、2 项必须先做，后面的验收靠它们。
- 第 7 项在第 5 项前，两项改同一个文件，第 5 项还要看人物是否完整。第 7 项不改第 19、28 行，所以第 5 项的行号不变。
- 第 3 项最后做，缩略图要拍到前面各项的最终画面。

每一项：

1. 改代码，按该项的“验收”检查。
2. 改了 `src/` 就运行 `npm run typecheck`，退出码必须为 0。
3. 把该项的改后截图复制到 `docs/upgrade/screenshots/batch2/`，文件名前加项号，例如 `5-walker-north-150.png`。第 1、2 项没有截图，把脚本输出写进回复。第 3 项的 `thumb.webp` 本身就是证据，不用另存。
4. 运行 `git status -s`，确认只有本项的文件，再提交并推送：

```bash
git add <本项改动的文件和截图>
git commit -m "<该项写明的提交说明>"
git push origin upgrade
```

推送成功后再做下一项。推送被拒就先 `git pull --rebase origin upgrade`，不许强制推送。某一项失败并还原后，除第 2 项外，继续做下一项。

全部做完后回复：每项的提交号、验收结果（通过、失败、未验证或画面未确认）、截图路径、两张目标显卡的基线是否都已测出，以及偏离本文的地方。

## 不在本批范围内

树木和粒子的架构改造、波浪傅里叶变换、云的时间重投影、组合场景、后处理链、程序化立面都排在后续批次，等两张目标显卡的基线测出来再定耗时预算。方向见 `docs/upgrade/DECISIONS.md` 决定二，本批不要提前动手。
