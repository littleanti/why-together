import { describe, expect, it } from 'vitest'
import { AREAS, TOPICS } from '../src/content/topics'
import { PACES, STEP_COUNT, trimCard, validateCard, type Card } from '../src/domain/card'
import { START, transition, type TalkEvent, type TalkState } from '../src/domain/transition'

const EVENTS: TalkEvent[] = [
  { type: 'pick', option: 0 }, { type: 'pick', option: 1 },
  { type: 'said' }, { type: 'hint' }, { type: 'tell' }, { type: 'stop' },
]

/** 시작 상태에서 갈 수 있는 모든 상태를 모은다. */
function reachable(card: Card): TalkState[] {
  const seen = new Map<string, TalkState>()
  const queue: TalkState[] = [START]
  while (queue.length) {
    const state = queue.pop()!
    const key = `${state.phase}-${state.i}-${state.helped}`
    if (seen.has(key)) continue
    seen.set(key, state)
    for (const event of EVENTS) queue.push(transition(card, state, event))
  }
  return [...seen.values()]
}

describe('주제 카드', () => {
  it('4개 영역에 3장씩 있고 id가 겹치지 않는다', () => {
    for (const area of AREAS) expect(TOPICS.filter((t) => t.area === area)).toHaveLength(3)
    expect(new Set(TOPICS.map((t) => t.id)).size).toBe(12)
  })

  it.each(TOPICS.map((t) => [t.id, t.card] as const))('%s: 두 언어 문안이 형식에 맞는다', (id, card) => {
    expect(validateCard(card, { id, min: 4, max: 4 })).toEqual(card)
    for (const step of card.steps) {
      for (const lang of ['ko', 'en'] as const) {
        expect(step.q[lang].match(/\?/g)).toHaveLength(1)
        expect(step.hint[lang]).not.toContain('?')
        expect(step.bridge[lang]).not.toContain('?')
      }
    }
  })

  it('12주제 × 3길이의 모든 상태에서 한 번에 설명을 듣거나 그만둘 수 있다', () => {
    let paths = 0
    for (const topic of TOPICS) {
      for (const pace of PACES) {
        const card = trimCard(topic.card, pace)
        expect(card.steps).toHaveLength(STEP_COUNT[pace])
        const states = reachable(card)
        expect(states.some((s) => s.phase === 'close')).toBe(true)
        for (const state of states.filter((s) => s.phase === 'ask')) {
          expect(transition(card, state, { type: 'tell' }).phase).toBe('close')
          expect(transition(card, state, { type: 'stop' }).phase).toBe('end')
        }
        paths++
      }
    }
    expect(paths).toBe(36)
  })
})

describe('카드 검증', () => {
  const good = TOPICS[0]!.card
  const broken = (patch: (c: any) => void) => {
    const copy = structuredClone(good)
    patch(copy)
    return () => validateCard(copy, { id: 'x', min: 4, max: 4 })
  }

  it('허용하지 않은 필드는 버리고 id는 호출한 쪽이 정한다', () => {
    const card = validateCard({ ...good, id: 'evil', extra: 1 }, { id: 'ai', min: 1, max: 2 })
    expect(card.id).toBe('ai')
    expect(card).not.toHaveProperty('extra')
    expect(card.steps).toHaveLength(2)
  })

  it.each<[string, (c: any) => void]>([
    ['한 언어가 비면', (c) => { c.close.en = ' ' }],
    ['문항이 모자라면', (c) => { c.steps.pop() }],
    ['보기가 하나면', (c) => { c.steps[0].options.pop() }],
    ['나아갈 보기가 없으면', (c) => { for (const o of c.steps[0].options) o.act = 'hint' }],
    ['모르는 동작이면', (c) => { c.steps[0].options[0].act = 'win' }],
    ['링크가 있으면', (c) => { c.check.en = 'See https://example.com' }],
    ['태그가 있으면', (c) => { c.close.ko = '물이 <b>얼어</b>' }],
    ['영어 칸에 한글이 있으면', (c) => { c.title.en = '왜' }],
    ['너무 길면', (c) => { c.steps[0].q.ko = '가'.repeat(200) }],
  ])('%s 거절한다', (_, patch) => {
    expect(broken(patch)).toThrow()
  })
})
