import { useEffect, useRef, useState, type ReactNode } from 'react'
import { PACES } from '../domain/card'
import { TEACHERS, type Prefs, type Teacher } from '../domain/prefs'
import { useLang } from './lang'

type Patch = Partial<Pick<Prefs, 'pace' | 'motion' | 'voice'>>

interface Props {
  prefs: Prefs
  remembered: boolean
  onChange: (patch: Patch) => boolean
  onRemember: (on: boolean) => boolean
  onClear: () => boolean
  onClose: () => void
  /** Gemini 키 설정 */
  children: ReactNode
}

const MOTIONS = ['system', 'reduce'] as const

export function Settings({ prefs, remembered, onChange, onRemember, onClear, onClose, children }: Props) {
  const { s } = useLang()
  const dialog = useRef<HTMLDialogElement>(null)
  const [asking, setAsking] = useState(false)
  const [notice, setNotice] = useState<'saveFailed' | 'cleared' | 'clearFailed' | null>(null)

  useEffect(() => {
    if (!dialog.current!.open) dialog.current!.showModal()
  }, [])

  const change = (patch: Patch) => {
    setNotice(onChange(patch) ? null : 'saveFailed')
  }

  // 미리 만든 소리라 키가 없어도 들을 수 있고, 키의 한도를 쓰지 않는다.
  const sample = useRef<HTMLAudioElement | null>(null)
  const [sampleFailed, setSampleFailed] = useState(false)
  useEffect(() => {
    const hush = () => {
      sample.current?.pause()
      sample.current = null
    }
    document.addEventListener('visibilitychange', hush)
    return () => {
      document.removeEventListener('visibilitychange', hush)
      hush()
    }
  }, [])
  const preview = (voice: Teacher) => {
    sample.current?.pause()
    const audio = new Audio(`${import.meta.env.BASE_URL}voices/${prefs.lang}-${voice}.mp3`)
    sample.current = audio
    setSampleFailed(false)
    // 다른 목소리를 눌러 멈춘 것은 실패가 아니다.
    audio.play().catch(() => { if (sample.current === audio) setSampleFailed(true) })
  }

  return (
    <dialog ref={dialog} className="settings" aria-labelledby="settings-title" onClose={onClose}>
      <div className="settings-head">
        <h1 id="settings-title">{s.settingsTitle}</h1>
        <button type="button" className="plain" onClick={() => dialog.current?.close()}>{s.close}</button>
      </div>

      {children}

      <fieldset>
        <legend>{s.voiceTitle}</legend>
        {TEACHERS.map((voice) => (
          <div key={voice} className="voice">
            <label className="check">
              <input type="radio" name="voice" checked={prefs.voice === voice} onChange={() => change({ voice })} />
              <b>{s.voices[voice]}</b>
            </label>
            <button type="button" className="line-btn" aria-label={s.previewOf(s.voices[voice])} onClick={() => preview(voice)}>{s.preview}</button>
          </div>
        ))}
        <div role="status">{sampleFailed && <p className="warn">{s.previewFailed}</p>}</div>
        <p className="help">{s.voiceHelp}</p>
      </fieldset>

      <fieldset>
        <legend>{s.paceTitle}</legend>
        {PACES.map((pace) => (
          <label key={pace} className="check">
            <input type="radio" name="pace" checked={prefs.pace === pace} onChange={() => change({ pace })} />
            <span><b>{s.paces[pace]}</b> <small>{s.paceDetail[pace]}</small></span>
          </label>
        ))}
        <p className="help">{s.paceNext}</p>
      </fieldset>

      <fieldset>
        <legend>{s.motionTitle}</legend>
        {MOTIONS.map((motion) => (
          <label key={motion} className="check">
            <input type="radio" name="motion" checked={prefs.motion === motion} onChange={() => change({ motion })} />
            <span>{s.motions[motion]}</span>
          </label>
        ))}
      </fieldset>

      <div className="store">
        <label className="check">
          <input
            type="checkbox"
            checked={remembered}
            aria-describedby="remember-help"
            onChange={(e) => {
              const on = e.target.checked
              setNotice(onRemember(on) ? null : on ? 'saveFailed' : 'clearFailed')
            }}
          />
          <b>{s.remember}</b>
        </label>
        <p id="remember-help" className="help">{s.rememberHelp}</p>
        <details>
          <summary>{s.viewSaved}</summary>
          <p>
            {remembered
              ? `${s.voices[prefs.voice]} · ${s.paces[prefs.pace]} · ${s.motions[prefs.motion]} · ${prefs.lang === 'ko' ? '한국어' : 'English'}`
              : s.nothingSaved}
          </p>
        </details>
        {asking ? (
          <div className="confirm">
            <p>{s.clearAsk}</p>
            <div className="pair">
              <button
                type="button"
                className="main-btn"
                onClick={() => {
                  setNotice(onClear() ? 'cleared' : 'clearFailed')
                  setAsking(false)
                }}
              >
                {s.clearYes}
              </button>
              <button type="button" className="line-btn" autoFocus onClick={() => setAsking(false)}>{s.clearNo}</button>
            </div>
          </div>
        ) : (
          <button type="button" className="line-btn" onClick={() => { setNotice(null); setAsking(true) }}>{s.clear}</button>
        )}
        <div role="status">{notice && <p className="warn">{s[notice]}</p>}</div>
      </div>
      <p className="help">{s.hosting}</p>
    </dialog>
  )
}
