import { useEffect, useRef, useState, type ReactNode } from 'react'
import { PACES, type Pace } from '../domain/card'
import type { Prefs } from '../domain/prefs'
import { useLang } from './lang'

interface Props {
  prefs: Prefs
  remembered: boolean
  onChange: (patch: { pace?: Pace; motion?: Prefs['motion'] }) => boolean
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

  const change = (patch: { pace?: Pace; motion?: Prefs['motion'] }) => {
    setNotice(onChange(patch) ? null : 'saveFailed')
  }

  return (
    <dialog ref={dialog} className="settings" aria-labelledby="settings-title" onClose={onClose}>
      <div className="settings-head">
        <h1 id="settings-title">{s.settingsTitle}</h1>
        <button type="button" className="plain" onClick={() => dialog.current?.close()}>{s.close}</button>
      </div>

      {children}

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
              ? `${s.paces[prefs.pace]} · ${s.motions[prefs.motion]} · ${prefs.lang === 'ko' ? '한국어' : 'English'}`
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
