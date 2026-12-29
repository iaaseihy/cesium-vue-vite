export interface AccountApi {
  /** 发送验证码。演示实现会把验证码直接返回，真实后端应返回 undefined。 */
  sendCode(email: string): Promise<string | undefined>
  register(email: string, password: string, code: string): Promise<void>
  login(email: string, password: string): Promise<void>
}

const users = new Map<string, string>()
const codes = new Map<string, string>()

/** 演示实现，没有后端也能走完流程。接入真实后端时，另写一个 AccountApi 替换这里的导出。 */
export const accountApi: AccountApi = {
  async sendCode(email) {
    const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e6).padStart(6, '0')
    codes.set(email, code)
    return code
  },
  async register(email, password, code) {
    if (codes.get(email) !== code) throw new Error('验证码不正确，请重新获取')
    if (users.has(email)) throw new Error('该邮箱已注册，请直接登录')
    codes.delete(email)
    users.set(email, password)
  },
  async login(email, password) {
    if (!users.has(email) || users.get(email) !== password) throw new Error('邮箱或密码不正确')
  },
}
