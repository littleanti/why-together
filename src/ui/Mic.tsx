import { useCallback, useEffect, useRef, useState } from 'react'
import type { Lang } from '../domain/card'
import { listen, type ListenError } from '../voice/listen'
import { useLang } from './lang'

export type MicPhase = 'idle' | 'starting' | 'listening' | 'thinking' | 'speaking'

/** 설정을 열었거나 탭이 가려졌는가. 이때는 말하지도 듣지도 않는다. */
export function useAway(paused: boolean): boolean {
  const [hidden, setHidden] = useState(document.hidden)
  useEffect(() => {
    const update = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [])
  return paused || hidden
}

/** 한 번에 한 마디를 듣는 마이크. 화면을 떠나거나 away가 되거나 stop을 부르면 바로 멈춘다. */
export function useMic(lang: Lang, away: boolean, onHeard: (text: string) => void) {
  const [phase, setPhase] = useState<'idle' | 'starting' | 'listening'>('idle')
  const [interim, setInterim] = useState('')
  const [error, setError] = useState<ListenError | null>(null)
  const cancel = useRef<(() => void) | null>(null)
  const heard = useRef(onHeard)
  useEffect(() => { heard.current = onHeard })

  const stop = useCallback(() => {
    cancel.current?.()
    cancel.current = null
    setPhase('idle')
    setInterim('')
  }, [])

  const start = useCallback(() => {
    cancel.current?.()
    setError(null)
    setInterim('')
    setPhase('starting')
    cancel.current = listen({
      lang,
      onStart: () => setPhase('listening'),
      onInterim: setInterim,
      onHeard: (text) => {
        setPhase('idle')
        setInterim('')
        heard.current(text)
      },
      onFail: (e) => {
        setPhase('idle')
        setError(e)
      },
    })
  }, [lang])

  useEffect(() => stop, [stop, lang, away])
  return { phase, interim, error, start, stop }
}

export function MicButton({ phase, label, onClick }: { phase: MicPhase; label?: string; onClick: () => void }) {
  const { s } = useLang()
  return (
    <button type="button" className="mic" data-phase={phase} onClick={onClick} disabled={phase === 'thinking'}>
      <svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round">
        <rect x="17" y="5" width="14" height="25" rx="7" fill="currentColor" stroke="none" />
        <path d="M10 23v2a14 14 0 0 0 28 0v-2M24 39v5" />
      </svg>
      <span>{phase === 'idle' ? (label ?? s.mic.idle) : s.mic[phase]}</span>
    </button>
  )
}
