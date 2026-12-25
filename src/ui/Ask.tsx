import { useState, type FormEvent } from 'react'
import { MAX_QUERY } from '../domain/safety'
import { canListen } from '../voice/listen'
import { unlockSpeech } from '../voice/speak'
import { Scene } from './art/scenes'
import { useLang } from './lang'
import { MicButton, useAway, useMic } from './Mic'

interface Props {
  hasKey: boolean
  /** 설정을 여는 동안에는 듣지 않는다. */
  paused: boolean
  /** 받아들이지 않은 까닭. 받아들였으면 null */
  onAsk: (question: string, spoken: boolean) => 'tooLong' | 'privacyWarn' | null
  onKey: () => void
  onExamples: () => void
}

export function Ask({ hasKey, paused, onAsk, onKey, onExamples }: Props) {
  const { lang, s } = useLang()
  const [text, setText] = useState('')
  const [warning, setWarning] = useState<'tooLong' | 'privacyWarn' | null>(null)

  const ask = (question: string, spoken: boolean) => {
    const problem = onAsk(question, spoken)
    setWarning(problem)
    if (problem === 'privacyWarn') setText('')
  }
  const mic = useMic(lang, useAway(paused), (heard) => ask(heard, true))
  const press = () => {
    if (mic.phase !== 'idle') return mic.stop()
    unlockSpeech()
    setWarning(null)
    mic.start()
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!text.trim()) return
    unlockSpeech()
    ask(text, false)
  }

  return (
    <section className="ask">
      <Scene id="wonder" label="" />
      <h1 tabIndex={-1} data-focus>{s.askTitle}</h1>
      <p className="lead">{s.askLead}</p>

      {!hasKey ? (
        <div className="need-key">
          <p>{s.needKey}</p>
          <button type="button" className="main-btn" onClick={onKey}>{s.putKey}</button>
        </div>
      ) : (
        <>
          {canListen() && (
            <MicButton phase={mic.phase} label={s.askSpeak} onClick={press} />
          )}
          <div role="status">
            {mic.interim && <p className="interim">{mic.interim}</p>}
            {mic.error && <p className="warn">{s.micErrors[mic.error]}</p>}
            {!canListen() && <p className="help">{s.micErrors.unsupported}</p>}
            {warning && <p className="warn">{s[warning]}</p>}
          </div>
          <form className="type" onSubmit={submit}>
            <label htmlFor="ask-text">{s.askType}</label>
            <div>
              <input
                id="ask-text"
                value={text}
                maxLength={MAX_QUERY}
                onChange={(e) => setText(e.target.value)}
                onFocus={mic.stop}
                placeholder={s.askExample}
                autoComplete="off"
                enterKeyHint="send"
              />
              <button type="submit" className="main-btn">{s.askSend}</button>
            </div>
          </form>
        </>
      )}

      <div className="fine">
        <p>{s.privacyNote}</p>
        <p>
          <button type="button" className="link" onClick={onExamples}>{s.examples}</button> {s.examplesHelp}
        </p>
      </div>
    </section>
  )
}
