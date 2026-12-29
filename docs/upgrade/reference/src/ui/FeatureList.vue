<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useLab } from '@/composables/useLab'
import { CATEGORIES, features } from '@/engine/registry'

const { active } = useLab()
const query = ref('')
const search = ref<HTMLInputElement>()

const groups = computed(() => {
  const text = query.value.trim().toLowerCase()
  const matched = features.filter((f) => !text || `${f.title}${f.summary}${f.id}`.toLowerCase().includes(text))
  return CATEGORIES.map((c) => ({ ...c, items: matched.filter((f) => f.category === c.id) })).filter((c) => c.items.length)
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
    </header>
    <div class="scroll">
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
.scroll { overflow: auto; padding: 6px 8px 12px; }
h2 { margin: 12px 6px 4px; font-size: 12px; font-weight: 400; color: var(--muted); }
section a { display: block; padding: 6px 10px; border-radius: 4px; color: var(--text); text-decoration: none; }
section a:hover { background: rgb(255 255 255 / 0.06); }
section a.on { background: var(--accent); color: var(--ink); font-weight: 600; }
.empty { padding: 12px 6px; color: var(--muted); }
</style>
