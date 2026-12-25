import type { Card, Text } from './card'

export interface TalkState {
  phase: 'ask' | 'close' | 'end'
  i: number
  helped: boolean
  /** 직전 선택에 대한 짧은 응답. 언어 전환을 위해 두 언어를 함께 둔다. */
  reply: Text | null
}

export type TalkEvent =
  | { type: 'pick'; option: number }
  | { type: 'said' }
  | { type: 'hint' }
  | { type: 'tell' }
  | { type: 'stop' }

export const START: TalkState = { phase: 'ask', i: 0, helped: false, reply: null }

function forward(card: Card, state: TalkState, reply: Text | null): TalkState {
  const last = state.i >= card.steps.length - 1
  return last
    ? { phase: 'close', i: state.i, helped: false, reply }
    : { phase: 'ask', i: state.i + 1, helped: false, reply }
}

/** 순수 전이 함수. 허용되지 않은 이벤트는 같은 상태 객체를 돌려준다. */
export function transition(card: Card, state: TalkState, event: TalkEvent): TalkState {
  if (event.type === 'stop') {
    return state.phase === 'end' ? state : { phase: 'end', i: 0, helped: false, reply: null }
  }
  const step = card.steps[state.i]
  if (state.phase !== 'ask' || !step) return state

  switch (event.type) {
    case 'pick': {
      const option = step.options[event.option]
      if (!option) return state
      if (option.act === 'next') return forward(card, state, option.reply)
      return state.helped
        ? forward(card, state, step.bridge)
        : { ...state, helped: true, reply: option.reply }
    }
    case 'said':
      return forward(card, state, step.bridge)
    case 'hint':
      return state.helped
        ? { phase: 'close', i: state.i, helped: false, reply: null }
        : { ...state, helped: true, reply: null }
    case 'tell':
      return { phase: 'close', i: state.i, helped: false, reply: null }
  }
}
