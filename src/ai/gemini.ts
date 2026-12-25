/**
 * Gemini 호출 — SoCall `backend/llm.py`의 키 풀과 오류 분류를 옮긴 것(TRD §7).
 * 키는 헤더로만 보내고, 콘솔에는 아무것도 남기지 않는다.
 */

export const MODEL = 'gemini-3.1-flash-lite'
const API_BASE = 'https://generativelanguage.googleapis.com/v1beta'
const RATE_LIMIT_COOLDOWN_MS = 60_000
/** 하루 한도는 자정(태평양 시각)에 풀린다. 그때까지 계속 불러 보지 않고 한 시간에 한 번만 확인한다. */
const DAILY_LIMIT_COOLDOWN_MS = 3_600_000
const COOLDOWN_MS = { timeout: 10_000, server: 5_000, network: 5_000, empty: 2_000 } as const

export type FailKind =
  | 'rate_limit' | 'auth' | 'timeout' | 'server' | 'network' | 'empty'
  | 'bad_request' | 'blocked' | 'not_found' | 'no_key' | 'aborted'

/** 다른 키로 다시 보내도 결과가 같은 실패 */
const FATAL: ReadonlySet<FailKind> = new Set(['bad_request', 'blocked', 'not_found'])

export class GeminiError extends Error {
  constructor(readonly kind: FailKind, readonly retryAfterMs = 0) {
    super(kind)
  }
}

interface KeyState {
  index: number
  key: string
  cooldownUntil: number
  disabled: boolean
}

export function parseKeys(raw: string | undefined): string[] {
  const keys = (raw ?? '').split(/[,;\s]+/).map((k) => k.replace(/^["']|["']$/g, '')).filter(Boolean)
  return [...new Set(keys)]
}

export class KeyPool {
  private readonly states: KeyState[]
  private current = 0

  constructor(keys: string[], private readonly now: () => number = Date.now) {
    this.states = keys.map((key, i) => ({ index: i + 1, key, cooldownUntil: 0, disabled: false }))
  }

  get size(): number {
    return this.states.length
  }

  /** 이번 요청에서 시도할 순서. 지금 쓰는 키부터 돌고, 쉬는 키는 풀리는 순서로 뒤에 둔다. */
  candidates(): KeyState[] {
    const now = this.now()
    const n = this.states.length
    const live = this.states
      .map((_, i) => this.states[(this.current + i) % n]!)
      .filter((s) => !s.disabled)
    return [
      ...live.filter((s) => s.cooldownUntil <= now),
      ...live.filter((s) => s.cooldownUntil > now).sort((a, b) => a.cooldownUntil - b.cooldownUntil),
    ]
  }

  /** 지금 바로 쓸 수 있는 키만. 실패해도 다른 방법이 있을 때 쓴다. */
  ready(): KeyState[] {
    return this.candidates().filter((s) => s.cooldownUntil <= this.now())
  }

  succeed(state: KeyState): void {
    state.cooldownUntil = 0
    this.current = state.index - 1
  }

  fail(state: KeyState, error: GeminiError): void {
    if (error.kind === 'auth') state.disabled = true
    else if (error.kind === 'rate_limit') {
      state.cooldownUntil = this.now() + Math.max(error.retryAfterMs, RATE_LIMIT_COOLDOWN_MS)
    } else {
      state.cooldownUntil = this.now() + (COOLDOWN_MS[error.kind as keyof typeof COOLDOWN_MS] ?? 5_000)
    }
    if (this.current === state.index - 1) this.current = state.index % this.states.length
  }
}

export interface GeminiPayload {
  error?: { code?: number; status?: string; message?: string; details?: { reason?: string; retryDelay?: string; violations?: { quotaId?: string }[] }[] }
  promptFeedback?: { blockReason?: string }
  candidates?: { finishReason?: string; content?: { parts?: { text?: string; thought?: boolean; inlineData?: { mimeType?: string; data?: string } }[] } }[]
}

export function classifyHttpError(status: number, payload: GeminiPayload): GeminiError {
  const error = payload.error ?? {}
  const details = error.details ?? []
  const text = `${error.status ?? ''} ${error.message ?? ''}`.toLowerCase()
  if (status === 429) {
    if (details.some((d) => d.violations?.some((v) => v.quotaId?.includes('PerDay')))) {
      return new GeminiError('rate_limit', DAILY_LIMIT_COOLDOWN_MS)
    }
    const delay = details.map((d) => /^\s*([\d.]+)s\s*$/.exec(d.retryDelay ?? '')?.[1]).find(Boolean)
    return new GeminiError('rate_limit', delay ? Number(delay) * 1000 : 0)
  }
  if (
    status === 401 || status === 403 ||
    details.some((d) => d.reason === 'API_KEY_INVALID') ||
    text.includes('api key not valid') || text.includes('api key expired')
  ) {
    return new GeminiError('auth')
  }
  if (status === 404) return new GeminiError('not_found')
  if (status >= 500) return new GeminiError('server')
  return new GeminiError('bad_request')
}

export function checkBlocked(payload: GeminiPayload): void {
  if (
    payload.promptFeedback?.blockReason ||
    ['SAFETY', 'PROHIBITED_CONTENT', 'BLOCKLIST', 'SPII'].includes(payload.candidates?.[0]?.finishReason ?? '')
  ) {
    throw new GeminiError('blocked')
  }
}

export function extractText(payload: GeminiPayload): string {
  checkBlocked(payload)
  const candidate = payload.candidates?.[0]
  if (!candidate) throw new GeminiError('empty')
  const text = (candidate.content?.parts ?? [])
    .filter((p) => !p.thought)
    .map((p) => p.text ?? '')
    .join('')
    .trim()
  if (!text) throw new GeminiError('empty')
  return text
}

export interface GenerateOptions {
  pool: KeyPool
  signal: AbortSignal
  timeoutMs: number
  system: string
  user: string
  maxOutputTokens: number
}

/** 키는 헤더로만 보낸다. path는 `모델:메서드` */
export function send(key: string, path: string, init: RequestInit): Promise<Response> {
  return fetch(`${API_BASE}/models/${path}`, {
    ...init,
    headers: { 'x-goog-api-key': key, 'content-type': 'application/json' },
    referrerPolicy: 'no-referrer',
    credentials: 'omit',
  })
}

async function call(key: string, path: string, init: RequestInit, signal: AbortSignal, timeoutMs: number): Promise<GeminiPayload> {
  let response: Response
  let payload: GeminiPayload
  // AbortSignal.any는 구형 Safari에 없다.
  const request = new AbortController()
  let timedOut = false
  const cancel = () => request.abort()
  const timer = setTimeout(() => {
    timedOut = true
    cancel()
  }, timeoutMs)
  if (signal.aborted) cancel()
  signal.addEventListener('abort', cancel)
  try {
    response = await send(key, MODEL + path, { ...init, signal: request.signal })
    payload = (JSON.parse((await response.text()) || '{}') ?? {}) as GeminiPayload
  } catch {
    if (signal.aborted) throw new GeminiError('aborted')
    throw new GeminiError(timedOut ? 'timeout' : 'network')
  } finally {
    clearTimeout(timer)
    signal.removeEventListener('abort', cancel)
  }
  if (!response.ok) throw classifyHttpError(response.status, payload)
  return payload
}

/** 토큰을 쓰지 않고 키가 동작하는지 본다. 실패하면 GeminiError. */
export async function verifyKeys(keys: string[], signal: AbortSignal): Promise<void> {
  if (keys.length === 0) throw new GeminiError('no_key')
  // 헤더에 넣을 수 없는 글자가 섞였으면 보내 볼 것도 없다.
  if (keys.some((key) => !/^[\x21-\x7e]+$/.test(key))) throw new GeminiError('auth')
  for (const key of keys) await call(key, '', { method: 'GET' }, signal, 15_000)
}

export async function generateJson(options: GenerateOptions): Promise<string> {
  const { pool, system, user, maxOutputTokens, signal, timeoutMs } = options
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: 'user', parts: [{ text: user }] }],
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens,
      responseMimeType: 'application/json',
      thinkingConfig: { thinkingBudget: 0 },
    },
  })
  let last: GeminiError = new GeminiError('no_key')
  for (const state of pool.candidates()) {
    try {
      const text = extractText(await call(state.key, ':generateContent', { method: 'POST', body }, signal, timeoutMs))
      pool.succeed(state)
      return text
    } catch (e) {
      if (!(e instanceof GeminiError)) throw e
      last = e
      if (e.kind === 'aborted' || FATAL.has(e.kind)) break
      pool.fail(state, e)
    }
  }
  throw last
}
