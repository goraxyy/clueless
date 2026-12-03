// The student's global shortcuts, set by pressing them. None are set at first. Used in Settings and
// in the last step of setup.
import { useEffect, useState } from 'react'
import { acceleratorFor } from '../../../shared/accelerator'
import type { AppStatus, HotkeyName } from '../../../shared/contracts'
import { api } from '../api'
import { CloseIcon } from '../components/icons'
import { cx, hotkeyLabel, IconButton, isMac } from '../components/ui'

const HOTKEYS: { name: HotkeyName; label: string }[] = [
  { name: 'ask', label: 'Read your screen' },
  { name: 'area', label: 'Select just the problem' },
  { name: 'voice', label: 'Talk' },
  { name: 'island', label: 'Show or hide the island' }
]

export function HotkeysEditor({ status }: { status: AppStatus }) {
  return (
    <div className="space-y-2 text-[13.5px]">
      {HOTKEYS.map((h) => (
        <HotkeyRow key={h.name} name={h.name} label={h.label} accelerator={status.hotkeys[h.name]} platform={status.platform} />
      ))}
      {status.hotkeyErrors.length > 0 && (
        <p className="text-[12px] text-rose-600 dark:text-rose-400">Taken by another app: {status.hotkeyErrors.join('; ')}</p>
      )}
    </div>
  )
}

/** Click, then press the new keys. Escape cancels; the cross clears it. */
function HotkeyRow({ name, label, accelerator, platform }: { name: HotkeyName; label: string; accelerator: string; platform: string }) {
  const [recording, setRecording] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)

  useEffect(() => {
    if (!recording) return
    api.pauseHotkeys(true) // so pressing a shortcut that's already set doesn't fire it
    const onKey = (e: KeyboardEvent): void => {
      e.preventDefault()
      e.stopPropagation()
      if (e.code === 'Escape' && !e.metaKey && !e.ctrlKey && !e.altKey) return setRecording(false)
      const next = acceleratorFor(e, isMac(platform))
      if (!next) return // a modifier on its own, or no modifier yet: keep listening
      setRecording(false)
      void api.setHotkey(name, next).then(setProblem)
    }
    const stop = (): void => setRecording(false)
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('blur', stop)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('blur', stop)
      api.pauseHotkeys(false)
    }
  }, [recording, name, platform])

  const detail = problem ?? (recording ? 'Press the keys, with Cmd/Ctrl or Alt. Escape cancels.' : null)
  return (
    <div className="flex items-center gap-3">
      <div className="min-w-0 flex-1">
        <div>{label}</div>
        {detail && <div className={cx('text-[12px]', problem ? 'text-rose-600 dark:text-rose-400' : 'text-zinc-500')}>{detail}</div>}
      </div>
      <button
        type="button"
        onClick={() => {
          setProblem(null)
          setRecording(!recording)
        }}
        title={accelerator ? 'Click, then press new keys' : 'Click, then press the keys you want'}
        className={cx(
          'no-drag min-w-[104px] rounded-md border px-2 py-1 text-center text-[11.5px] transition-colors',
          recording
            ? 'border-claude-500 bg-claude-50 text-claude-700 dark:bg-claude-600/10 dark:text-claude-300'
            : accelerator
              ? 'border-zinc-300 bg-zinc-50/70 text-zinc-700 hover:border-claude-400 dark:border-white/20 dark:bg-white/10 dark:text-zinc-200'
              : 'border-dashed border-zinc-300 text-zinc-500 hover:border-claude-400 hover:text-zinc-800 dark:border-white/20 dark:text-zinc-400 dark:hover:text-zinc-100'
        )}
      >
        {recording ? 'Press keys…' : accelerator ? hotkeyLabel(accelerator, platform) : 'Set shortcut'}
      </button>
      <IconButton
        title="Clear this shortcut"
        disabled={!accelerator}
        onClick={() => {
          setProblem(null)
          void api.setHotkey(name, '').then(setProblem)
        }}
        className={cx('h-6 w-6', !accelerator && 'invisible')}
      >
        <CloseIcon size={12} />
      </IconButton>
    </div>
  )
}
