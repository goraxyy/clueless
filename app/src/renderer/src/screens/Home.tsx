// The big window's header, the small window's bar, settings, setup banners and the empty
// "stuck on something?" screen.
import { useEffect, useRef, useState, type ButtonHTMLAttributes, type FormEvent } from 'react'
import type { AccountState, AccountUsage, AppStatus, StuckState } from '../../../shared/contracts'
import { api } from '../api'
import {
  BulbIcon,
  ExpandIcon,
  FileIcon,
  GapsIcon,
  GearIcon,
  LayersIcon,
  Logo,
  MinusIcon,
  MonitorIcon,
  PlusIcon,
  PowerIcon,
  SelectAreaIcon,
  SendIcon,
  SparkleIcon,
  SpeakerIcon,
  SpeakerOffIcon
} from '../components/icons'
import { MicButton } from '../components/MicButton'
import { Button, cx, hotkeyLabel, IconButton } from '../components/ui'
import type { VoiceConversation } from '../voice/useVoiceConversation'

export type Glass = 'glass' | 'clear' | 'solid'
export const GLASS_ALPHA: Record<Glass, number> = { glass: 0.62, clear: 0.38, solid: 0.96 }
const NEXT_GLASS: Record<Glass, Glass> = { glass: 'clear', clear: 'solid', solid: 'glass' }

/** The big window's top bar: your gaps, shrink to the small window, and settings on the right. */
export function Header({
  stuck,
  menuOpen,
  onToggleMenu,
  onShrink,
  onOpenGaps
}: {
  stuck: StuckState | null
  menuOpen: boolean
  onToggleMenu: () => void
  onShrink: () => void
  onOpenGaps: () => void
}) {
  return (
    <header className="drag relative flex h-11 shrink-0 items-center gap-2 border-b border-zinc-900/10 pl-3 pr-2 dark:border-white/10">
      <div className="flex h-[26px] w-[26px] items-center justify-center rounded-[7px] bg-gradient-to-b from-claude-400 to-claude-500 text-white shadow-sm">
        <Logo size={14} />
      </div>
      <span className="text-[14.5px] font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">Clueless</span>
      {stuck && stuck.level > 0 && (
        <span
          className={cx('glow-dot h-2.5 w-2.5 rounded-full bg-claude-500', stuck.level === 2 && 'bg-claude-600')}
          title={stuck.reason ?? 'Stuck?'}
        />
      )}
      <div className="ml-auto flex items-center gap-1">
        <HeaderButton title="Your gaps" onClick={onOpenGaps}>
          <GapsIcon size={15} />
        </HeaderButton>
        <HeaderButton title="Shrink to the small window" onClick={onShrink}>
          <MinusIcon size={15} />
        </HeaderButton>
        <SettingsButton open={menuOpen} onClick={onToggleMenu} />
      </div>
    </header>
  )
}

/**
 * The small window: the logo reads the screen, the box takes a typed question (or answer), the mic
 * talks to Clueless, the speaker turns its spoken replies on or off. Drag it anywhere.
 */
export function CompactBar({
  conv,
  busy,
  menuOpen,
  onToggleMenu,
  onExpand,
  onSubmit
}: {
  conv: VoiceConversation
  busy: boolean // the tutor is working
  menuOpen: boolean
  onToggleMenu: () => void
  onExpand: () => void
  onSubmit: (text: string) => void
}) {
  const [text, setText] = useState('')
  const submit = (): void => {
    if (!text.trim() || busy) return
    onSubmit(text.trim())
    setText('')
  }
  return (
    <div className="drag flex h-[52px] items-center gap-1.5 pl-2.5 pr-2">
      <button
        type="button"
        onClick={() => api.ask('screen')}
        disabled={busy}
        title="Read my screen"
        className="no-drag flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[8px] bg-gradient-to-b from-claude-400 to-claude-500 text-white shadow-sm transition hover:brightness-110 active:brightness-95 disabled:opacity-60"
      >
        <Logo size={16} />
      </button>
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            submit()
          }
        }}
        placeholder={busy ? 'Clueless is thinking…' : 'Ask Clueless…'}
        title="Type a question or an answer, then press Enter"
        className="no-drag h-[34px] min-w-0 flex-1 rounded-full border border-zinc-900/10 bg-white/55 px-3 text-[13.5px] text-zinc-900 outline-none transition-colors placeholder:text-zinc-400 focus:border-claude-400/70 dark:border-white/15 dark:bg-white/[0.06] dark:text-zinc-50 dark:placeholder:text-zinc-500"
      />
      <MicButton conv={conv} disabled={busy} round />
      <button
        type="button"
        title={conv.enabled ? 'Clueless reads its replies aloud. Click to mute' : 'Have Clueless read its replies aloud'}
        aria-pressed={conv.enabled}
        onClick={() => conv.setEnabled(!conv.enabled)}
        className={cx(
          // same circle as the mic next to it
          'no-drag relative flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full border border-zinc-900/10 bg-zinc-900/5 transition-colors hover:bg-zinc-900/10 dark:border-white/15 dark:bg-white/5 dark:hover:bg-white/10',
          conv.enabled ? 'text-claude-500 dark:text-claude-400' : 'text-zinc-400 dark:text-zinc-500'
        )}
      >
        {conv.enabled ? <SpeakerIcon size={17} /> : <SpeakerOffIcon size={17} />}
      </button>
      <HeaderButton title="Expand" onClick={onExpand}>
        <ExpandIcon size={14} />
      </HeaderButton>
      <SettingsButton open={menuOpen} onClick={onToggleMenu} />
    </div>
  )
}

function SettingsButton({ open, onClick }: { open: boolean; onClick: () => void }) {
  return (
    <HeaderButton title="Settings" onClick={onClick} aria-expanded={open} className={open ? 'bg-zinc-900/5 text-zinc-900 dark:bg-white/10 dark:text-white' : undefined}>
      <GearIcon size={15} />
    </HeaderButton>
  )
}

/**
 * Settings: transparency, a new session, quit. A card of its own that slides down: under the small
 * window (which keeps its shape), or over the big window's content, under its top bar.
 */
export function SettingsMenu({
  glass,
  onGlass,
  onNewSession,
  onClose,
  overContent,
  account
}: {
  glass: Glass
  onGlass: (g: Glass) => void
  onNewSession: () => void
  onClose: () => void
  overContent: boolean // the big window: float over its content instead of below the bar
  account?: AccountState
}) {
  const row =
    'no-drag flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[12.5px] text-zinc-700 hover:bg-zinc-900/5 dark:text-zinc-200 dark:hover:bg-white/10'
  return (
    <>
      <div className="no-drag fixed inset-0 z-10" onClick={onClose} />
      <div
        className={cx(
          'sheet-in glass-panel z-20 rounded-2xl p-1 shadow-xl',
          overContent ? 'absolute right-2 top-[46px] w-56' : 'relative mt-1.5'
        )}
      >
        <button type="button" onClick={() => onGlass(NEXT_GLASS[glass])} className={row} title="Click to change how see-through the panel is">
          <LayersIcon size={14} className="shrink-0 text-zinc-500 dark:text-zinc-400" />
          Transparency
          <span className="ml-auto capitalize text-zinc-400">{glass}</span>
        </button>
        <button type="button" onClick={() => { onClose(); api.openMain() }} className={row} title="History, flashcards, your account and settings">
          <ExpandIcon size={14} className="shrink-0 text-zinc-500 dark:text-zinc-400" />
          Open Clueless
        </button>
        <button type="button" onClick={onNewSession} className={row} title="Start over: clears the problem and any Ask">
          <PlusIcon size={14} className="shrink-0 text-zinc-500 dark:text-zinc-400" />
          New session
        </button>
        {account?.signedIn && <AccountRows email={account.email} rowClass={row} />}
        <button
          type="button"
          onClick={() => api.quit()}
          className={cx(row, 'text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10')}
        >
          <PowerIcon size={14} className="shrink-0" /> Quit Clueless
        </button>
      </div>
    </>
  )
}

function HeaderButton({ className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <IconButton
      className={cx('h-7 w-7 rounded-md text-zinc-500 dark:text-zinc-300 dark:hover:text-white', className)}
      {...rest}
    />
  )
}

export function Banners({ status }: { status: AppStatus | null }) {
  if (!status) return null
  const screenBlocked = status.platform === 'darwin' && (status.screenAccess === 'denied' || status.screenAccess === 'restricted')
  return (
    <>
      {!status.provider && status.account.configured && <SignIn />}
      {!status.provider && !status.account.configured && (
        <div className="border-b border-claude-200 bg-claude-50/80 px-3 py-2 text-xs text-claude-900 dark:border-claude-600/30 dark:bg-claude-600/10 dark:text-claude-200">
          <span className="font-semibold">Connect Claude.</span> In{' '}
          <code className="selectable break-all font-mono">{status.envFile}</code> set{' '}
          <span className="font-semibold">Bedrock:</span> <code className="font-mono">AWS_REGION</code> and{' '}
          <code className="font-mono">AWS_BEARER_TOKEN_BEDROCK</code> (or <code className="font-mono">AWS_PROFILE</code> / access
          keys), <span className="font-semibold">or</span> <code className="font-mono">ANTHROPIC_API_KEY</code>. Then press Ask.
        </div>
      )}
      {screenBlocked && (
        <div className="flex items-center gap-2 border-b border-claude-200 bg-claude-50 px-3 py-2 text-xs text-claude-900 dark:border-claude-600/30 dark:bg-claude-600/10 dark:text-claude-200">
          <span className="flex-1">
            <span className="font-semibold">Clueless can't see your screen.</span> Allow Screen Recording, then restart Clueless.
          </span>
          <Button variant="chip" onClick={() => api.openScreenSettings()}>
            Open settings
          </Button>
        </div>
      )}
      {status.hotkeyErrors.length > 0 && (
        <div className="border-b border-zinc-900/10 bg-zinc-50/70 px-3 py-1.5 text-[11px] text-zinc-500 dark:border-white/10 dark:bg-black/35 dark:text-zinc-400">
          Hotkey problem: {status.hotkeyErrors.join('; ')}. Use the buttons instead.
        </div>
      )}
    </>
  )
}

export function EmptyState({ status }: { status: AppStatus | null }) {
  const [text, setText] = useState('')
  const input = useRef<HTMLTextAreaElement>(null)
  // No hotkeys are set until the student picks them in Settings.
  const keyHint = (accelerator: string | undefined): string => (accelerator ? ` (${hotkeyLabel(accelerator, status?.platform)})` : '')
  const askKey = keyHint(status?.hotkeys.ask)
  const areaKey = keyHint(status?.hotkeys.area)
  const start = (): void => {
    if (text.trim()) api.askText(text.trim())
  }

  return (
    <div className="flex flex-col">
      <div className="flex flex-col items-center px-8 pb-4 pt-6 text-center">
        <SparkleIcon size={22} strokeWidth={1.6} className="text-claude-500 dark:text-claude-400" />
        <h1 className="mt-3 text-[18px] font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">Stuck on something?</h1>
        <p className="mt-0.5 text-[12.5px] text-zinc-500 dark:text-zinc-400">Let&apos;s work through it together.</p>
        <button
          type="button"
          onClick={() => api.ask('screen')}
          title={`Read my screen${askKey}`}
          className="no-drag mt-5 flex h-10 w-full items-center justify-center gap-2.5 rounded-[10px] bg-gradient-to-b from-claude-400 to-claude-500 text-[13px] font-semibold text-white shadow-[0_6px_20px_-6px_rgb(217_119_87/0.55)] transition hover:brightness-105 active:brightness-95"
        >
          <MonitorIcon size={16} strokeWidth={1.8} /> Read my screen
        </button>
        <div className="mt-4 flex w-full items-center gap-3 text-[11.5px] text-zinc-400 dark:text-zinc-500">
          <span className="h-px flex-1 bg-zinc-900/10 dark:bg-white/10" />
          or
          <span className="h-px flex-1 bg-zinc-900/10 dark:bg-white/10" />
        </div>
        <div className="mt-2 grid w-full grid-cols-2">
          <button
            type="button"
            onClick={() => api.ask('area')}
            title={`Select just the problem${areaKey}`}
            className="no-drag flex items-center justify-center gap-2 rounded-lg py-2 text-[12.5px] text-zinc-600 transition-colors hover:bg-zinc-900/5 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-white/5 dark:hover:text-white"
          >
            <SelectAreaIcon size={17} strokeWidth={1.6} /> Select area
          </button>
          <button
            type="button"
            onClick={() => input.current?.focus()}
            title="Type or paste the problem below"
            className="no-drag flex items-center justify-center gap-2 rounded-lg py-2 text-[12.5px] text-zinc-600 transition-colors hover:bg-zinc-900/5 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-white/5 dark:hover:text-white"
          >
            <FileIcon size={17} strokeWidth={1.6} /> Paste a problem
          </button>
        </div>
      </div>
      <div className="px-2 pb-2">
        <div className="flex items-center gap-2.5 rounded-xl border border-zinc-900/10 bg-white/50 py-1.5 pl-3 pr-1.5 transition-colors focus-within:border-claude-400/70 dark:border-white/15 dark:bg-white/[0.03]">
          <BulbIcon size={16} strokeWidth={1.6} className="shrink-0 text-zinc-500 dark:text-zinc-300" />
          <textarea
            ref={input}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                start()
              }
            }}
            rows={1}
            placeholder="Paste your question, code, or problem..."
            className="no-drag max-h-32 min-h-[1.25rem] flex-1 resize-none bg-transparent py-0.5 text-[12.5px] text-zinc-900 outline-none placeholder:text-zinc-400 dark:text-zinc-50 dark:placeholder:text-zinc-400"
          />
          <button
            type="button"
            onClick={start}
            disabled={!text.trim()}
            title="Start (Enter)"
            className="no-drag flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-zinc-900/5 text-zinc-500 transition-colors enabled:hover:bg-claude-500 enabled:hover:text-white disabled:cursor-default dark:bg-white/10 dark:text-zinc-300"
          >
            <SendIcon size={14} />
          </button>
        </div>
      </div>
    </div>
  )
}

/** Not signed in: email, then the 6-digit code from the email. */
function SignIn() {
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: FormEvent): Promise<void> => {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError(null)
    const result = sent ? await api.verifyCode(email, code) : await api.sendCode(email)
    setBusy(false)
    if (!result.ok) return setError(result.message)
    if (!sent) setSent(true) // signed in: the status update replaces this banner
  }

  const input =
    'no-drag selectable h-7 min-w-0 flex-1 rounded-md border border-claude-200 bg-white/80 px-2 text-xs text-zinc-900 outline-none focus:border-claude-400 dark:border-claude-600/40 dark:bg-black/30 dark:text-zinc-100'
  return (
    <form
      onSubmit={submit}
      className="border-b border-claude-200 bg-claude-50/80 px-3 py-2 text-xs text-claude-900 dark:border-claude-600/30 dark:bg-claude-600/10 dark:text-claude-200"
    >
      <div className="mb-1.5">
        <span className="font-semibold">Sign in to Clueless.</span>{' '}
        {sent ? <>We sent a code to {email}.</> : <>We'll email you a code.</>}
      </div>
      <div className="flex items-center gap-1.5">
        {sent ? (
          <input
            key="code"
            className={cx(input, 'font-mono tracking-widest')}
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="123456"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 10))}
            autoFocus
          />
        ) : (
          <input
            key="email"
            className={input}
            type="email"
            autoComplete="email"
            placeholder="you@school.edu"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoFocus
          />
        )}
        <Button variant="chip" type="submit" disabled={busy}>
          {busy ? '…' : sent ? 'Sign in' : 'Send code'}
        </Button>
      </div>
      {error && <div className="mt-1.5 text-rose-600 dark:text-rose-400">{error}</div>}
      {sent && (
        <button
          type="button"
          className="no-drag mt-1.5 underline decoration-claude-300 underline-offset-2"
          onClick={() => {
            setSent(false)
            setCode('')
            setError(null)
          }}
        >
          Use another email
        </button>
      )}
    </form>
  )
}

/** Settings, signed in: who, the plan and this month's use, and sign out. */
function AccountRows({ email, rowClass }: { email: string | null; rowClass: string }) {
  const [usage, setUsage] = useState<AccountUsage | null>(null)
  useEffect(() => {
    let live = true
    void api.getUsage().then((u) => live && setUsage(u))
    return () => {
      live = false
    }
  }, [])
  const used = usage && usage.limitMicro > 0 ? Math.min(100, Math.round((usage.spentMicro / usage.limitMicro) * 100)) : null
  return (
    <>
      <div className="mx-2.5 my-1 border-t border-zinc-900/10 dark:border-white/10" />
      <div className="px-2.5 py-1 text-[11.5px] text-zinc-500 dark:text-zinc-400">
        <div className="truncate text-zinc-700 dark:text-zinc-200">{email}</div>
        {usage && (
          <>
            <div className="mt-0.5">
              {usage.plan === 'pro' ? 'Pro' : 'Free'} · {used}% used this month
            </div>
            <div className="mt-1 h-1 overflow-hidden rounded-full bg-zinc-900/10 dark:bg-white/10">
              <div className="h-full rounded-full bg-claude-500" style={{ width: `${used}%` }} />
            </div>
          </>
        )}
      </div>
      <button type="button" onClick={() => void api.signOut()} className={rowClass}>
        <PowerIcon size={14} className="shrink-0 text-zinc-500 dark:text-zinc-400" />
        Sign out
      </button>
    </>
  )
}
