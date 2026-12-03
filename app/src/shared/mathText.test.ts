import { describe, expect, it } from 'vitest'
import { mathToTex, normalize } from './mathText'

describe('normalize (the answer checker)', () => {
  it('still checks only the last right-hand side', () => {
    expect(normalize('y = 2x + 1')).toBe('2x + 1')
    expect(normalize('answer: 3²')).toBe('3^2')
  })
})

describe('mathToTex (what the student sees)', () => {
  it('keeps every equation the student wrote', () => {
    const tex = mathToTex('u = x, dv = e^x dx')!
    expect(tex).toContain('u')
    expect(tex).toContain('dv')
    expect(tex.match(/=/g)).toHaveLength(2)
    expect(tex).toContain(',\\;')
  })

  it('shows a plain expression as before', () => {
    expect(mathToTex('x^2 + 1')?.replace(/\s/g, '')).toBe('{x}^{2}+1')
  })

  it('keeps commas inside brackets, and comparison signs whole', () => {
    expect(mathToTex('atan2(y, x)')).not.toContain(',\\;')
    expect(mathToTex('x <= 3')).not.toBeNull()
  })

  it('gives up on things that are not math', () => {
    expect(mathToTex('')).toBeNull()
    expect(mathToTex('x = ')).toBeNull()
    expect(mathToTex('I think it is (')).toBeNull()
  })
})
