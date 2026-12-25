import type { Topic } from '../content/topics'
import type { Card } from '../domain/card'
import type { Risk } from '../domain/safety'
import type { TalkState } from '../domain/transition'

export type View =
  | { name: 'home' }
  | { name: 'browse' }
  | { name: 'chat'; question: string; spoken: boolean }
  | { name: 'talk'; topic: Topic; card: Card; state: TalkState }
  | { name: 'safety'; risk: Exclude<Risk, 'privacy'> }
  | { name: 'end' }
