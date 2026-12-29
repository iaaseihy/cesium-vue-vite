<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useLab } from '@/composables/useLab'
import { BLOCKS, features } from '@/core/registry'
import type { BlockId } from '@/core/types'

const { active } = useLab()
const query = ref('')
const block = ref<BlockId>('cesium')
const search = ref<HTMLInputElement>()
const list = ref<HTMLElement>()

watch(active, async (feature) => {
  if (!feature) return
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
  if (event.key !== '/' || event.target instanceof HTMLInputElement) return
  event.preventDefault()
  search.value?.focus()
}
onMounted(() => window.addEventListener('keydown', focusSearch))
onUnmounted(() => window.removeEventListener('keydown', focusSearch))
</script>

<template>
  <nav class="panel" aria-label="功能列表">
    <header>
      <RouterLink to="/" class="brand">Geo Lab</RouterLink>
      <input ref="search" v-model="query" type="search" placeholder="搜索功能，按 / 聚焦" aria-label="搜索功能" />
      <div class="blocks" role="group" aria-label="功能分块">
        <button v-for="item in BLOCKS" :key="item.id" :aria-pressed="!query && block === item.id" @click="block = item.id; query = ''">{{ item.label }}</button>
      </div>
    </header>
    <div ref="list" class="scroll">
      <section v-for="group in groups" :key="group.id">
        <h2>{{ group.label }}</h2>
        <RouterLink v-for="item in group.items" :key="item.id" :to="`/f/${item.id}`" :class="{ on: active?.id === item.id }">
          {{ item.title }}
        </RouterLink>
      </section>
      <p v-if="!groups.length" class="empty">没有匹配“{{ query }}”的功能</p>
    </div>
  </nav>
</template>

<style scoped>
nav { display: flex; flex-direction: column; }
header { padding: 14px 14px 10px; border-bottom: 1px solid var(--line); }
.brand { display: block; margin-bottom: 10px; font-size: 18px; font-weight: 600; color: var(--text); text-decoration: none; }
input { width: 100%; padding: 6px 10px; background: rgb(255 255 255 / 0.05); border: 1px solid var(--line); border-radius: var(--radius); }
.blocks { display: flex; margin-top: 10px; border: 1px solid var(--line); border-radius: var(--radius); overflow: hidden; }
.blocks button { flex: 1; padding: 5px 0; background: none; border: 0; color: var(--muted); cursor: pointer; }
.blocks button[aria-pressed="true"] { background: rgb(255 255 255 / 0.1); color: var(--text); }
.scroll { overflow: auto; padding: 6px 8px 12px; }
h2 { margin: 12px 6px 4px; font-size: 12px; font-weight: 400; color: var(--muted); }
section a { display: block; padding: 6px 10px; border-radius: 4px; color: var(--text); text-decoration: none; }
section a:hover { background: rgb(255 255 255 / 0.06); }
section a.on { background: var(--accent); color: var(--ink); font-weight: 600; }
.empty { padding: 12px 6px; color: var(--muted); }
</style>
