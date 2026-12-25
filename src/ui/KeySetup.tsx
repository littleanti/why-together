import { useEffect, useRef, useState, type FormEvent } from 'react'
import { GeminiError, parseKeys, verifyKeys } from '../ai/gemini'
import { KEY_HELP_URL } from '../ai/keyStore'
import { useLang } from './lang'

interface Props {
  hasKey: boolean
  saved: boolean
  /** 저장을 골랐는데 저장하지 못했으면 false */
  onUse: (key: string, save: boolean) => boolean
  onDelete: () => boolean
}

export function KeySetup({ hasKey, saved, onUse, onDelete }: Props) {
  const { s } = useLang()
  const [value, setValue] = useState('')
  const [save, setSave] = useState(false)
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<'auth' | 'other' | 'save' | null>(null)
  const [deleteFailed, setDeleteFailed] = useState(false)
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const keys = parseKeys(value)
    if (keys.length === 0 || !consent || busy) return
    const controller = new AbortController()
    request.current = controller
    setBusy(true)
    setError(null)
    try {
      await verifyKeys(keys, controller.signal)
      if (controller.signal.aborted) return
      if (!onUse(keys.join(','), save)) setError('save')
      // 다음에 넣는 키는 처음부터 다시 동의를 받는다.
      setValue('')
      setSave(false)
      setConsent(false)
    } catch (e) {
      if (controller.signal.aborted) return
      setError(e instanceof GeminiError && (e.kind === 'auth' || e.kind === 'bad_request') ? 'auth' : 'other')
    } finally {
      if (!controller.signal.aborted) setBusy(false)
    }
  }

  return (
    <section className="key" aria-labelledby="key-title">
      <h2 id="key-title">{s.keyTitle}</h2>
      {hasKey ? (
        <>
          <p><b>{s.keyReady}</b> {saved ? s.keyStored : s.keyTab}</p>
          <button type="button" className="line-btn" onClick={() => setDeleteFailed(!onDelete())}>{s.keyDelete}</button>
        </>
      ) : (
        <form onSubmit={submit}>
          <p>{s.keyLead}</p>
          <p><a href={KEY_HELP_URL} target="_blank" rel="noopener noreferrer">{s.keyGet}</a></p>
          <label htmlFor="gemini-key">{s.keyLabel}</label>
          <input
            id="gemini-key"
            type="password"
            className="field"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            autoComplete="off"
            spellCheck={false}
            disabled={busy}
          />
          <div className="key-warn">
            <h3>{s.keyWarnTitle}</h3>
            <ul>{s.keyWarns.map((line) => <li key={line}>{line}</li>)}</ul>
          </div>
          <label className="check">
            <input type="checkbox" checked={save} onChange={(e) => setSave(e.target.checked)} disabled={busy} aria-describedby="save-help" />
            <span><b>{s.keySave}</b> <small id="save-help">{s.keySaveHelp}</small></span>
          </label>
          <label className="check">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} disabled={busy} />
            <span>{s.keyConsent}</span>
          </label>
          <button type="submit" className="main-btn" disabled={busy || !consent || !value.trim()}>{busy ? s.keyChecking : s.keyUse}</button>
        </form>
      )}
      <div role="status">
        {error && <p className="warn">{s.keyErrors[error]}</p>}
        {deleteFailed && <p className="warn">{s.clearFailed}</p>}
      </div>
    </section>
  )
}
