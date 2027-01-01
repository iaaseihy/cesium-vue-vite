# 第二批修复：6 项（已写 2 项）

> **未写完：目前只有第 1、2 项可以执行。** 第 3 至 6 项（缩略图机位、泻湖波纹、漫游补树、经纬网格）还没有写，做完第 2 项就停下来报告，不要自行补做。

只做下面写明的项，不重构，不顺手改别的，只在 `upgrade` 分支上工作，不动 `main`。

依据是 `PUSH-100X.md` 执行清单第 1、2、4 条和 `VERIFY-BATCH1.md` 的后续待办。行号按提交 `11b4da8`，做完前一项后可能偏移，以引用的原代码为准。原代码对不上就停下来报告，不要猜。

## 不许做的事

- 不重新烘焙树木，不动 `scripts/trees/` 和 `trees.bin`。
- 不跑完整的 `npm run check`，只跑每项写明的命令。
- 不删除、不隐藏任何已有功能。
- 不改 `scripts/smoke.mjs`，不改 `tests/` 里已有的文件。
- 不动 `src/` 以外的构建配置（`vite.config.ts`、`tsconfig*.json`、`package.json`、锁文件），不新增依赖。
- `scripts/` 里只许改 `perf.mjs`、`shot.mjs`、`thumbs.mjs`。
- 验收不通过时，不许放宽标准、延长超时或屏蔽报错，也不许写“已完成”。

## 开始前

1. 读完 `AGENTS.md`。运行 `git checkout upgrade && git pull --ff-only && git status -s`，有未提交的改动就停下来报告。
2. 没有 `node_modules` 时运行 `npm ci`，没有浏览器时运行 `npx playwright install chromium`。
3. 另开一个终端运行 `npm run dev`，保持 `http://localhost:5173/` 可用。
4. 运行 `mkdir -p .smoke docs/upgrade/screenshots/batch2`。`.smoke/` 不进版本库。

看不了图片就写“画面未确认”，不能写通过。本文的代码片段都没有运行过，以验收结果为准。

## 1. 建立真实耗时基线

**改哪里：** `scripts/perf.mjs` 第 15 至 50 行，结果写进 `docs/upgrade/TASKS.md` 第 141 行“性能复测”之后。

**为什么：** 现在第 32 至 43 行记的是帧间隔，被 60 Hz 刷新率锁住，看不出一帧真正用了多少毫秒。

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

**验收：** 在有真实显卡、装了 Chrome 的机器上运行：

```bash
npm run build && for q in low medium high; do node scripts/perf.mjs $q clouds ocean forest wind; done
```

- 共输出 12 行，每行都有显卡型号，`cpuP95` 和 `gpuP95` 都大于 0。
- `TASKS.md` 新增一张表：功能、档位、缓冲区、帧率、帧间隔、CPU、GPU，并写明显卡型号、系统、浏览器版本、日期、提交号。数字照抄输出。
- 验证报错：临时把扩展名改成 `EXT_none` 再跑一次，应打印“显卡计时扩展不可用”，退出码 1。测完改回。

**失败判定：** 没有报错却出现 0 或空值，或扩展不可用时退出码为 0。最多改 2 次，仍不行就 `git checkout scripts/perf.mjs` 并报告。

**没有真实显卡时：** 脚本会先报“未启用硬件加速”，这是对的，**不许去掉这项检查**。此时提交脚本，`TASKS.md` 写“三档基线待实测：执行环境没有硬件加速”，本项状态写“脚本完成，基线未测”，继续第 2 项。不许估数字。某一档帧率低于 55 时退出码也是 1，那是测量结果，照实记录。

提交说明：`feat(性能基线): 记录 CPU 和 GPU 的真实耗时`

## 2. 拍图超时必须失败

**为什么：** `shot.mjs` 第 30 至 36 行等 60 秒后不管有没有加载完都照拍。上次验收的 `start` 因此地面全黑。`thumbs.mjs` 第 65 行也只提示一句就继续。

**改 `scripts/shot.mjs`：**

1. 顶部加 `const TIMEOUT = 60000`，传进 `page.evaluate`，替换第 31 行的 60000。数值不变。
2. `settle` 的循环结束后，如果连续稳定时间不足 3 秒，就 `throw new Error('地形或影像 60 秒内没有加载完')`。
3. 第 17、18 行除了打印，还要把内容存进 `problems` 数组。**包括 `Failed to load resource`**，断网主要靠它发现。
4. 第 21 行之后：状态不是 `ready` 就抛错，带上 `__lab.message.value`。`viewer.terrainProvider.availability` 为空也抛错“全球地形没有加载”。
5. 每个机位开拍前用 `rmSync(路径, { force: true })` 删掉旧图，免得把旧图当新图。等待结束后 `problems` 不为空就抛错，不截图。
6. 主体包进 `try … finally { await browser.close() }`。错误不要吞掉，让进程以退出码 1 结束。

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
  sed "/^const page = await/a await page.route(url => url.hostname !== 'localhost', route => route.abort())" scripts/$f.mjs > .smoke/$f-offline.mjs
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

**失败判定：** 断网或超时有一次返回 0，或失败后仍写出图片。最多改 3 次，仍不行就还原两个文件并报告，**第 3 至 6 项全部停下**，因为它们的验收靠这两个脚本。正常运行失败时先查网络，允许重跑 2 次，不许过滤报错来换取通过。

提交说明：`fix(截图脚本): 超时和报错时退出，不再产出废图`

## 执行顺序和提交

先做第 1 项，再做第 2 项，一项一个提交。它们是后面各项验收的基础。每一项：

1. 改代码，按该项的“验收”检查。
2. 运行 `git status -s`，确认只有本项的文件。
3. `git add <本项改动的文件>`，用该项写明的提交说明提交，再运行 `git push origin upgrade`。

推送成功后再做下一项。推送被拒就先 `git pull --rebase origin upgrade`，不许强制推送。做完后回复每项的提交号、验收结果和偏离本文的地方。
