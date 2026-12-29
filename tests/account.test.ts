import { describe, expect, it } from 'vitest'
import { validateAccount } from '@/lib/account'

const valid = { email: 'a@b.com', password: 'abcd1234', confirm: 'abcd1234', code: '123456' }

describe('account', () => {
  it('填写正确时没有错误', () => {
    expect(validateAccount(valid, 'register')).toEqual({})
    expect(validateAccount({ ...valid, confirm: '', code: '' }, 'login')).toEqual({})
  })
  it('注册时逐项指出问题', () => {
    const errors = validateAccount({ email: 'a@b', password: 'abcdefgh', confirm: 'x', code: '12' }, 'register')
    expect(Object.keys(errors).sort()).toEqual(['code', 'confirm', 'email', 'password'])
  })
})
