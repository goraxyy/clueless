import { describe, expect, it } from 'vitest'
import { hotkeyProblem, isAccelerator, NO_HOTKEYS, readHotkeys } from './hotkeys'

describe('readHotkeys', () => {
  it('starts with no shortcuts at all', () => {
    expect(readHotkeys(undefined)).toEqual({ ask: '', area: '', voice: '', island: '' })
    expect(readHotkeys({})).toEqual(NO_HOTKEYS)
  })

  it('keeps saved shortcuts and drops broken ones', () => {
    expect(readHotkeys({ ask: 'CommandOrControl+Shift+K', area: 'K', voice: 42, island: 'Alt+F5' })).toEqual({
      ask: 'CommandOrControl+Shift+K',
      area: '',
      voice: '',
      island: 'Alt+F5'
    })
  })
})

describe('isAccelerator', () => {
  it('takes what the recorder makes', () => {
    for (const a of ['CommandOrControl+Shift+Space', 'CommandOrControl+Control+/', 'Alt+Up', 'CommandOrControl+F12', 'Alt+Shift+2']) {
      expect(isAccelerator(a)).toBe(true)
    }
  })

  it('refuses a key without a modifier, Shift alone, or junk', () => {
    for (const a of ['', 'K', 'Shift+K', 'CommandOrControl+', 'CommandOrControl+Shift+Space+K', 'Meta+K']) {
      expect(isAccelerator(a)).toBe(false)
    }
  })
})

describe('hotkeyProblem', () => {
  const current = { ...NO_HOTKEYS, ask: 'CommandOrControl+Shift+K' }

  it('allows a new shortcut, and clearing one', () => {
    expect(hotkeyProblem(current, 'area', 'CommandOrControl+Shift+J')).toBeNull()
    expect(hotkeyProblem(current, 'ask', '')).toBeNull()
  })

  it('says why a shortcut cannot be used', () => {
    expect(hotkeyProblem(current, 'area', 'CommandOrControl+Shift+k')).toBe('Another Clueless shortcut already uses that.')
    expect(hotkeyProblem(current, 'ask', 'CommandOrControl+Shift+K')).toBeNull() // the same one again
    expect(hotkeyProblem(current, 'area', 'K')).toBe('Use Cmd/Ctrl or Alt with one other key.')
    expect(hotkeyProblem(current, 'nope', 'CommandOrControl+Shift+J')).toBe('Unknown shortcut.')
  })
})
