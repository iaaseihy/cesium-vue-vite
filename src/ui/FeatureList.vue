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
      <RouterLink to="/" class="brand">Geo Lab<span>{{ features.length }} 个功能</span></RouterLink>
      <input ref="search" v-model="query" type="search" placeholder="搜索功能，按 / 聚焦" aria-label="搜索功能" />
      <div class="blocks" role="group" aria-label="功能分块">
        <button v-for="item in BLOCKS" :key="item.id" :aria-pressed="!query && block === item.id" @click="block = item.id; query = ''">{{ item.label }}</button>
      </div>
    </header>
    <div ref="list" class="scroll">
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
