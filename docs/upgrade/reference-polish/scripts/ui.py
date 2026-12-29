import os

os.chdir('/workspace/project/cesium-vue-vite')
F = 'src/cesium/features/forest/'


def edit(path, pairs):
    s = open(path, encoding='utf8').read()
    for a, b in pairs:
        assert s.count(a) == 1, (path, s.count(a), a[:80])
        s = s.replace(a, b)
    open(path, 'w', encoding='utf8').write(s)


def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, 'w', encoding='utf8').write(text)


# ---- 森林：远景偏灰蓝，黄昏时树比地面亮 ----
edit(F + 'shaders.ts', [
    ('mix(vec3(0.26, 0.27, 0.18), vec3(0.50, 0.64, 0.86), normal.z * 0.5 + 0.5)', 'mix(vec3(0.24, 0.25, 0.16), vec3(0.56, 0.64, 0.66), normal.z * 0.5 + 0.5)'),
    ('1.0 - exp(-dist / 26000.0)', '1.0 - exp(-dist / 120000.0)'),
    ('float day = smoothstep(-0.08, 0.20, sun.z);', 'float day = smoothstep(-0.10, 0.30, sun.z);'),
])
edit(F + 'index.ts', [
    ("  ctx.set(scene.globe, 'enableLighting', true)\n",
     "  ctx.set(scene.globe, 'enableLighting', true)\n  // 提亮背光坡，地面才不会比树暗太多。\n  ctx.set(scene.globe, 'vertexShadowDarkness', 0.5)\n"),
])

# ---- 界面 ----
write('src/styles/base.css', ''':root {
  --ink: #0b0d10;
  --panel: rgb(17 20 25 / 0.74);
  --raised: rgb(255 255 255 / 0.07);
  --hover: rgb(255 255 255 / 0.11);
  --line: rgb(255 255 255 / 0.09);
  --text: #f3f5f7;
  --muted: #a3abb5;
  --accent: #ff7a45;
  --on-accent: #1d0c04;
  --danger: #ff9d8a;
  --gap: 14px;
  --radius: 14px;
  --radius-small: 8px;
  color-scheme: dark;
  font: 14px/1.5 "PingFang SC", "HarmonyOS Sans SC", "Microsoft YaHei", "Noto Sans CJK SC", system-ui, sans-serif;
  -webkit-font-smoothing: antialiased;
}
* { box-sizing: border-box; scrollbar-width: thin; scrollbar-color: rgb(255 255 255 / 0.18) transparent; }
html, body, #app { height: 100%; margin: 0; overflow: hidden; background: var(--ink); color: var(--text); }
button, input, select { font: inherit; color: inherit; }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.panel {
  background: var(--panel); border: 1px solid var(--line); border-radius: var(--radius);
  backdrop-filter: blur(20px) saturate(1.3); box-shadow: 0 12px 40px rgb(0 0 0 / 0.28);
}
.number { font-variant-numeric: tabular-nums; }
.button {
  padding: 8px 14px; background: var(--raised); border: 0; border-radius: var(--radius-small); cursor: pointer; transition: background 0.15s;
}
.button:hover:enabled { background: var(--hover); }
.button:disabled { opacity: 0.45; cursor: default; }
.button.primary { background: var(--accent); color: var(--on-accent); font-weight: 600; }
.button.primary:hover:enabled { background: #ff925f; }
@media (prefers-reduced-motion: reduce) { * { transition: none !important; } }
''')

edit('src/core/registry.ts', [
    ('export interface Feature extends BaseMeta { block: BlockId }', 'export interface Feature extends BaseMeta { block: BlockId; thumb?: string }'),
    ("export const features: Feature[] = Object.entries(metas).map(([path, meta]) => ({ ...meta, block: path.split('/')[1] as BlockId }))",
     "/** 列表里的缩略图，由 npm run thumbs 生成；没有时显示占位色块。 */\n"
     "const thumbs = import.meta.glob<string>(['../cesium/features/*/thumb.webp', '../three/features/*/thumb.webp', '../pages/*/thumb.webp'], { eager: true, query: '?url', import: 'default' })\n\n"
     "export const features: Feature[] = Object.entries(metas).map(([path, meta]) => ({\n"
     "  ...meta, block: path.split('/')[1] as BlockId, thumb: thumbs[path.replace('meta.ts', 'thumb.webp')],\n}))"),
])

s = open('src/ui/FeatureList.vue', encoding='utf8').read()
s = s[:s.index('<template>')] + '''<template>
  <nav class="panel" aria-label="功能列表">
    <header>
      <RouterLink to="/" class="brand">Geo Lab<span>{{ features.length }} 个功能</span></RouterLink>
      <input ref="search" v-model="query" type="search" placeholder="搜索功能，按 / 聚焦" aria-label="搜索功能" />
      <div class="blocks" role="group" aria-label="功能分块">
        <button v-for="item in BLOCKS" :key="item.id" :aria-pressed="!query && block === item.id" @click="block = item.id; query = ''">{{ item.label }}</button>
      </div>
    </header>
    <div class="scroll">
      <section v-for="group in groups" :key="group.id">
        <h2>{{ group.label }}</h2>
        <RouterLink v-for="item in group.items" :key="item.id" :to="`/f/${item.id}`" :class="{ on: active?.id === item.id }">
          <img v-if="item.thumb" :src="item.thumb" alt="" loading="lazy" />
          <i v-else aria-hidden="true" />
          {{ item.title }}
        </RouterLink>
      </section>
      <p v-if="!groups.length" class="empty">没有匹配“{{ query }}”的功能</p>
    </div>
  </nav>
</template>

<style scoped>
nav { display: flex; flex-direction: column; overflow: hidden; }
header { padding: 16px 14px 12px; }
.brand { display: flex; align-items: baseline; justify-content: space-between; margin: 0 2px 12px; font-size: 20px; font-weight: 650; letter-spacing: -0.01em; text-decoration: none; color: var(--text); }
.brand span { font-size: 12px; font-weight: 400; letter-spacing: 0; color: var(--muted); }
input { width: 100%; padding: 8px 12px; background: var(--raised); border: 0; border-radius: var(--radius-small); }
input::placeholder { color: var(--muted); }
.blocks { display: flex; gap: 2px; margin-top: 8px; padding: 3px; background: rgb(0 0 0 / 0.25); border-radius: var(--radius-small); }
.blocks button { flex: 1; padding: 5px 0; background: none; border: 0; border-radius: 6px; color: var(--muted); cursor: pointer; transition: background 0.15s, color 0.15s; }
.blocks button:hover { color: var(--text); }
.blocks button[aria-pressed="true"] { background: rgb(255 255 255 / 0.14); color: var(--text); }
.scroll { overflow: auto; padding: 0 8px 12px; }
h2 { margin: 14px 8px 6px; font-size: 12px; font-weight: 400; color: var(--muted); }
section a { display: flex; align-items: center; gap: 12px; padding: 5px; border-radius: 10px; color: var(--text); text-decoration: none; transition: background 0.15s; }
section a:hover { background: var(--raised); }
section a.on { background: rgb(255 255 255 / 0.15); font-weight: 600; }
img, i { flex: none; width: 68px; height: 42px; border-radius: 6px; object-fit: cover; background: linear-gradient(140deg, #2b333d, #161a20); }
.on img, .on i { box-shadow: 0 0 0 2px var(--accent); }
.empty { padding: 12px 8px; color: var(--muted); }
</style>
'''
write('src/ui/FeatureList.vue', s)

write('src/ui/ParamControl.vue', '''<script setup lang="ts">
import { computed } from 'vue'
import type { ParamSpec, ParamValue } from '@/core/types'

const props = defineProps<{ id: string; spec: ParamSpec; value: ParamValue }>()
const emit = defineEmits<{ change: [value: ParamValue] }>()
const target = (event: Event) => event.target as HTMLInputElement

const fill = computed(() => (props.spec.type === 'range' ? `${((Number(props.value) - props.spec.min) / (props.spec.max - props.spec.min)) * 100}%` : ''))
/** 选项少时直接摊开，少点一次。 */
const segmented = computed(() => props.spec.type === 'select' && props.spec.options.length <= 3)
</script>

<template>
  <fieldset v-if="spec.type === 'select' && segmented">
    <legend>{{ spec.label }}</legend>
    <div class="segments">
      <label v-for="option in spec.options" :key="option.value">
        <input type="radio" :name="id" :value="option.value" :checked="value === option.value" @change="emit('change', option.value)" />
        <span>{{ option.label }}</span>
      </label>
    </div>
  </fieldset>
  <label v-else class="row" :for="id">
    <span>{{ spec.label }}</span>
    <output v-if="spec.type === 'range'" class="number">{{ value }}{{ spec.unit ? ` ${spec.unit}` : '' }}</output>
    <input v-if="spec.type === 'range'" :id="id" type="range" :min="spec.min" :max="spec.max" :step="spec.step" :value="value"
      :style="{ '--fill': fill }" @input="emit('change', Number(target($event).value))" />
    <input v-else-if="spec.type === 'color'" :id="id" type="color" :value="value" @input="emit('change', target($event).value)" />
    <input v-else-if="spec.type === 'toggle'" :id="id" type="checkbox" role="switch" :checked="value === true" @change="emit('change', target($event).checked)" />
    <select v-else :id="id" :value="value" @change="emit('change', target($event).value)">
      <option v-for="option in spec.options" :key="option.value" :value="option.value">{{ option.label }}</option>
    </select>
  </label>
</template>

<style scoped>
.row { display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 0 12px; min-height: 34px; padding: 3px 0; }
output { color: var(--muted); }
input[type="range"] { grid-column: 1 / -1; width: 100%; height: 22px; margin: 0; background: none; appearance: none; cursor: pointer; }
input[type="range"]::-webkit-slider-runnable-track { height: 4px; border-radius: 2px; background: linear-gradient(to right, var(--accent) var(--fill), rgb(255 255 255 / 0.16) var(--fill)); }
input[type="range"]::-moz-range-track { height: 4px; border-radius: 2px; background: linear-gradient(to right, var(--accent) var(--fill), rgb(255 255 255 / 0.16) var(--fill)); }
input[type="range"]::-webkit-slider-thumb { width: 16px; height: 16px; margin-top: -6px; appearance: none; border-radius: 50%; background: #fff; box-shadow: 0 1px 4px rgb(0 0 0 / 0.45); }
input[type="range"]::-moz-range-thumb { width: 16px; height: 16px; border: 0; border-radius: 50%; background: #fff; box-shadow: 0 1px 4px rgb(0 0 0 / 0.45); }
input[type="checkbox"] { width: 38px; height: 22px; margin: 0; appearance: none; border-radius: 11px; background: rgb(255 255 255 / 0.18); cursor: pointer; transition: background 0.15s; }
input[type="checkbox"]::before { content: ""; display: block; width: 18px; height: 18px; margin: 2px; border-radius: 50%; background: #fff; transition: transform 0.15s; }
input[type="checkbox"]:checked { background: var(--accent); }
input[type="checkbox"]:checked::before { transform: translateX(16px); }
input[type="color"] { width: 38px; height: 22px; padding: 0; background: none; border: 0; border-radius: 6px; overflow: hidden; cursor: pointer; }
input[type="color"]::-webkit-color-swatch-wrapper { padding: 0; }
input[type="color"]::-webkit-color-swatch { border: 1px solid rgb(255 255 255 / 0.25); border-radius: 6px; }
select { padding: 5px 10px; background: #22272e; border: 0; border-radius: var(--radius-small); }
fieldset { min-width: 0; margin: 0; padding: 6px 0; border: 0; }
legend { padding: 0; margin-bottom: 6px; }
.segments { display: flex; gap: 2px; padding: 3px; background: rgb(0 0 0 / 0.25); border-radius: var(--radius-small); }
.segments label { flex: 1; position: relative; cursor: pointer; }
.segments input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
.segments span { display: block; padding: 4px 0; border-radius: 6px; text-align: center; color: var(--muted); transition: background 0.15s, color 0.15s; }
.segments input:checked + span { background: rgb(255 255 255 / 0.14); color: var(--text); }
.segments input:focus-visible + span { outline: 2px solid var(--accent); }
</style>
''')

s = open('src/ui/Inspector.vue', encoding='utf8').read()
s = s.replace('''const { active, params, readings, status, message, running, flyHome, setParam, runAction } = useLab()
''', '''const { active, params, readings, status, message, running, flyHome, setParam, runAction } = useLab()

const changed = computed(() => Object.entries(active.value?.params ?? {}).filter(([key, spec]) => params[key] !== spec.default))
function restore() { for (const [key, spec] of changed.value) setParam(key, spec.default) }
''').replace("import { useLab }", "import { computed } from 'vue'\nimport { useLab }")
s = s[:s.index('      <footer>')] + '''      <footer>
        <button v-for="action in active.actions" :key="action.id" class="button" :class="{ primary: action.primary }" :disabled="running !== ''" @click="runAction(action.id)">{{ action.label }}</button>
        <button class="button" @click="flyHome">回到起始视角</button>
        <button v-if="changed.length" class="button" @click="restore">恢复默认参数</button>
      </footer>
    </template>
  </aside>
</template>

<style scoped>
aside { padding: 18px; }
h1 { margin: 0; font-size: 20px; font-weight: 650; letter-spacing: -0.01em; }
.summary { margin: 4px 0 12px; color: var(--muted); }
.error { margin: 8px 0; color: var(--danger); }
dl { margin: 14px 0; padding: 4px 12px; background: rgb(0 0 0 / 0.22); border-radius: 10px; }
dl div { display: flex; justify-content: space-between; gap: 12px; padding: 6px 0; }
dl div + div { border-top: 1px solid var(--line); }
dt { color: var(--muted); }
dd { margin: 0; text-align: right; }
footer { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
</style>
'''
write('src/ui/Inspector.vue', s)

edit('src/ui/StatusBar.vue', [
    ('padding: 6px 14px; font-size: 12px; }', 'padding: 7px 16px; font-size: 12px; border-radius: 999px; }'),
])
edit('src/App.vue', [
    ('left: 288px; bottom: 10px;', 'left: 306px; bottom: 12px;'),
    ('auto / 264px 1fr 288px;', 'auto / 280px 1fr 304px;'),
    ('grid-area: inspector; align-self: start; max-height: 100%; overflow: auto; }', 'grid-area: inspector; align-self: start; max-height: 100%; overflow: auto; overscroll-behavior: contain; }'),
])
s = open('src/pages/account/index.vue', encoding='utf8').read()
for a, b in [
    ('<button @click="user = \'\'">', '<button class="button" @click="user = \'\'">'),
    ('<button type="button" :disabled="busy || wait > 0"', '<button type="button" class="button" :disabled="busy || wait > 0"'),
    ('<button class="primary" :disabled="busy">', '<button class="button primary" :disabled="busy">'),
    ('padding: 24px; }', 'padding: 28px; }'),
    ('padding: 8px 10px; background: rgb(255 255 255 / 0.05); border: 1px solid var(--line); border-radius: 4px; }', 'padding: 10px 12px; background: var(--raised); border: 0; border-radius: var(--radius-small); }'),
    ('button { padding: 8px 12px; background: transparent; border: 1px solid var(--line); border-radius: 4px; cursor: pointer; }\nbutton:disabled { opacity: 0.5; cursor: default; }\n.primary { background: var(--accent); border-color: var(--accent); color: var(--ink); font-weight: 600; }\n.link { border: 0; color: var(--muted); }',
     '.card > .button { padding: 10px; margin-top: 4px; }\n.link { padding: 4px; background: none; border: 0; color: var(--muted); cursor: pointer; }\n.link:hover { color: var(--text); }'),
]:
    assert s.count(a) == 1, a
    s = s.replace(a, b)
write('src/pages/account/index.vue', s)

write('scripts/thumbs.mjs', '''// 生成功能列表里的缩略图。用法：先 npm run dev，再 npm run thumbs -- <功能 id…>；不写 id 时补齐所有缺少的。
import { existsSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'

const base = process.env.THUMBS_URL ?? 'http://localhost:5173/'
const browser = await chromium.launch({ args: ['--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: 960, height: 600 } })
page.setDefaultTimeout(120000)
await page.goto(base)
await page.waitForFunction(() => window.__lab?.features)
const all = await page.evaluate(() => __lab.features.map(({ id, block }) => ({ id, block })))
const file = ({ id, block }) => `src/${block === 'pages' ? 'pages' : `${block}/features`}/${id}/thumb.webp`
const wanted = process.argv.slice(2)
for (const feature of all.filter((item) => (wanted.length ? wanted.includes(item.id) : !existsSync(file(item))))) {
  await page.goto(`${base}#/f/${feature.id}`)
  await page.waitForFunction((id) => __lab.active.value?.id === id && __lab.status.value === 'ready', feature.id)
  await page.addStyleTag({ content: `.chrome > :not(.page), .credits { visibility: hidden } .chrome { display: block !important }` })
  await page.waitForTimeout(4000)
  await page.waitForFunction(() => __lab.stage.value?.viewer?.scene.globe.tilesLoaded ?? true, undefined, { timeout: 60000 }).catch(() => {})
  await page.waitForTimeout(3000)
  const shot = (await page.screenshot({ type: 'png' })).toString('base64')
  const webp = await page.evaluate(async (data) => {
    const image = new Image()
    image.src = `data:image/png;base64,${data}`
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = 272
    canvas.height = 168
    const context = canvas.getContext('2d')
    context.imageSmoothingQuality = 'high'
    const width = image.height * (272 / 168)
    context.drawImage(image, (image.width - width) / 2, 0, width, image.height, 0, 0, 272, 168)
    return canvas.toDataURL('image/webp', 0.82).split(',')[1]
  }, shot)
  writeFileSync(file(feature), Buffer.from(webp, 'base64'))
  console.log('已生成', file(feature))
}
await browser.close()
''')
import json
p = json.load(open('package.json', encoding='utf8'))
p['scripts']['thumbs'] = 'node scripts/thumbs.mjs'
open('package.json', 'w', encoding='utf8').write(json.dumps(p, ensure_ascii=False, indent=2) + '\n')
