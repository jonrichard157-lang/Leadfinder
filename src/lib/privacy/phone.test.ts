import { describe, expect, it } from 'vitest'
import { phoneDigits } from './phone'

describe('phoneDigits', () => {
  it.each([
    ['(41) 99999-8888', '41999998888'],
    ['+55 41 99999-8888', '41999998888'],
    ['5541999998888', '41999998888'],
    ['041 3333-4444', '4133334444'],
    ['(41) 3333-4444', '4133334444'],
  ])('normaliza %s', (input, expected) => {
    expect(phoneDigits(input)).toBe(expected)
  })

  it.each([undefined, null, '', '12345', '999998888', '+1 415 555 0100 00'])('rejeita %s', (input) => {
    expect(phoneDigits(input)).toBeNull()
  })
})
