import { AREAS, TOPICS, type Topic } from '../content/topics'
import { Scene } from './art/scenes'
import { useLang } from './lang'

/** 키 없이 눌러 볼 수 있는 준비된 이야기 */
export function Browse({ onTopic }: { onTopic: (topic: Topic) => void }) {
  const { s, t } = useLang()
  return (
    <section className="browse">
      <h1 tabIndex={-1} data-focus>{s.examplesTitle}</h1>
      <p className="help">{s.examplesHelp}</p>
      {AREAS.map((area) => (
        <section key={area} className="area" aria-labelledby={`area-${area}`}>
          <h2 id={`area-${area}`}>{s.areas[area]}</h2>
          <div className="topic-row">
            {TOPICS.filter((topic) => topic.area === area).map((topic) => (
              <button type="button" key={topic.id} className="topic" onClick={() => onTopic(topic)}>
                <Scene id={topic.id} label="" />
                <span>{t(topic.card.title)}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </section>
  )
}
