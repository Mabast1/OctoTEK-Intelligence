import { describe, expect, it } from 'vitest'
import { seal, unseal } from '../src/crypto'

describe('sealing', () => {
  it('round trips and refuses the wrong secret', () => {
    const sealed = seal('{"a":1}', 'one')
    expect(unseal(sealed, 'one')).toBe('{"a":1}')
    expect(() => unseal(sealed, 'two')).toThrow()
  })
})
