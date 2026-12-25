import { STEP_COUNT, type Pace, type Text } from './card'
import { normalize } from './safety'

export type Action = 'ask' | 'hint' | 'close' | 'stop' | 'safe'

export interface Turn {
  /** 이 차례를 부른 아이의 말. 첫 차례는 처음 질문이다. */
  child: string
  action: Exclude<Action, 'safe'>
  say: Text
  /** 말 대신 누를 수 있는 짧은 대답 두 개 */
  choices: Text[]
}

/** 앱이 AI보다 먼저 알아듣는 말 */
export type Intent = 'stop' | 'tell' | 'unsure'

/** 짧고 분명한 말일 때만 뜻을 정한다. “싫어”, “안 해”는 질문에 대한 대답일 수 있어 AI에 맡긴다. */
export function intentOf(raw: string): Intent | null {
  const q = normalize(raw).replace(/[.,!?~…]/g, '').trim()
  if (/^((이제|나|난|나는) )*(그만|안 ?할래)( ?(할래|할래요|해|해요|하자|요|하고 싶어|하고 싶어요))?$/.test(q)) return 'stop'
  if (/^(please )?(stop|no more|i'?m done|i am done|i don'?t want to|let'?s stop)$/.test(q)) return 'stop'
  if (/^(그냥 |빨리 |엄마 |선생님 )*(알려|말해|가르쳐) ?(줘|줘요|주세요)$/.test(q) || /^(please |just )*tell me( the answer| why)?$/.test(q)) return 'tell'
  if (/^(잘 |난 |나 )?(몰라|몰라요|모르겠어|모르겠어요|모르겠는데)$/.test(q) || /^(i )?(don'?t know|dunno|not sure|i'?m not sure|no idea)$/.test(q)) return 'unsure'
  return null
}

/** 이번 차례에 AI가 고를 수 있는 행동. 질문 수와 힌트 횟수의 상한은 여기서만 정한다. */
export function allowedActions(turns: readonly Turn[], pace: Pace, intent: Intent | null): Action[] {
  const last = turns[turns.length - 1]
  if (intent === 'tell') return ['close']
  // 처음부터 답을 말해 버리지 않게 한다.
  if (!last) return ['ask', 'safe']
  const hinted = last.action === 'hint'
  if (intent === 'unsure') return hinted ? ['close', 'safe'] : ['hint', 'safe']
  if (turns.filter((t) => t.action === 'ask').length >= STEP_COUNT[pace]) return ['close', 'stop', 'safe']
  return hinted ? ['ask', 'close', 'stop', 'safe'] : ['ask', 'hint', 'close', 'stop', 'safe']
}
