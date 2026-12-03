// The student's global shortcuts. None are set at first: the student picks them in Settings (or
// during setup), so Clueless never takes a key combination another app already relies on.
// No Electron imports, so it's unit-testable.
import type { HotkeyName, Hotkeys } from '../../shared/contracts'

export const HOTKEY_NAMES: HotkeyName[] = ['ask', 'area', 'voice', 'island']

/** Every shortcut unset. */
export const NO_HOTKEYS: Hotkeys = { ask: '', area: '', voice: '', island: '' }

/** A modifier (Cmd/Ctrl or Alt, more modifiers optional) and one key, the way Electron writes them. */
const ACCELERATOR =
  /^(CommandOrControl|Control|Alt)(\+(Control|Alt|Shift))*\+([A-Za-z0-9]|F([1-9]|1[0-9]|2[0-4])|Space|Up|Down|Left|Right|[-=[\];',./\\`])$/

export const isAccelerator = (value: unknown): value is string =>
  typeof value === 'string' && value.length <= 60 && ACCELERATOR.test(value)

/** The shortcuts saved in the settings file. Anything missing or broken is unset. */
export function readHotkeys(saved: unknown): Hotkeys {
  const hotkeys = { ...NO_HOTKEYS }
  if (!saved || typeof saved !== 'object') return hotkeys
  const raw = saved as Partial<Record<HotkeyName, unknown>>
  for (const name of HOTKEY_NAMES) {
    const value = raw[name]
    if (isAccelerator(value)) hotkeys[name] = value
  }
  return hotkeys
}

/** Why `accelerator` can't be used for `name`, or null when it can. '' (clear it) is always fine.
 *  Whether another app already has it is only known when it's registered. */
export function hotkeyProblem(current: Hotkeys, name: unknown, accelerator: unknown): string | null {
  if (!HOTKEY_NAMES.includes(name as HotkeyName)) return 'Unknown shortcut.'
  if (accelerator === '') return null
  if (!isAccelerator(accelerator)) return 'Use Cmd/Ctrl or Alt with one other key.'
  const clash = HOTKEY_NAMES.find((other) => other !== name && current[other].toLowerCase() === accelerator.toLowerCase())
  return clash ? 'Another Clueless shortcut already uses that.' : null
}
