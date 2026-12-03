// Types and IPC channels shared by the main process, the preload script and the UI.
// Type-only imports from ./schema, so the UI bundle doesn't pull in zod.
import type { z } from 'zod'
import type * as S from './schema'
import type { CodeTrace, Lesson } from './trace'

export type Subject = z.infer<typeof S.Subject>
export type GapType = z.infer<typeof S.GapType>
export type TurnKind = z.infer<typeof S.TurnKind>
export type Verdict = z.infer<typeof S.Verdict>
export type Expects = z.infer<typeof S.Expects>
export type PlanStep = z.infer<typeof S.PlanStep>
/** A visual frame. Conventions: "" = no label, -1 = none (see schema.ts). */
export type Scene = z.infer<typeof S.Scene>
export type Visual = z.infer<typeof S.Visual>

// App-side shapes: the wire format's "", -1 and "none" placeholders become null here.

export interface Gap {
  type: GapType
  topic: string
}

export interface AnswerCheck {
  kind: z.infer<typeof S.CheckKind>
  reference: string // math.js syntax; for 'antiderivative' the integrand
  variable: string | null
  unit: string | null
}

export interface TutorTurn {
  kind: TurnKind
  message: string // Markdown, math in $...$
  hintLevel: number // 0 = none, 1..5 = hint ladder
  verdict: Verdict
  plan: PlanStep[]
  gap: Gap | null
  expects: Expects
  choices: string[]
  visual: Visual | null
  check: AnswerCheck | null
}

export interface ProblemInfo {
  subject: Subject
  title: string
  summary: string
  language: string | null
  hiddenSolution: string // NEVER sent to the UI
}

export interface Recap {
  explainBack: string
  gaps: Gap[]
  similarProblem: string | null
}

export interface TutorReplyT {
  problem: ProblemInfo | null
  turn: TutorTurn
  recap: Recap | null
}

// ---------- what the UI sees (no hidden solution, no check reference) ----------

export type ProblemView = Omit<ProblemInfo, 'hiddenSolution'>

/** A tutor turn as shown in the UI: the answer-check reference is stripped out. */
export type TurnView = Omit<TutorTurn, 'check'> & {
  checkKind: AnswerCheck['kind'] | null
  animation: TurnAnimation | null // set when the student asked for this turn with an animate button
}

// ---------- animation ----------

/** The student asked for this turn with Animate: its visual plays in the visual island window. */
export interface TurnAnimation {
  requested: true
}

/** main -> stage window: the highlight on the student's code while an Animate run plays
 *  (drawn while view.playback is set). `island` is the visual island window, for the arrow. */
export interface StageIsland {
  view: IslandView | null
  island: Rect | null // in the same display coordinates as view.spot
}

export interface CheckResult {
  status: 'match' | 'mismatch' | 'missing_units' | 'wrong_units' | 'unparseable'
  detail: string
}

export type InputKind = 'text' | 'math' | 'code' | 'recall'

export type ThreadItem =
  | { id: string; role: 'tutor'; turn: TurnView; at: number }
  | { id: string; role: 'student'; text: string; as: InputKind; check: CheckResult | null; at: number }
  | { id: string; role: 'system'; text: string; at: number }

export interface StuckState {
  level: 0 | 1 | 2 // 0 fine, 1 glow, 2 "Stuck?" bubble
  reason: string | null
}

export interface RecapView extends Recap {
  hintsUsed: number
  attempts: number
  solved: boolean
  revealed: boolean
  afterItemId: string // show the recap card right after this thread item
}

export interface SessionView {
  id: string
  startedAt: number
  problem: ProblemView | null
  plan: PlanStep[]
  thread: ThreadItem[]
  expects: Expects
  choices: string[]
  attempts: number
  wrongStreak: number
  hintsUsed: number
  revealAllowed: boolean
  revealed: boolean
  solved: boolean
  busy: string | null // e.g. "Reading your screen…"
  error: string | null
  stuck: StuckState
  recap: RecapView | null
}

export type UserAction =
  | 'hint'
  | 'next'
  | 'check_my_work'
  | 'reveal'
  | 'im_fine'
  | 'finish'
  | 'new'
  | 'retry'
  | 'animate'
  | 'example'

/** The student clicked a plan step: stuck on the current one, back to a done one, or "I've done this" on a locked one. */
export type StepIntent = 'stuck' | 'revisit' | 'claim'

/** 'wide' = expanded with the animation pane next to the conversation (explain mode). */
export type WindowMode = 'compact' | 'expanded' | 'wide'

export interface AppStatus {
  platform: string
  provider: 'anthropic' | 'bedrock' | 'clueless' | null // null = not signed in and no keys on this computer
  model: string | null
  region: string | null // Bedrock only
  hasDeepgramKey: boolean
  screenAccess: 'granted' | 'denied' | 'not-determined' | 'restricted' | 'unknown'
  hotkeys: Hotkeys // '' = not set (the student picks them in Settings)
  hotkeyErrors: string[]
  envFile: string // where to put API keys / AWS settings
  account: AccountState
}

/** Signing in to Clueless. `configured` is false in a build without a server (keys in .env only). */
export interface AccountState {
  configured: boolean
  signedIn: boolean
  email: string | null
}

/** The plan and this month's spend, from the server. Amounts in millionths of a dollar. */
export interface AccountUsage {
  email: string | null
  plan: 'free' | 'pro'
  spentMicro: number
  limitMicro: number
  resetsAt: string // ISO time
  /** Checkout for Pro, for this user (null when payments aren't set up on the server). */
  upgradeUrl?: string | null
  /** Where a Pro user manages or cancels the subscription. */
  manageUrl?: string | null
}

export type AccountResult = { ok: true } | { ok: false; message: string }

// ---------- memory ----------

export interface GapRecord {
  id: string
  subject: Subject
  type: GapType
  topic: string
  timesSeen: number
  firstSeen: string
  lastSeen: string
}


export interface MemoryView {
  gaps: GapRecord[]
  sessions: number
}

// ---------- the main window: history, flashcards, setup ----------

/** A past problem, as listed in History. */
export interface SessionSummary {
  id: string
  startedAt: string
  endedAt: string
  subject: Subject
  title: string
  solved: boolean
  hintsUsed: number
  turns: number
}

/** A past problem with its conversation (read-only: the tutor's state isn't kept). */
export interface SessionDetail extends SessionSummary {
  attempts: number
  revealed: boolean
  gaps: Gap[]
  thread: { role: 'tutor' | 'student'; text: string; kind?: TurnKind }[]
}

/** A saved answer to review later. Reviewed with a Leitner box: right moves it up a box (seen less
 *  often), wrong sends it back to box 1. */
export interface Flashcard {
  id: string
  subject: Subject
  topic: string // what it's about; cards are grouped by it
  front: string // the question (Markdown)
  back: string // the answer (Markdown)
  source: 'tutor' | 'ask' | 'recap' | 'manual'
  createdAt: string
  box: number // 1..5
  due: string // ISO time it's next shown
  reviews: number
}

export interface FlashcardInput {
  subject?: Subject
  topic: string
  front: string
  back: string
  source?: Flashcard['source']
}

/** What Clueless may do on this computer. macOS asks for each; elsewhere they're 'granted'. */
export interface PermissionsState {
  screen: AppStatus['screenAccess']
  microphone: 'granted' | 'denied' | 'not-determined' | 'restricted' | 'unknown'
  accessibility: boolean
}

export type PermissionKind = 'screen' | 'microphone' | 'accessibility'

/** The global shortcuts: read the screen, select an area, talk, show or hide the island. */
export type HotkeyName = 'ask' | 'area' | 'voice' | 'island'
/** Electron accelerators, e.g. "CommandOrControl+Shift+Space". '' = not set. */
export type Hotkeys = Record<HotkeyName, string>

export interface AppSettings {
  openAtLogin: boolean
  /** Show the main window when Clueless starts (otherwise it starts in the menu bar). */
  openMainOnLaunch: boolean
  /** First-run setup (sign in, permissions) is done. */
  setupDone: boolean
}

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

// ---------- IPC ----------

export const IPC = {
  // main -> UI
  session: 'session:update', // SessionView | null
  status: 'app:status-update', // AppStatus
  // UI -> main (send)
  ask: 'user:ask', // 'screen' | 'area'
  askText: 'user:ask-text', // the problem typed or pasted as text
  send: 'user:send', // { text, as }
  action: 'user:action', // UserAction
  step: 'user:step', // { id, intent }: a plan step was clicked
  setSubject: 'user:subject', // Subject
  windowMode: 'window:mode', // WindowMode
  fitHeight: 'window:fit-height', // number: the panel's height in px; the window follows it
  resizeWidth: 'window:resize-width', // { width, anchor }: the student dragged a side edge
  hide: 'window:hide',
  quit: 'app:quit',
  openScreenSettings: 'app:open-screen-settings',
  areaDone: 'area:done', // Rect
  areaCancel: 'area:cancel',
  // UI -> main (invoke)
  getStatus: 'app:get-status',
  getSession: 'session:get',
  getMemory: 'memory:get',
  // The click-through window over the student's code, for an Animate run's line highlight
  stageIsland: 'stage:island', // main -> stage window: StageIsland
  // Voice: one recording ("utterance") at a time, identified by an id the UI makes up
  voiceToggle: 'voice:toggle', // main -> UI: the voice hotkey was pressed
  voiceStart: 'voice:start', // UI -> main: utterance id
  voiceAudio: 'voice:audio', // UI -> main: { id, chunk } (MediaRecorder webm/opus bytes)
  voiceStop: 'voice:stop', // UI -> main: utterance id; finish and send the final transcript
  voiceCancel: 'voice:cancel', // UI -> main: utterance id; drop it, no transcript
  voiceTranscript: 'voice:transcript', // main -> UI: VoiceTranscript
  voiceState: 'voice:state', // main -> UI: VoiceStateEvent
  voiceMicAccess: 'voice:mic-access', // UI -> main (invoke): ask the OS for the microphone -> boolean
  voiceTts: 'voice:tts', // UI -> main (invoke): TtsRequest -> TtsResult (ElevenLabs audio)
  // Signing in (invoke)
  accountSendCode: 'account:send-code', // email -> AccountResult
  accountVerify: 'account:verify', // { email, code } -> AccountResult
  accountSignOut: 'account:sign-out', // -> void
  accountUsage: 'account:usage', // -> AccountUsage | null
  // The main window
  openMain: 'main:open', // UI -> main: show the main window (from the panel or the tray)
  showPanel: 'main:show-panel', // UI -> main: show the floating panel
  askFromMain: 'main:ask', // UI -> main: hide the main window, then read the screen ('screen' | 'area')
  memoryChanged: 'memory:changed', // main -> UI: history or flashcards changed
  historyList: 'history:list', // invoke -> SessionSummary[]
  historyGet: 'history:get', // invoke id -> SessionDetail | null
  historyDelete: 'history:delete', // invoke id -> void
  cardsList: 'cards:list', // invoke -> Flashcard[]
  cardsAdd: 'cards:add', // invoke FlashcardInput -> Flashcard | null
  cardsUpdate: 'cards:update', // invoke { id, patch } -> void
  cardsDelete: 'cards:delete', // invoke id -> void
  cardsReview: 'cards:review', // invoke { id, knew } -> void
  permissions: 'app:permissions', // invoke -> PermissionsState
  requestPermission: 'app:request-permission', // invoke PermissionKind -> PermissionsState
  getSettings: 'settings:get', // invoke -> AppSettings
  setSettings: 'settings:set', // invoke Partial<AppSettings> -> AppSettings
  setHotkey: 'settings:hotkey', // invoke { name, accelerator } ('' clears it) -> string | null (why it can't be used)
  pauseHotkeys: 'settings:hotkeys-pause', // UI -> main: boolean; off while a new shortcut is being recorded
  openExternal: 'app:open-external' // UI -> main: an https URL (upgrade, privacy)
} as const

// ---------- voice ----------

/** Live transcript of one utterance. `final` arrives at most once, when the student has paused. */
export interface VoiceTranscript {
  id: string
  text: string // everything heard so far
  interim: string // the end of `text` that may still change ("" once final)
  final: boolean
}

/** Deepgram connection state for one utterance. 'closed' always comes last. */
export type VoiceStateEvent =
  | { id: string; state: 'listening' }
  | { id: string; state: 'closed'; reason: 'done' | 'no-speech' | 'cancelled' }
  | { id: string; state: 'error'; message: string }

/** One piece of a reply to read aloud; the neighbouring text keeps the intonation natural. */
export interface TtsRequest {
  text: string
  previousText?: string
  nextText?: string
}

export type TtsResult =
  | { ok: true; audio: ArrayBuffer; mime: string }
  | { ok: false; reason: 'no-key' | 'error'; message: string }

/** The API the preload script exposes to the UI as `window.clueless`. */
export interface CluelessApi {
  getStatus(): Promise<AppStatus>
  getSession(): Promise<SessionView | null>
  onSession(cb: (view: SessionView | null) => void): () => void
  onStatus(cb: (status: AppStatus) => void): () => void
  ask(mode: 'screen' | 'area'): void
  askText(text: string): void
  send(input: { text: string; as: InputKind }): void
  action(action: UserAction): void
  step(id: number, intent: StepIntent): void
  setSubject(subject: Subject): void
  setWindowMode(mode: WindowMode): void
  fitHeight(px: number): void
  /** Set the window width; `anchor` is the edge that stays put. */
  resizeWidth(width: number, anchor: 'left' | 'right'): void
  hide(): void
  quit(): void
  openScreenSettings(): void
  getMemory(): Promise<MemoryView>
  areaDone(rect: Rect): void
  areaCancel(): void
  // voice
  micAccess(): Promise<boolean>
  voiceStart(id: string): void
  voiceAudio(id: string, chunk: ArrayBuffer): void
  voiceStop(id: string): void
  voiceCancel(id: string): void
  onVoiceTranscript(cb: (t: VoiceTranscript) => void): () => void
  onVoiceState(cb: (e: VoiceStateEvent) => void): () => void
  onVoiceToggle(cb: () => void): () => void
  tts(req: TtsRequest): Promise<TtsResult>
  sendCode(email: string): Promise<AccountResult>
  verifyCode(email: string, code: string): Promise<AccountResult>
  signOut(): Promise<void>
  getUsage(): Promise<AccountUsage | null>
  onStageIsland(cb: (show: StageIsland) => void): () => void
  // the main window
  openMain(): void
  showPanel(): void
  askFromMain(mode: 'screen' | 'area'): void
  onMemoryChanged(cb: () => void): () => void
  listHistory(): Promise<SessionSummary[]>
  getHistory(id: string): Promise<SessionDetail | null>
  deleteHistory(id: string): Promise<void>
  listCards(): Promise<Flashcard[]>
  addCard(card: FlashcardInput): Promise<Flashcard | null>
  updateCard(id: string, patch: Partial<Pick<Flashcard, 'topic' | 'front' | 'back'>>): Promise<void>
  deleteCard(id: string): Promise<void>
  reviewCard(id: string, knew: boolean): Promise<void>
  getPermissions(): Promise<PermissionsState>
  requestPermission(kind: PermissionKind): Promise<PermissionsState>
  getSettings(): Promise<AppSettings>
  setSettings(patch: Partial<AppSettings>): Promise<AppSettings>
  /** Set a shortcut ('' clears it). Resolves to why it can't be used, or null when it's set. */
  setHotkey(name: HotkeyName, accelerator: string): Promise<string | null>
  /** Turn the shortcuts off while the student presses a new one, so it doesn't fire. */
  pauseHotkeys(paused: boolean): void
  openExternal(url: string): void
}

// ---------- the island: highlight -> Ask or Animate -> text in the panel, the animation in the visual island ----------

/** idle = nothing asked · thinking = waiting for Claude · answer = the reply is in the panel. */
export type IslandPhase = 'idle' | 'thinking' | 'answer'

export interface IslandMessage {
  role: 'student' | 'clueless'
  text: string
}

/** Where the highlighted lines are on screen, in display coordinates (DIP). */
export interface CodeSpot {
  displayId: number
  left: number
  width: number
  top: number // top of the first highlighted line
  lineHeight: number // 0 = line positions unknown: only the variables card is drawn, at (left, top)
  lines: number
}

/** The animation: in the visual island, and highlighted on the student's code. */
export interface IslandPlayback {
  nonce: number // new on every (re)play
  index: number // the step on screen; -1 = the short intro before step 1
  playing: boolean // false = paused, or finished on the last step
}

/** Animation speeds the visual island's speed button goes through. */
export const SPEEDS = [0.5, 1, 1.5, 2] as const

export interface IslandView {
  askOnHighlight: boolean // the pill's switch: show Ask / Animate after a highlight
  animate: boolean // this conversation was started with Animate (its follow-ups animate too)
  phase: IslandPhase
  snippet: string | null // the highlighted text being discussed
  messages: IslandMessage[]
  trace: CodeTrace | null // the latest reply's code trace (kept for Replay)
  lesson: Lesson | null // or its concept animation, when the highlight isn't code
  spot: CodeSpot | null // where the highlight is on screen
  spotLost: boolean // the page scrolled: the highlight on the code is hidden, the island plays on
  playback: IslandPlayback | null // set while the animation is up
  speed: number // one of SPEEDS
  voice: boolean // the visual island reads each step aloud, and the animation waits for it
  busySince: number | null // when the current Claude call started
  error: string | null
  notice: string | null // e.g. why the highlight on the code went away
}

/** How many steps the latest answer's animation has (a code trace or a lesson). */
export function stepCount(view: Pick<IslandView, 'trace' | 'lesson'>): number {
  return view.trace?.steps.length ?? view.lesson?.steps.length ?? 0
}

export const ISLAND_IPC = {
  view: 'island:view', // main -> UI: IslandView
  getView: 'island:get-view', // invoke
  setAskOnHighlight: 'island:ask-on-highlight', // boolean
  followUp: 'island:follow-up', // string
  close: 'island:close', // close the Ask card (and the animation)
  hide: 'island:hide',
  resize: 'island:resize', // { width, height } of the pill
  resizeVisual: 'island:resize-visual', // { width, height } of the visual island
  ask: 'island:ask', // { animate }: Ask or Animate next to the cursor was clicked
  play: 'island:play',
  pause: 'island:pause',
  step: 'island:step', // number: -1 back, +1 forward
  replay: 'island:replay',
  stop: 'island:stop', // take the animation off the screen
  speed: 'island:speed', // number: one of SPEEDS
  voice: 'island:voice', // boolean: read the steps aloud
  stepDone: 'island:step-done', // { nonce, index }: the visual island finished reading this step aloud
  narrated: 'island:narrated' // boolean: the visual island is reading steps aloud
} as const

/** The API the preload script exposes as `window.island` (the pill, the Ask / Animate buttons,
 *  the panel's Ask card, the visual island and the stage). */
export interface IslandApi {
  getView(): Promise<IslandView>
  onView(cb: (view: IslandView) => void): () => void
  setAskOnHighlight(on: boolean): void
  followUp(text: string): void
  close(): void
  hide(): void
  resize(size: { width: number; height: number }): void
  resizeVisual(size: { width: number; height: number }): void
  ask(animate: boolean): void
  play(): void
  pause(): void
  step(delta: number): void
  replay(): void
  stop(): void
  setSpeed(speed: number): void
  setVoice(on: boolean): void
  stepDone(nonce: number, index: number): void
  setNarrated(on: boolean): void
}
