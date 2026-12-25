import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { KeyPool, parseKeys } from '../ai/gemini'
import { KEY_STORAGE, forgetKey, loadKey, saveKey } from '../ai/keyStore'
import { TeacherVoice } from '../ai/tts'
import type { Topic } from '../content/topics'
import { trimCard, type Lang } from '../domain/card'
import { START, transition, type TalkEvent } from '../domain/transition'
import { PREFS_KEY, clearPrefs, defaults, loadPrefs, parsePrefs, savePrefs, type Prefs } from '../domain/prefs'
import { MAX_QUERY, detectRisk, normalize, type Risk } from '../domain/safety'
import { UI } from '../i18n/ui'
import { Ask } from './Ask'
import { Browse } from './Browse'
import { Chat } from './Chat'
import { KeySetup } from './KeySetup'
import { LangContext } from './lang'
import { Settings } from './Settings'
import { Talk } from './Talk'
import { useNav } from './useNav'

/** 화면이 바뀐 직후의 두 번째 탭이 다음 문항까지 넘기지 않게 한다. */
const TAP_GUARD_MS = 350

export function App() {
  const [{ prefs, remembered }, setSaved] = useState(() => loadPrefs(navigator.language))
  const [key, setKey] = useState(loadKey)
  const [keySaved, setKeySaved] = useState(key !== '')
  const pool = useMemo(() => new KeyPool(parseKeys(key)), [key])
  const voice = useMemo(() => new TeacherVoice(parseKeys(key)), [key])
  useEffect(() => () => voice.close(), [voice])
  const [keyForm, setKeyForm] = useState(0)
  const [sound, setSound] = useState(true)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const nav = useNav()
  const { view, go, replace, home, finish } = nav
  const s = UI[prefs.lang]
  const lockedUntil = useRef(0)
  const main = useRef<HTMLElement>(null)

  useEffect(() => {
    document.documentElement.lang = prefs.lang
    document.title = s.docTitle
  }, [prefs.lang, s])

  useEffect(() => {
    document.documentElement.dataset.motion = prefs.motion
  }, [prefs.motion])

  // 다른 탭에서 저장하거나 지운 설정을 따라간다.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if ((e.key === null || e.key === KEY_STORAGE) && !e.newValue) {
        setKey('')
        setKeySaved(false)
      }
      if (e.key !== null && e.key !== PREFS_KEY) return
      const next = parsePrefs(e.key === null ? null : e.newValue)
      if (next) setSaved({ prefs: next, remembered: true })
      else setSaved({ prefs: defaults(navigator.language), remembered: false })
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  // 화면이나 문항이 바뀌면 새 제목으로 초점을 옮긴다.
  const place = `${nav.depth}-${view.name}`
  const lastPlace = useRef(place)
  useEffect(() => {
    if (lastPlace.current === place) return
    lastPlace.current = place
    lockedUntil.current = performance.now() + TAP_GUARD_MS
    window.scrollTo(0, 0)
    main.current?.querySelector<HTMLElement>('[data-focus]')?.focus({ preventScroll: true })
  }, [place])

  /** 저장에 실패하면 기억하기를 끈 상태로 두고 false를 돌려준다. */
  const update = useCallback(
    (patch: Partial<Prefs>, remember = remembered): boolean => {
      const next = { ...prefs, ...patch }
      const ok = remember ? savePrefs(next) : true
      setSaved({ prefs: next, remembered: remember && ok })
      return ok
    },
    [prefs, remembered],
  )

  const forget = useCallback((): boolean => {
    const ok = clearPrefs()
    if (ok) setSaved((prev) => ({ ...prev, remembered: false }))
    return ok
  }, [])

  const acceptKey = (next: string, save: boolean): boolean => {
    const ok = save ? saveKey(next) : true
    setKey(next)
    setKeySaved(save && ok)
    return ok
  }

  const deleteKey = useCallback((): boolean => {
    setKey('')
    const ok = forgetKey()
    if (ok) setKeySaved(false)
    return ok
  }, [])

  const clearAll = useCallback((): boolean => {
    const keyGone = deleteKey()
    // 확인 중이던 키가 지운 뒤에 저장되지 않도록 입력 칸을 새로 만든다.
    setKeyForm((n) => n + 1)
    const ok = clearPrefs() && keyGone
    if (ok) setSaved({ prefs: defaults(navigator.language), remembered: false })
    return ok
  }, [deleteKey])

  const begin = (topic: Topic, card = trimCard(topic.card, prefs.pace)) => go({ name: 'talk', topic, card, state: START })
  const alarm = (risk: Exclude<Risk, 'privacy'>) => go({ name: 'safety', risk })

  /** 위험·개인정보 신호는 AI에 보내기 전에 여기서 거른다. */
  const ask = (raw: string, spoken: boolean) => {
    const question = raw.normalize('NFC').replace(/\s+/g, ' ').trim()
    if (question.length > MAX_QUERY) return 'tooLong' as const
    const risk = detectRisk(question)
    if (risk === 'privacy') return 'privacyWarn' as const
    if (risk) alarm(risk)
    else if (normalize(question)) go({ name: 'chat', question, spoken })
    return null
  }

  const send = (event: TalkEvent) => {
    if (view.name !== 'talk' || performance.now() < lockedUntil.current) return
    const next = transition(view.card, view.state, event)
    if (next === view.state) return
    lockedUntil.current = performance.now() + TAP_GUARD_MS
    if (next.phase === 'end') finish()
    else if (next.i !== view.state.i || next.phase !== view.state.phase) go({ ...view, state: next })
    else replace({ ...view, state: next })
  }

  const toggleLang = () => {
    const lang: Lang = prefs.lang === 'ko' ? 'en' : 'ko'
    update({ lang })
  }

  return (
    <LangContext.Provider value={prefs.lang}>
      <header className="top">
        <div className="top-in">
          {view.name === 'home' ? (
            <span className="brand">{s.brand}</span>
          ) : (
            <button type="button" className="plain" onClick={() => history.back()}>
              <span aria-hidden="true">←</span> {s.back}
            </button>
          )}
          <div className="top-tools">
            <button
              type="button"
              className="lang"
              onClick={toggleLang}
              aria-label={s.switchLang}
              lang={prefs.lang === 'ko' ? 'en' : 'ko'}
            >
              <span aria-hidden="true" data-on={prefs.lang === 'ko'}>한</span>
              <span aria-hidden="true" data-on={prefs.lang === 'en'}>EN</span>
            </button>
            <button type="button" className="plain" onClick={() => setSettingsOpen(true)}>
              {s.settings}
            </button>
          </div>
        </div>
      </header>

      <main ref={main}>
        {view.name === 'home' && (
          <Ask hasKey={key !== ''} paused={settingsOpen} onAsk={ask} onKey={() => setSettingsOpen(true)} onExamples={() => go({ name: 'browse' })} />
        )}
        {view.name === 'chat' && (
          <Chat
            question={view.question}
            spoken={view.spoken}
            pool={pool}
            voice={voice}
            teacher={prefs.voice}
            pace={prefs.pace}
            sound={sound}
            paused={settingsOpen}
            onSound={setSound}
            onRisk={(risk) => {
              // 위험한 말이 나온 대화로는 되돌아가지 않는다.
              replace({ name: 'home' })
              alarm(risk)
            }}
            onStop={finish}
            onHome={home}
            onKey={() => setSettingsOpen(true)}
          />
        )}
        {view.name === 'browse' && <Browse onTopic={(topic) => begin(topic)} />}
        {view.name === 'talk' && (
          <Talk topic={view.topic} card={view.card} state={view.state} send={send} onAgain={() => begin(view.topic, view.card)} />
        )}
        {view.name === 'safety' && (
          <section className="notice">
            <h1 tabIndex={-1} data-focus>{s.safety[view.risk].title}</h1>
            <p>{s.safety[view.risk].adult}</p>
            <button type="button" className="main-btn" onClick={home}>{s.home}</button>
          </section>
        )}
        {view.name === 'end' && (
          <section className="notice">
            <h1 tabIndex={-1} data-focus>{s.endTitle}</h1>
            <p>{s.endText}</p>
            <button type="button" className="main-btn" onClick={home}>{s.home}</button>
          </section>
        )}
      </main>

      {settingsOpen && (
        <Settings
          prefs={prefs}
          remembered={remembered}
          onChange={(patch) => update(patch)}
          onRemember={(on) => (on ? update({}, true) : forget())}
          onClear={clearAll}
          onClose={() => setSettingsOpen(false)}
        >
          <KeySetup key={keyForm} hasKey={key !== ''} saved={keySaved} onUse={acceptKey} onDelete={deleteKey} />
        </Settings>
      )}
    </LangContext.Provider>
  )
}
