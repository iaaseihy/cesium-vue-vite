<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useLab } from '@/composables/useLab'
import { BLOCKS, features } from '@/core/registry'
import type { BlockId } from '@/core/types'
import FeatureThumb from './FeatureThumb.vue'
import { isTyping } from './typing'

const { active } = useLab()
const query = ref('')
const block = ref<BlockId>('cesium')
/** 窄屏默认收起列表，把画面让出来。 */
const expanded = ref(false)
const search = ref<HTMLInputElement>()
const list = ref<HTMLElement>()

watch(active, async (feature) => {
  if (!feature) return
  expanded.value = false
  block.value = feature.block
  await nextTick()
  list.value?.querySelector('.on')?.scrollIntoView({ block: 'nearest' })
})

/** 有搜索词时跨三块查找，没有时只列当前这一块。 */
const groups = computed(() => {
  const text = query.value.trim().toLowerCase()
  const matched = features.filter((f) => (text ? `${f.title}${f.summary}${f.id}`.toLowerCase().includes(text) : f.block === block.value))
  return BLOCKS.flatMap((b) => b.categories.map((c) => ({
    id: `${b.id}-${c.id}`, label: c.label, items: matched.filter((f) => f.block === b.id && f.category === c.id),
  }))).filter((group) => group.items.length)
})

function focusSearch(event: KeyboardEvent) {
  if (event.key !== '/' || isTyping(event)) return
  event.preventDefault()
  search.value?.focus()
}
onMounted(() => window.addEventListener('keydown', focusSearch))
onUnmounted(() => window.removeEventListener('keydown', focusSearch))
</script>

<template>
  <nav class="panel" :class="{ expanded }" aria-label="功能列表">
    <header>
      <RouterLink to="/" class="brand">Geo Lab<span>{{ features.length }} 个功能</span></RouterLink>
      <button class="button toggle" :aria-expanded="expanded" @click="expanded = !expanded">{{ expanded ? '收起列表' : '选择功能' }}</button>
      <input ref="search" v-model="query" type="search" @input="expanded = !!query" placeholder="搜索功能，按 / 聚焦" aria-label="搜索功能" />
      <div class="blocks" role="group" aria-label="功能分块">
        <button v-for="item in BLOCKS" :key="item.id" :aria-pressed="!query && block === item.id" @click="block = item.id; query = ''">{{ item.label }}</button>
      </div>
    </header>
    <div ref="list" class="scroll">
      <section v-for="group in groups" :key="group.id">
        <h2>{{ group.label }}</h2>
        <RouterLink v-for="item in group.items" :key="item.id" :to="`/f/${item.id}`" :class="{ on: active?.id === item.id }">
          <FeatureThumb :key="item.thumb" :src="item.thumb" />
          {{ item.title }}
        </RouterLink>
      </section>
      <p v-if="!groups.length" class="empty">没有匹配“{{ query }}”的功能</p>
    </div>
  </nav>
</template>

<style scoped>
nav { display: flex; flex-direction: column; overflow: hidden; }
header { padding: var(--gap) var(--gap) var(--unit); border-bottom: 1px solid var(--line); }
.brand { display: flex; align-items: baseline; justify-content: space-between; margin: 0 0 var(--gap); font-size: var(--title); line-height: 24px; font-weight: 650; letter-spacing: -0.01em; text-decoration: none; color: var(--text); }
.brand span { font-size: var(--caption); line-height: 16px; font-weight: 400; letter-spacing: 0; color: var(--muted); }
input { width: 100%; height: var(--control); padding: 0 var(--gap); background: var(--raised); border: 0; border-radius: var(--radius-small); }
input::placeholder { color: var(--muted); }
.blocks { display: flex; margin-top: var(--unit); padding: 4px; background: var(--inset); border-radius: var(--radius-small); }
.blocks button { flex: 1; height: 32px; padding: 0; background: none; border: 0; border-radius: var(--radius-small); color: var(--muted); cursor: pointer; transition: background 0.15s, color 0.15s; }
.blocks button:hover { color: var(--text); }
.blocks button[aria-pressed="true"] { background: var(--selected); color: var(--text); }
.scroll { overflow: auto; padding: 0 var(--unit) var(--gap); overscroll-behavior: contain; }
h2 { margin: var(--gap) var(--unit) var(--unit); letter-spacing: .06em; font-size: var(--caption); line-height: 16px; font-weight: 400; color: var(--muted); }
section a { display: flex; align-items: center; gap: var(--gap); padding: var(--unit); border-radius: var(--radius-small); color: var(--text); text-decoration: none; transition: background 0.15s; }
section a:hover { background: var(--raised); }
section a.on { background: var(--selected); font-weight: 600; }
.on .thumb { box-shadow: 0 0 0 2px var(--accent); }
.toggle { display: none; width: 100%; margin-top: var(--unit); }
@media (max-width: 960px) {
  header { display: grid; grid-template-columns: 1fr auto; align-items: center; gap: var(--unit); padding-block: var(--unit); }
  .toggle { display: block; margin: 0; }
  .brand { margin-bottom: 0; justify-content: start; gap: var(--unit); }
  nav:not(.expanded) :is(.blocks, .scroll) { display: none; }
  input, .blocks { grid-column: 1 / -1; margin-top: 0; }
}
.empty { padding: var(--gap) var(--unit); overflow-wrap: anywhere; color: var(--muted); }
</style>
