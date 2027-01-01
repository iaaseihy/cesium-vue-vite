# 第一批修复：5 项

只修下面 5 项，不重构，不顺手改别的，只在 `upgrade` 分支上工作，不动 `main`。

依据是 `docs/upgrade/VERIFY.md` 第 4 节第 1 至 5 条。行号按提交 `990f2e0`，做完前一项后行号可能偏移一两行，以引用的原代码为准。原代码对不上就停下来报告，不要猜。

## 不许做的事

- 不重新烘焙树木，不动 `scripts/trees/` 和 `trees.bin`。
- 不跑完整的 `npm run check`，只跑每项写明的命令。
- 不删除、不隐藏任何已有功能。
- 不改 `scripts/smoke.mjs`，不改 `tests/` 里已有的文件。新单测放新文件。
- 不新增依赖，不改本文没有点名的参数。
- 验收不通过时，不许放宽标准，也不许写“已完成”。

## 开始前

1. 读完 `AGENTS.md`。运行 `git checkout upgrade && git pull --ff-only && git status -s`，有未提交的改动就停下来报告。
2. 没有 `node_modules` 时运行 `npm ci`，没有浏览器时运行 `npx playwright install chromium`。
3. 另开一个终端运行 `npm run dev`，保持 `http://localhost:5173/` 可用。
4. 准备验收用的文件，`.smoke/` 不进版本库：

```bash
mkdir -p .smoke docs/upgrade/screenshots/batch1
echo '[{"name":"start"},{"name":"walk","params":{"auto":true,"speed":2}},{"name":"run","params":{"speed":4}}]' > docs/upgrade/shots/walker.json
echo '[{"name":"start","ui":true},{"name":"near","lng":112,"lat":33,"height":800000,"pitch":-90,"ui":true}]' > docs/upgrade/shots/graticule.json
node -e "const fs=require('fs');fs.writeFileSync('.smoke/coast.json',JSON.stringify(JSON.parse(fs.readFileSync('docs/upgrade/shots/ocean.json')).filter(s=>s.name==='coast')))"
# 关掉 WebGPU 的截图脚本，用来检查降级角色
sed "/const page = await/a await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'gpu', { get: () => undefined }))" scripts/shot.mjs > .smoke/shot-nogpu.mjs
```

5. 改代码前先拍一组，留作对比：

```bash
node .smoke/shot-nogpu.mjs walker docs/upgrade/shots/walker.json
node scripts/shot.mjs graticule docs/upgrade/shots/graticule.json
node scripts/shot.mjs ocean .smoke/coast.json
mkdir -p .smoke/before && mv .smoke/*.png .smoke/before/
```

软件渲染很慢，不要缩短等待时间。脚本打印“页面报错”或“控制台报错”，或状态不是 `ready`，该项直接判失败。看不了图片就写“画面未确认”，不能写通过。

## 1. 林间漫游：没有 WebGPU 时看不到人

**改哪里：** 只替换 `public/data/models/Xbot.glb`，不改 `src/`。

**为什么：** 模型的 `Armature` 节点带 0.01 缩放。Cesium 计算蒙皮时用 `Matrix4.inverseTransformation` 求节点的逆矩阵，这个函数不适用于带缩放的矩阵，推断人物因此被缩得极小。这是读源码得出的推断，没有在画面上验证。

VERIFY.md 写的“把缩放烘进顶点”不准确：顶点已经是米制，身高约 1.8 米，**顶点不要动**。要处理的是骨骼平移、逆绑定矩阵和动画的平移轨道。

**怎么改：** 把下面的脚本存为 `.smoke/bake-xbot.mjs`，不提交：

```js
import { readFileSync, writeFileSync } from 'node:fs'

const [source, target] = process.argv.slice(2)
const glb = readFileSync(source)
const jsonLength = glb.readUInt32LE(12)
const gltf = JSON.parse(glb.toString('utf8', 20, 20 + jsonLength))
const bin = Buffer.from(glb.subarray(20 + jsonLength + 8))
const armature = gltf.nodes.find(node => node.name === 'Armature')
if (!armature?.scale) throw new Error('Armature 没有缩放，模型已经处理过，不要重复执行')
const factor = armature.scale[0]

const scaleAccessor = (index, width) => {
  const accessor = gltf.accessors[index], view = gltf.bufferViews[accessor.bufferView]
  const start = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0)
  for (let i = 0; i < accessor.count; i++) for (let k = 0; k < width; k++) {
    if (k % 4 === 3) continue
    const at = start + (i * width + k) * 4
    bin.writeFloatLE(bin.readFloatLE(at) * factor, at)
  }
}

delete armature.scale
const joints = new Set(gltf.skins.flatMap(skin => skin.joints))
for (const joint of joints) {
  const node = gltf.nodes[joint]
  if (node.translation) node.translation = node.translation.map(value => value * factor)
}
for (const index of new Set(gltf.skins.map(skin => skin.inverseBindMatrices))) scaleAccessor(index, 16)
const moves = new Set(gltf.animations.flatMap(animation => animation.channels
  .filter(channel => channel.target.path === 'translation' && joints.has(channel.target.node))
  .map(channel => animation.samplers[channel.sampler].output)))
for (const index of moves) scaleAccessor(index, 3)

let json = Buffer.from(JSON.stringify(gltf))
json = Buffer.concat([json, Buffer.alloc((4 - json.length % 4) % 4, 0x20)])
const head = Buffer.alloc(20)
head.write('glTF', 0)
head.writeUInt32LE(2, 4)
head.writeUInt32LE(28 + json.length + bin.length, 8)
head.writeUInt32LE(json.length, 12)
head.write('JSON', 16)
const binHead = Buffer.alloc(8)
binHead.writeUInt32LE(bin.length, 0)
binHead.write('BIN\0', 4)
writeFileSync(target, Buffer.concat([head, json, binHead, bin]))
console.log(`已写入 ${target}，缩放 ${factor}，骨骼 ${joints.size}，平移轨道 ${moves.size}`)
```

```bash
node .smoke/bake-xbot.mjs public/data/models/Xbot.glb .smoke/Xbot.glb && mv .smoke/Xbot.glb public/data/models/Xbot.glb
```

应打印“骨骼 67，平移轨道 469”，新文件 2,930,080 字节。脚本已在副本上跑过：静止、`idle`、`walk`、`run` 共 5 个姿势，处理前后的骨骼矩阵相差不到 0.000001。

**验收：** `node .smoke/shot-nogpu.mjs walker docs/upgrade/shots/walker.json`

- `start`、`walk`、`run` 三张图里都有完整人物，高度至少占画面的 20%（720 像素高的图里至少 144 像素）。
- 人物背对镜头，脚踩在地面上，没有躺倒、拉伸或散架。
- `walk` 和 `run` 的四肢姿势与 `start` 不同。

**失败判定：** 任意一张看不到人，或人物高度不足 144 像素。此时用 `git checkout public/data/models/Xbot.glb` 还原，报告现象，继续第 2 项。不要改用放大模型、换模型等办法。

提交说明：`fix(核查-漫游角色): 没有 WebGPU 时也能看到人物`

## 2. 经纬网格：默认间隔太大，标注跑到背面

**为什么：** `computeViewRectangle()` 在 5,300 公里高度返回整个地球，间隔因此跳到 45°，标注也以 0°, 0° 为中心。改为由视高和视场角计算跨度，以镜头正下方为中心。

**改 `src/lib/graticule.ts`：** 保留现有两个函数，在文件末尾追加：

```ts
const DEGREES = 180 / Math.PI
const EARTH_RADIUS = 6371000

/** 镜头到地平线的地心角，单位度。 */
export function horizonAngle(height: number) {
  return Math.acos(EARTH_RADIUS / (EARTH_RADIUS + Math.max(height, 1))) * DEGREES
}

/** 垂直俯视时画面横跨的地心角，单位度。fov 为弧度。 */
export function viewSpan(height: number, fov: number) {
  const k = (EARTH_RADIUS + Math.max(height, 1)) / EARTH_RADIUS * Math.sin(fov / 2)
  return k < 1 ? 2 * (Math.asin(k) - fov / 2) * DEGREES : 2 * horizonAngle(height)
}

/** 两点的地心角，单位度。 */
export function arcBetween(lng1: number, lat1: number, lng2: number, lat2: number) {
  const a = lat1 / DEGREES, b = lat2 / DEGREES
  const cos = Math.sin(a) * Math.sin(b) + Math.cos(a) * Math.cos(b) * Math.cos((lng2 - lng1) / DEGREES)
  return Math.acos(Math.min(1, Math.max(-1, cos))) * DEGREES
}
```

**改 `src/cesium/features/graticule/index.ts`：**

1. 第 1 行的导入去掉 `Rectangle`，加上 `type PerspectiveFrustum`。第 3 行改为 `import { angleLabel, arcBetween, gridStep, horizonAngle, viewSpan } from '@/lib/graticule'`。
2. `update` 开头，从 `const rect = camera.computeViewRectangle()` 到 `const key = [...]` 这一段（第 13 至 21 行）整段换成：

```ts
    const { longitude, latitude, height } = camera.positionCartographic
    const lng = C.toDegrees(longitude), lat = C.toDegrees(latitude)
    const horizon = horizonAngle(height)
    const step = gridStep(viewSpan(height, (camera.frustum as PerspectiveFrustum).fov!), params.density)
    // 多画出画面一段，镜头倾斜时前方仍有网格。
    const reach = 18 * step, around = Math.min(horizon, reach)
    const column = Math.floor(lng / step), row = Math.floor(lat / step)
    const half = Math.ceil(Math.min(180, reach) / step)
    const left = column - half, right = left + Math.min(2 * half + 1, 360 / step)
    const bottom = Math.max(Math.floor((lat - around) / step), Math.ceil(-89.999 / step))
    const top = Math.min(Math.ceil((lat + around) / step), Math.floor(89.999 / step))
    const key = [left, right, bottom, top, column, row, step, params.color, params.labels].join()
```

3. 画线的两个循环（第 39 至 46 行）换成：

```ts
    const facing = (i: number, j: number) => arcBetween(i * step, j * step, lng, lat) < horizon
    for (let i = left; i <= right; i++) {
      line([point(i, bottom), point(i, top)])
      if (i < left + 360 / step && facing(i, row + 0.5)) label(point(i, row + 0.5), i, false)
    }
    for (let j = bottom; j <= top; j++) {
      line(Array.from({ length: right - left + 1 }, (_, i) => point(left + i, j)))
      if (facing(column + 0.5, j)) label(point(column + 0.5, j), j, true)
    }
```

其余代码不动，包括 `ctx.listen`、鼠标读数和 `meta.ts`。

**新建 `tests/graticuleSpan.test.ts`**，不要改已有的 `tests/graticule.test.ts`：

```ts
import { expect, it } from 'vitest'
import { arcBetween, gridStep, horizonAngle, viewSpan } from '@/lib/graticule'

const fov = Math.PI / 3

it('默认视高的跨度约 73°，间隔 10°', () => {
  const span = viewSpan(5_300_000, fov)
  expect(span).toBeCloseTo(72.68, 1)
  expect(gridStep(span, 11)).toBe(10)
})
it('整个地球入画时，跨度等于两侧地平线之间的角度', () => {
  expect(viewSpan(12_000_000, fov)).toBeCloseTo(2 * horizonAngle(12_000_000))
})
it('跨日期变更线的地心角取短边', () => {
  expect(arcBetween(170, 0, -170, 0)).toBeCloseTo(20)
})
```

**验收：**

```bash
npx vitest run tests/graticule.test.ts tests/graticuleSpan.test.ts
node scripts/shot.mjs graticule docs/upgrade/shots/graticule.json
```

- 两个测试文件全部通过。
- `start`：面板“角度间隔”为 10°，中国上空能看到多条经线和纬线，标注在画面中部呈十字排列，地球边缘外没有悬空的标注。
- `near`：“角度间隔”为 1°，网格铺满画面。

**失败判定：** 间隔不是 10° 和 1°，或默认画面里经线、纬线各少于 4 条，或有标注浮在地球轮廓外。

提交说明：`fix(核查-经纬网格): 默认画面显示 10° 网格`

## 3. 漫游功能吞掉搜索框的按键

**为什么：** `groundWalk.ts:31` 只在输入框里放行方向键，W、A、S、D 仍被 `preventDefault` 拦下，所以搜索框打不出这些字母。

**怎么改：**

1. `git mv src/ui/typing.ts src/lib/typing.ts`，文件内容不变。
2. `src/App.vue:5` 改为 `import { isTyping } from '@/lib/typing'`。
3. `src/ui/FeatureList.vue:9` 改为 `import { isTyping } from '@/lib/typing'`。
4. `src/cesium/tools/groundWalk.ts` 在第 3 行后加 `import { isTyping } from '@/lib/typing'`，第 31 行改为：

```ts
    if (isTyping(e) || (e.target instanceof HTMLInputElement && e.code.startsWith('Arrow'))) return
```

后半个条件必须保留：滑块不算打字，但要用方向键调数值。

**验收：** 把下面的脚本存为 `.smoke/keys.mjs`（不提交），运行 `node .smoke/keys.mjs`：

```js
import { chromium } from 'playwright'

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
page.setDefaultTimeout(180000)
await page.goto('http://localhost:5173/')
await page.waitForFunction(() => window.__lab)
const reading = (name) => page.evaluate((n) => parseFloat(document.body.innerText.split(n)[1]), name)
for (const id of ['fpp-roaming', 'walker']) {
  await page.evaluate((id) => __lab.open(id, 0), id)
  await page.waitForFunction(() => document.body.innerText.includes('步行距离'))
  const search = page.getByLabel('搜索功能')
  await search.fill('')
  await search.pressSequentially('walks dam')
  const text = await search.inputValue(), still = await reading('步行距离')
  await search.fill('')
  const slider = page.locator('input[type="range"]').first()
  const before = await slider.inputValue()
  await slider.press('ArrowRight')
  const after = await slider.inputValue(), turned = await reading('方位')
  await slider.evaluate((el) => el.blur())
  await page.keyboard.down('w')
  await page.waitForTimeout(5000)
  await page.keyboard.up('w')
  await page.waitForTimeout(1000)
  console.log(id, { text, still, before, after, turned, walked: await reading('步行距离') })
}
await browser.close()
```

两个功能都要满足：`text` 为 `walks dam`，`still` 为 0，`after` 大于 `before`，`turned` 为 0，`walked` 大于 0。

**失败判定：** 任意一个值不符。

提交说明：`fix(核查-漫游按键): 搜索框可以输入 WASD`

## 4. 林间漫游：镜头太高，看不到树林

**为什么：** 平地上镜头现在俯视约 28°，画面上沿仍低于地平线，只能拍到地面。改后俯视约 12°，地平线会进入画面。

**改 `src/cesium/tools/groundWalk.ts`：**

- 第 11 行的 `pitch: -0.12` 改为 `pitch: params.range ? -0.03 : -0.12`。`fpp-roaming` 共用这段代码，没有 `range` 参数，必须保持 -0.12。
- 第 58 行的 `range * 0.38` 改为 `range * 0.18`。

**改 `src/cesium/features/walker/index.ts`：** 在现有种树循环结束后（第 26 行之后）插入：

```ts
  // 步道两侧各补一排窄冠树，近处才有林间感。
  for (const side of [-1, 1]) for (let j = -8; j <= 10; j++) {
    const angle = side * 2.7 + j * 5.38
    const p = point(side * (6.5 + 1.2 * Math.sin(angle)), j * 10 + 5 + Math.cos(angle))
    trees.push({ position: Matrix4.multiplyByPoint(inverse, p, new Cartesian3()),
      scale: 0.47 + 0.06 * Math.sin(angle), yaw: angle, species: j % 2 ? 4 : 0,
      tint: [0.5, 0.52, 0.5], crowd: 0.5, normal: [0, 0, 1] })
  }
```

这会增加 38 棵树，离步道中线 5.3 至 7.7 米。树种只用云杉（0）和白桦（4），树冠窄，不会盖住步道。用的是现成的树模型，不需要烘焙。

**验收：** `node .smoke/shot-nogpu.mjs walker docs/upgrade/shots/walker.json`

- `start` 里同时有完整人物、步道两侧的树和伸向远处的步道，能看到树冠，不只是树干。
- 没有树叶挡住人物，镜头没有钻进树冠或地面。
- `fpp-roaming` 的起始画面不变。检查办法：`git diff` 里第 11 行保留了 -0.12 分支。

**失败判定：** 人、树、远处步道缺任何一样，或人物被树挡住。若第 1 项没有通过，人物这一条写“未验证”，其余照常检查。

提交说明：`fix(核查-漫游镜头): 起始画面能看到人、树和步道`

## 5. 全球水体：泻湖破碎，近海有离岸泡沫

**为什么：** 岸线噪声幅度过大，把泻湖水面切成碎块；岸浪没有限制在岸线附近，近海因此出现孤立的泡沫团。下面的数值没有试过，以截图为准。

**改 `src/cesium/features/ocean/shader.ts`：**

- 第 109 行的 `(coastGrain - 0.5) * 0.3` 改为 `(coastGrain - 0.5) * 0.12`，该行其余部分不变。
- 第 155 行 `surf *= 1.0 - smoothstep(0.90, 1.0, mask);` 整行换成：

```glsl
  // 岸浪只留在岸线附近，近海不出现孤立的泡沫团。
  surf *= smoothstep(0.20, 0.30, mask) * (1.0 - smoothstep(0.80, 0.90, mask));
```

**验收：** `node scripts/shot.mjs ocean .smoke/coast.json`，机位是 `docs/upgrade/shots/ocean.json` 里的 `coast`。把 `.smoke/ocean-coast.png` 与 `docs/upgrade/screenshots/review/ocean-coast.jpg`、`.smoke/before/ocean-coast.png` 对比：

- 泻湖是一整片连续的水面，中间没有陆地色的碎块。
- 海面上没有脱离岸线的白色泡沫团，贴岸的白浪仍然存在。
- 岸线平滑，没有台阶状锯齿。

**不通过时只许按顺序试下面两步**，每步重拍一次：

1. 泻湖仍破碎：第 109 行的 0.12 改为 0.06。
2. 仍有离岸泡沫：第 155 行的 `smoothstep(0.80, 0.90, mask)` 改为 `smoothstep(0.65, 0.80, mask)`。

**失败判定：** 两步之后三条里仍有一条不满足，或岸线重新出现锯齿。此时运行 `git checkout src/cesium/features/ocean/shader.ts`，附上截图报告，不提交。

提交说明：`fix(核查-水体岸线): 泻湖水面连续，去掉离岸泡沫`

## 执行顺序和提交

按 1、2、3、4、5 的顺序做，一项一个提交。第 4 项要靠第 1 项的人物验收，不要调换。每一项：

1. 改代码，按该项的“验收”检查。
2. 运行 `npm run typecheck`，退出码必须为 0。
3. 把该项的改后截图复制到 `docs/upgrade/screenshots/batch1/`，文件名前加项号，例如 `4-walker-start.png`。第 3 项没有截图，把脚本输出写进回复。
4. 运行 `git status -s`，确认只有本项的文件，再提交并推送：

```bash
git add <本项改动的文件和截图>
git commit -m "fix(核查-<项目>): <一句话>"
git push origin upgrade
```

`docs/upgrade/shots/walker.json` 随第 1 项提交，`graticule.json` 随第 2 项提交。推送成功后再做下一项。推送被拒就先 `git pull --rebase origin upgrade`，不许强制推送。

全部做完后回复：每项的提交号、验收结果（通过、失败或画面未确认）、截图路径，以及偏离本文的地方。

## 附录：云面竖纹（默认不做）

这是待办第 6 条，不在本批 5 项内。**只有项目所有者明确说“做附录”时才执行。**

- `src/cesium/features/clouds/march.ts:90` 的 `dt * 0.12` 改为 `dt * 0.17`，第 89 行注释的 12% 同步改为 17%。
- `src/cesium/features/clouds/density.ts:76` 的 `smoothstep(150.0, 600.0, footprint)` 改为 `smoothstep(120.0, 450.0, footprint)`。

验收：`node scripts/shot.mjs clouds docs/upgrade/shots/clouds.json`，看 `above`、`sunset`、`space`。`above` 左侧云面没有细密竖纹，右下云边没有散开的碎粒，云边仍有细节。仍有竖纹就停下来报告，不要自己换抖动算法。这组数值同样没有试过。

提交说明：`fix(核查-体积云): 去掉云面竖纹和碎粒`
