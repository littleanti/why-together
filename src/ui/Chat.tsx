import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { GeminiError, type KeyPool } from '../ai/gemini'
import { nextTurn } from '../ai/teacher'
import type { TeacherVoice } from '../ai/tts'
import type { Pace } from '../domain/card'
import { allowedActions, intentOf, type Intent, type Turn } from '../domain/chat'
import type { Teacher } from '../domain/prefs'
import { MAX_QUERY, detectRisk, type Risk } from '../domain/safety'
import { canListen } from '../voice/listen'
import { speak, type SpokenBy } from '../voice/speak'
import { Scene } from './art/scenes'
import { useLang } from './lang'
import { MicButton, useAway, useMic } from './Mic'

interface Props {
  question: string
  /** 마이크로 물었으면 대답도 이어서 듣는다. */
  spoken: boolean
  pool: KeyPool
  voice: TeacherVoice
  teacher: Teacher
  pace: Pace
  sound: boolean
  /** 설정을 여는 동안에는 말하거나 듣지 않는다. */
  paused: boolean
  onSound: (on: boolean) => void
  onRisk: (risk: Exclude<Risk, 'privacy'>) => void
  onStop: () => void
  onHome: () => void
  onKey: () => void
}

type Failure = 'key' | 'limited' | 'failed'

function failureOf(e: unknown): Failure {
  const kind = e instanceof GeminiError ? e.kind : 'server'
  return kind === 'auth' || kind === 'no_key' ? 'key' : kind === 'rate_limit' ? 'limited' : 'failed'
}

export function Chat({ question, spoken, pool, voice, teacher, pace: chosenPace, sound, paused, onSound, onRisk, onStop, onHome, onKey }: Props) {
  const { lang, s, t } = useLang()
  /** 길이를 바꾸면 다음 이야기부터 적용한다. */
  const [pace] = useState(chosenPace)
  const [turns, setTurns] = useState<Turn[]>([])
  /** 지금 답을 기다리는 아이의 말. null이면 기다리는 것이 없다. */
  const [pending, setPending] = useState<{ child: string; intent: Intent | null } | null>({ child: question, intent: null })
  const [failure, setFailure] = useState<Failure | null>(null)
  const [warning, setWarning] = useState(false)
  const [text, setText] = useState('')
  const [handsFree, setHandsFree] = useState(spoken)
  const [speaking, setSpeaking] = useState(false)
  const [spokenBy, setSpokenBy] = useState<SpokenBy>('teacher')
  const [replay, setReplay] = useState(0)
  const away = useAway(paused)
  const heading = useRef<HTMLHeadingElement>(null)
  const cancelSpeech = useRef<(() => void) | null>(null)

  const hush = useCallback(() => {
    cancelSpeech.current?.()
    setSpeaking(false)
  }, [])

  const turn = turns[turns.length - 1]
  const asking = turn?.action === 'ask' || turn?.action === 'hint'

  /** forced를 주면 말뜻을 따로 짐작하지 않는다. 버튼을 눌러 답했을 때 쓴다. */
  const answer = (raw: string, forced?: Intent | null) => {
    const child = raw.trim().slice(0, MAX_QUERY)
    if (!child || pending) return
    mic.stop()
    hush()
    setText('')
    const risk = detectRisk(child)
    setWarning(risk === 'privacy')
    if (risk === 'privacy') return
    if (risk) return onRisk(risk)
    const intent = forced === undefined ? intentOf(child) : forced
    if (intent === 'stop') return onStop()
    setPending({ child, intent })
  }
  const mic = useMic(lang, away, answer)
  const { start: listenNow, stop: stopListening } = mic

  // 부모 쪽 함수가 바뀌어도 진행 중인 요청을 다시 보내지 않는다.
  const exits = useRef({ onRisk, onStop })
  useEffect(() => { exits.current = { onRisk, onStop } })

  useEffect(() => {
    if (!pending || failure) return
    const controller = new AbortController()
    const input = { question, turns, child: pending.child, allowed: allowedActions(turns, pace, pending.intent) }
    nextTurn(pool, input, controller.signal).then(
      (reply) => {
        if (controller.signal.aborted) return
        setPending(null)
        if (reply.action === 'safe') {
          if (reply.kind === 'privacy') setWarning(true)
          else exits.current.onRisk(reply.kind)
        } else setTurns([...turns, reply])
      },
      (e: unknown) => {
        if (!controller.signal.aborted) setFailure(failureOf(e))
      },
    )
    return () => controller.abort()
  }, [pending, failure, question, turns, pace, pool])

  // 새 말이 오면 소리로 읽고, 마이크로 이야기하던 중이면 이어서 듣는다.
  const line = turn ? t(turn.say) : ''
  const index = turns.length
  // 목소리나 키를 바꾸면 읽던 말을 다시 읽지 않고 다음 말부터 쓴다.
  const now = useRef({ handsFree, quiet: false, voice, teacher })
  useEffect(() => { now.current = { handsFree, quiet: pending !== null || failure !== null || away, voice, teacher } })
  const afterSpeech = useCallback(() => {
    setSpeaking(false)
    if (asking && now.current.handsFree && !now.current.quiet && canListen()) listenNow()
  }, [asking, listenNow])
  useEffect(() => {
    // 생각하는 중이거나 자리를 비운 동안에는 언어나 소리 설정이 바뀌어도 읽거나 듣지 않는다.
    if (!line || now.current.quiet) return
    stopListening()
    heading.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
    if (!sound) return afterSpeech()
    setSpeaking(true)
    const quiet = speak({ text: line, lang, teacher: now.current.teacher }, now.current.voice, setSpokenBy, afterSpeech)
    cancelSpeech.current = quiet
    return () => {
      quiet()
      setSpeaking(false)
    }
    // 말, 언어, 소리 설정이 바뀌거나 다시 듣기를 누를 때만 실행한다.
  }, [line, index, lang, sound, replay, afterSpeech, stopListening])

  useEffect(() => {
    if (!away) return
    setHandsFree(false)
    hush()
  }, [away, hush])

  const pressMic = () => {
    if (mic.phase !== 'idle') {
      setHandsFree(false)
      return stopListening()
    }
    setHandsFree(true)
    hush()
    listenNow()
  }
  /** 적는 동안 마이크가 저절로 켜져 쓰던 글을 지우지 않게 한다. */
  const startTyping = () => {
    setHandsFree(false)
    stopListening()
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    setHandsFree(false)
    answer(text)
  }

  const phase = pending && !failure ? 'thinking' : mic.phase !== 'idle' ? mic.phase : speaking ? 'speaking' : 'idle'
  const heardLine = pending?.child ?? turn?.child

  return (
    <section className="talk">
      <div className="talk-side chat-side">
        <Scene id="wonder" label="" />
        <div>
          <p className="ai-notice">{s.aiNotice}</p>
          <div className="sound">
            <button type="button" className="line-btn" onClick={() => onSound(!sound)}>{sound ? s.soundOff : s.soundOn}</button>
            {sound && line && !pending && !failure && (
              <button type="button" className="line-btn" onClick={() => setReplay(replay + 1)}>{s.replay}</button>
            )}
          </div>
        </div>
        {sound && line && spokenBy !== 'teacher' && <p className="help">{spokenBy === 'device' ? s.deviceVoice : s.noVoice}</p>}
      </div>

      <div className="talk-main">
        <p className="progress">{s.youAsked}: {question}</p>
        {heardLine && heardLine !== question && <p className="reply">{s.heard}: “{heardLine}”</p>}

        {failure ? (
          <div role="alert" className="failure">
            <p className="warn">{s.chatErrors[failure]}</p>
            <div className="pair">
              <button type="button" className="main-btn" onClick={() => setFailure(null)}>{s.retry}</button>
              {failure === 'key'
                ? <button type="button" className="line-btn" onClick={onKey}>{s.settings}</button>
                : <button type="button" className="line-btn" onClick={onHome}>{s.home}</button>}
            </div>
          </div>
        ) : (
          <h1 ref={heading} tabIndex={-1} data-focus className={turn && !asking ? 'reason' : undefined}>
            {pending ? s.thinking : (line || s.privacyWarn)}
          </h1>
        )}

        <div role="status">
          {warning && turn && <p className="warn">{s.privacyWarn}</p>}
          {mic.interim && <p className="interim">{mic.interim}</p>}
          {mic.error && !pending && <p className="warn">{s.micErrors[mic.error]}</p>}
        </div>

        {!pending && !failure && asking && (
          <>
            {canListen() && <MicButton phase={phase} onClick={pressMic} />}
            {turn.choices.length > 0 && (
              <div className="options">
                {turn.choices.map((choice, i) => (
                  <button type="button" key={i} onClick={() => answer(t(choice), null)}>{t(choice)}</button>
                ))}
              </div>
            )}
            <form className="type" onSubmit={submit}>
              <label htmlFor="answer">{s.answerType}</label>
              <div>
                <input id="answer" value={text} maxLength={MAX_QUERY} onChange={(e) => setText(e.target.value)} onFocus={startTyping} autoComplete="off" enterKeyHint="send" />
                <button type="submit" className="line-btn">{s.answerSend}</button>
              </div>
            </form>
            <div className="pair">
              <button type="button" className="line-btn" onClick={() => answer(s.dontKnow, 'unsure')}>
                {turn.action === 'hint' ? s.dontKnow : s.hint}
              </button>
              <button type="button" className="line-btn" onClick={() => answer(s.tell, 'tell')}>{s.tell}</button>
            </div>
          </>
        )}
        {pending && !failure && <MicButton phase="thinking" onClick={() => {}} />}
        {!asking && !pending && !failure ? (
          <div className="pair">
            <button type="button" className="main-btn" onClick={onStop}>{s.finish}</button>
            <button type="button" className="line-btn" onClick={onHome}>{s.askAgain}</button>
          </div>
        ) : (
          <button type="button" className="plain stop" onClick={onStop}>{s.stop}</button>
        )}
      </div>
    </section>
  )
}
