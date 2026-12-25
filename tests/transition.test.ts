import { expect, it } from 'vitest'
import { TOPICS } from '../src/content/topics'
import { trimCard } from '../src/domain/card'
import { START, transition, type TalkEvent } from '../src/domain/transition'

const card = trimCard(TOPICS[0]!.card, 'standard')
const run = (...events: TalkEvent[]) => events.reduce((state, event) => transition(card, state, event), START)
const pick = (option: number): TalkEvent => ({ type: 'pick', option })

it('T02 눈이 와요 → 얼음이 돼요 → 못 지나가요: 세 문항을 한 번씩 지나 정리한다', () => {
  expect(run(pick(1))).toMatchObject({ phase: 'ask', i: 1, reply: card.steps[0]!.options[1]!.reply })
  expect(run(pick(1), pick(0))).toMatchObject({ phase: 'ask', i: 2 })
  expect(run(pick(1), pick(0), pick(0))).toMatchObject({ phase: 'close' })
})

it('T03 다른 생각 → 힌트 한 번, 잘 모르겠어요 → 정리', () => {
  const hinted = run(pick(0), pick(1))
  expect(hinted).toMatchObject({ phase: 'ask', i: 1, helped: true })
  expect(transition(card, hinted, { type: 'hint' })).toMatchObject({ phase: 'close', reply: null })
})

it('힌트 뒤에도 다른 보기를 고르면 사실을 말하고 나아간다', () => {
  expect(run(pick(0), pick(1), pick(1))).toEqual({
    phase: 'ask', i: 2, helped: false, reply: card.steps[1]!.bridge,
  })
})

it('말로 했어요는 내용을 인용하지 않고 한 단계만 나아간다', () => {
  expect(run({ type: 'said' })).toEqual({ phase: 'ask', i: 1, helped: false, reply: card.steps[0]!.bridge })
})

it('문항이 바뀌면 힌트가 사라진다', () => {
  expect(run({ type: 'hint' }, pick(0))).toMatchObject({ i: 1, helped: false })
})

it('그만두면 진행 정보가 남지 않고, 그 뒤 입력은 무시한다', () => {
  const ended = run(pick(0), { type: 'stop' })
  expect(ended).toEqual({ phase: 'end', i: 0, helped: false, reply: null })
  expect(transition(card, ended, pick(0))).toBe(ended)
})

it('없는 보기와 정리 화면의 보기 입력은 상태를 바꾸지 않는다', () => {
  expect(transition(card, START, pick(5))).toBe(START)
  const closed = run({ type: 'tell' })
  expect(transition(card, closed, { type: 'said' })).toBe(closed)
})
