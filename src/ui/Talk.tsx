import { useState } from 'react'
import type { Topic } from '../content/topics'
import type { Card } from '../domain/card'
import type { TalkEvent, TalkState } from '../domain/transition'
import { Scene } from './art/scenes'
import { useLang } from './lang'

interface Props {
  topic: Topic
  card: Card
  state: TalkState
  send: (event: TalkEvent) => void
  onAgain: () => void
}

const WIDE = '(min-width: 840px) and (min-height: 540px)'

export function Talk({ topic, card, state, send, onAgain }: Props) {
  const { s, t } = useLang()
  const [guideOpen, setGuideOpen] = useState(() => window.matchMedia?.(WIDE).matches ?? false)
  const step = card.steps[state.i]!
  const asking = state.phase === 'ask'

  return (
    <section className="talk">
      <div className="talk-side">
        <Scene id={topic.id} label={t(topic.alt)} />
        {asking && (
          <details className="guide" open={guideOpen} onToggle={(e) => setGuideOpen(e.currentTarget.open)}>
            <summary>{s.guide}</summary>
            <p>{s.tips[Math.min(state.i, s.tips.length - 1)]}</p>
          </details>
        )}
      </div>

      <div className="talk-main" key={`${state.phase}-${state.i}`}>
        {asking ? (
          <>
            <p className="progress">{s.progress(state.i + 1, card.steps.length)}</p>
            {state.reply && <p className="reply" id="reply">{t(state.reply)}</p>}
            <h1 tabIndex={-1} data-focus aria-describedby={state.reply ? 'reply' : undefined}>{t(step.q)}</h1>
            <div role="status">{state.helped && <p className="clue">{t(step.hint)}</p>}</div>
                          <div className="options">
                {step.options.map((option, i) => (
                  <button type="button" key={i} onClick={() => send({ type: 'pick', option: i })}>
                    {t(option.label)}
                  </button>
                ))}
              </div>
            <div className="pair">
              <button type="button" className="line-btn" onClick={() => send({ type: 'said' })}>{s.said}</button>
              <button type="button" className="line-btn" onClick={() => send({ type: 'hint' })}>
                {state.helped ? s.dontKnow : s.hint}
              </button>
            </div>
            <div className="pair quiet">
              <button type="button" className="plain" onClick={() => send({ type: 'tell' })}>{s.tell}</button>
              <button type="button" className="plain" onClick={() => send({ type: 'stop' })}>{s.stop}</button>
            </div>
          </>
        ) : (
          <>
            {state.reply && <p className="reply" id="reply">{t(state.reply)}</p>}
            <h1 tabIndex={-1} data-focus>{s.closeTitle}</h1>
            <p className="reason">{t(card.close)}</p>
            <div className="todo">
              <h2>{s.checkTitle}</h2>
              <p>{t(card.check)}</p>
            </div>
            <div className="pair">
              <button type="button" className="main-btn" onClick={onAgain}>{s.again}</button>
              <button type="button" className="line-btn" onClick={() => send({ type: 'stop' })}>{s.finish}</button>
            </div>
          </>
        )}
      </div>
    </section>
  )
}
