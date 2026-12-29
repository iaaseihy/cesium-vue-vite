<script setup lang="ts">
import { onUnmounted, reactive, ref } from 'vue'
import { validateAccount, type AccountErrors } from '@/lib/account'
import { accountApi } from './api'

const mode = ref<'login' | 'register'>('login')
const form = reactive({ email: '', password: '', confirm: '', code: '' })
const errors = ref<AccountErrors>({})
const failure = ref('')
const hint = ref('')
const user = ref('')
const busy = ref(false)
const wait = ref(0)
let timer = 0

function switchTo(next: 'login' | 'register') {
  mode.value = next
  errors.value = {}
  failure.value = hint.value = ''
}

async function run(task: () => Promise<void>) {
  busy.value = true
  failure.value = ''
  try { await task() }
  catch (error) { failure.value = error instanceof Error ? error.message : String(error) }
  finally { busy.value = false }
}

function sendCode() {
  const { email } = validateAccount(form, 'login')
  errors.value = { email }
  if (email) return
  void run(async () => {
    const code = await accountApi.sendCode(form.email)
    hint.value = code ? `演示验证码：${code}` : '验证码已发送，请查收邮件'
    wait.value = 60
    clearInterval(timer)
    timer = window.setInterval(() => { if (--wait.value <= 0) clearInterval(timer) }, 1000)
  })
}

function submit() {
  errors.value = validateAccount(form, mode.value)
  if (Object.keys(errors.value).length) return
  void run(async () => {
    if (mode.value === 'register') {
      await accountApi.register(form.email, form.password, form.code)
      form.confirm = form.code = form.password = ''
      switchTo('login')
      hint.value = '注册成功，请登录'
    } else {
      await accountApi.login(form.email, form.password)
      user.value = form.email
      form.password = hint.value = ''
    }
  })
}
onUnmounted(() => clearInterval(timer))
</script>

<template>
  <div class="center">
    <section v-if="user" class="panel card">
      <h1>已登录</h1>
      <p>{{ user }}</p>
      <button @click="user = ''">退出登录</button>
    </section>
    <form v-else class="panel card" novalidate @submit.prevent="submit">
      <h1>{{ mode === 'login' ? '登录' : '注册' }}</h1>
      <label>邮箱<input v-model.trim="form.email" type="email" autocomplete="email" /></label>
      <p v-if="errors.email" class="error">{{ errors.email }}</p>
      <template v-if="mode === 'register'">
        <label>验证码
          <span class="row">
            <input v-model.trim="form.code" inputmode="numeric" maxlength="6" autocomplete="one-time-code" />
            <button type="button" :disabled="busy || wait > 0" @click="sendCode">{{ wait > 0 ? `${wait} 秒后重发` : '获取验证码' }}</button>
          </span>
        </label>
        <p v-if="errors.code" class="error">{{ errors.code }}</p>
      </template>
      <label>密码<input v-model="form.password" type="password" :autocomplete="mode === 'login' ? 'current-password' : 'new-password'" /></label>
      <p v-if="errors.password" class="error">{{ errors.password }}</p>
      <template v-if="mode === 'register'">
        <label>确认密码<input v-model="form.confirm" type="password" autocomplete="new-password" /></label>
        <p v-if="errors.confirm" class="error">{{ errors.confirm }}</p>
      </template>
      <p v-if="hint" role="status">{{ hint }}</p>
      <p v-if="failure" class="error" role="alert">{{ failure }}</p>
      <button class="primary" :disabled="busy">{{ mode === 'login' ? '登录' : '注册' }}</button>
      <button type="button" class="link" @click="switchTo(mode === 'login' ? 'register' : 'login')">
        {{ mode === 'login' ? '没有账号，去注册' : '已有账号，去登录' }}
      </button>
    </form>
  </div>
</template>

<style scoped>
.center { display: grid; place-items: center; min-height: 100%; }
.card { display: grid; gap: 10px; width: min(360px, 100%); padding: 24px; }
h1 { margin: 0 0 6px; font-size: 20px; font-weight: 600; }
p { margin: 0; color: var(--muted); }
label { display: grid; gap: 4px; }
input { width: 100%; min-width: 0; padding: 8px 10px; background: rgb(255 255 255 / 0.05); border: 1px solid var(--line); border-radius: 4px; }
.row { display: flex; gap: 8px; }
.row button { flex: none; }
button { padding: 8px 12px; background: transparent; border: 1px solid var(--line); border-radius: 4px; cursor: pointer; }
button:disabled { opacity: 0.5; cursor: default; }
.primary { background: var(--accent); border-color: var(--accent); color: var(--ink); font-weight: 600; }
.link { border: 0; color: var(--muted); }
.error { color: var(--danger); }
</style>
