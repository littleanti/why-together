import type { Lang } from '../domain/card'
import { LOCALE } from './speak'

/** 브라우저 음성 인식 — SoCall `speech.ts`에서 가져온 규칙: 켜짐은 onstart로만 판단하고, 시작하지 않으면 감시 시간이 지나 멈춘다. */

interface Recognition {
  lang: string
  interimResults: boolean
  continuous: boolean
  maxAlternatives: number
  onstart: (() => void) | null
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  abort(): void
}

export type ListenError = 'denied' | 'silent' | 'network' | 'unsupported'

const START_WATCHDOG_MS = 2_500

function constructor(): (new () => Recognition) | null {
  const w = window as unknown as Record<string, (new () => Recognition) | undefined>
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export const canListen = () => constructor() !== null && window.isSecureContext !== false

export interface ListenOptions {
  lang: Lang
  onStart: () => void
  onInterim: (text: string) => void
  onHeard: (text: string) => void
  onFail: (error: ListenError) => void
}

/** 한 마디를 듣는다. onHeard와 onFail 중 하나만 한 번 부른다. 돌려준 함수를 부르면 조용히 멈춘다. */
export function listen({ lang, onStart, onInterim, onHeard, onFail }: ListenOptions): () => void {
  const Ctor = canListen() ? constructor() : null
  if (!Ctor) {
    const skip = setTimeout(() => onFail('unsupported'), 0)
    return () => clearTimeout(skip)
  }
  const recognition = new Ctor()
  let watchdog: ReturnType<typeof setTimeout> | undefined
  let settled = false
  let last = ''
  const settle = (act: () => void) => {
    if (settled) return
    settled = true
    clearTimeout(watchdog)
    act()
  }
  const quit = () => {
    try {
      recognition.abort()
    } catch {
      // 이미 멈춘 인식기다.
    }
  }

  recognition.lang = LOCALE[lang]
  recognition.interimResults = true
  recognition.continuous = false
  recognition.maxAlternatives = 1
  recognition.onstart = () => {
    clearTimeout(watchdog)
    if (!settled) onStart()
  }
  recognition.onresult = (event) => {
    let text = ''
    let final = false
    for (let i = 0; i < event.results.length; i++) {
      const result = event.results[i]!
      text += result[0]?.transcript ?? ''
      final = result.isFinal
    }
    last = text.trim()
    if (final && last) settle(() => onHeard(last))
    else if (!settled) onInterim(last)
  }
  recognition.onerror = ({ error }) => {
    if (error === 'not-allowed' || error === 'service-not-allowed' || error === 'audio-capture') settle(() => onFail('denied'))
    else if (error === 'network') settle(() => onFail('network'))
  }
  // 확정 결과 없이 끝나면 마지막 중간 결과를 쓰고, 그것도 없으면 못 들은 것이다.
  recognition.onend = () => settle(() => (last ? onHeard(last) : onFail('silent')))

  const begin = async () => {
    // 권한을 묻는 동안에는 시작이 늦다. 이미 허용된 때만 감시한다(SoCall LOG D27).
    const state = await navigator.permissions?.query({ name: 'microphone' as PermissionName }).then((p) => p.state, () => null)
    if (settled || state !== 'granted' || started) return
    watchdog = setTimeout(() => {
      quit()
      settle(() => onFail('silent'))
    }, START_WATCHDOG_MS)
  }
  let started = false
  const onstart = recognition.onstart
  recognition.onstart = () => {
    started = true
    onstart()
  }
  try {
    recognition.start()
  } catch {
    setTimeout(() => settle(() => onFail('silent')), 0)
  }
  void begin()

  return () => {
    settled = true
    clearTimeout(watchdog)
    quit()
  }
}
