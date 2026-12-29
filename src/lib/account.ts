export interface AccountForm { email: string; password: string; confirm: string; code: string }
export type AccountErrors = Partial<Record<keyof AccountForm, string>>

/** 登录只检查是否填写，密码规则只在注册时提示。 */
export function validateAccount(form: AccountForm, mode: 'login' | 'register'): AccountErrors {
  const errors: AccountErrors = {}
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errors.email = '请输入正确的邮箱，例如 name@example.com'
  if (!form.password) errors.password = '请输入密码'
  if (mode === 'login') return errors
  if (!/^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,20}$/.test(form.password)) errors.password = '密码为 8 至 20 位，要同时包含字母和数字'
  if (form.confirm !== form.password) errors.confirm = '两次输入的密码不一致'
  if (!/^\d{6}$/.test(form.code)) errors.code = '请输入 6 位数字验证码'
  return errors
}
